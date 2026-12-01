"""In-process Connect contract mock server for the Tokuly Python SDK tests.

Replays ``sdk/contract/cases.json`` without real Tokuly credentials: it matches
incoming requests by Connect path and protoJSON body, then answers with the
canned success/error/stream payloads — in whichever Connect framing the client
asked for (binary ``application/proto`` / ``application/connect+proto`` or
JSON ``application/json`` / ``application/connect+json``).

This mirrors the behaviour of the reference ``sdk/contract/mock-server.mjs``
(Connect framing and error translation done by hand here, on purpose, so the
tests exercise *our* framing code rather than a shared library).
"""

from __future__ import annotations

import json
import struct
import threading
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from typing import Any

from google.protobuf import json_format

from tokuly import clients as _clients
from tokuly import services as _services

CASES_JSON = Path(__file__).resolve().parent.parent.parent / "contract" / "cases.json"


def _envelope(flags: int, payload: bytes) -> bytes:
    return struct.pack(">BI", flags, len(payload)) + payload


def load_cases(path: Path = CASES_JSON) -> dict[str, Any]:
    return json.loads(path.read_text())


class ContractMockHandler(BaseHTTPRequestHandler):
    server_version = "TokulyPythonContractMock/0.1"

    def log_message(self, *args: Any) -> None:  # silence noisy default logging
        pass

    # -- helpers ---------------------------------------------------------
    @property
    def _mock(self) -> "ContractMockServer":
        return self.server  # type: ignore[return-value]

    def _send_json(self, status: int, headers: dict[str, str], payload: Any) -> None:
        body = json.dumps(payload).encode("utf-8")
        self.send_response(status)
        for key, value in headers.items():
            self.send_header(key, value)
        if "content-type" not in {k.lower() for k in headers}:
            self.send_header("Content-Type", "application/json")
        self.send_header("Content-Length", str(len(body)))
        self.end_headers()
        self.wfile.write(body)

    def _record(self, path: str, raw: bytes, parsed: Any) -> None:
        headers = {k.lower(): v for k, v in dict(self.headers.items()).items()}
        self._mock.requests.append(
            {
                "method": self.command,
                "path": path,
                "headers": headers,
                "body": parsed,
                "raw_body": raw,
                "content_type": headers.get("content-type", ""),
            }
        )

    def _lookup(self, path: str) -> dict[str, Any] | None:
        return self._mock.cases_by_path.get(path)

    # -- routing ----------------------------------------------------------
    def do_POST(self) -> None:
        path = self.path.split("?", 1)[0]
        length = int(self.headers.get("Content-Length") or 0)
        raw = self.rfile.read(length) if length else b""
        case = self._lookup(path)
        if case is None:
            self._record(path, raw, None)
            self._send_json(
                404, {}, {"code": "not_found", "message": f"no contract case for {path}"}
            )
            return
        request = case["request"]
        service_name = request["service"]
        method_name = request["method"]
        spec = _services.SERVICES[service_name]["methods"][method_name]
        req_cls = _clients.message_class(spec["request_module"], spec["request_class"])
        res_cls = _clients.message_class(spec["response_module"], spec["response_class"])

        content_type = (self.headers.get("Content-Type") or "").split(";")[0].strip().lower()
        streaming = spec["server_streaming"]
        if streaming:
            use_binary = content_type == "application/connect+proto"
            message = req_cls()
            if use_binary:
                message.ParseFromString(raw)
            else:
                json_format.Parse(raw.decode("utf-8") or "{}", message)
        else:
            use_binary = content_type == "application/proto"
            message = req_cls()
            if use_binary:
                message.ParseFromString(raw)
            else:
                json_format.Parse(raw.decode("utf-8") or "{}", message)
        parsed = json.loads(json_format.MessageToJson(message))
        self._record(path, raw, parsed)

        response = case["response"]
        if "bodyText" in response:  # non-compliant gateway case
            body = response["bodyText"].encode("utf-8")
            self.send_response(response["status"])
            for key, value in response.get("headers", {}).items():
                self.send_header(key, value)
            self.send_header("Content-Length", str(len(body)))
            self.end_headers()
            self.wfile.write(body)
            return

        if "stream" in response:
            self._serve_stream(case, res_cls, use_binary)
            return

        body = response.get("body", {})
        if isinstance(body, dict) and body.get("code"):  # Connect error
            self._send_json(response["status"], dict(response.get("headers", {})), body)
            return
        message_out = res_cls()
        json_format.ParseDict(body, message_out)
        if use_binary:
            payload = message_out.SerializeToString()
            self.send_response(200)
            self.send_header("Content-Type", "application/proto")
            self.send_header("Content-Length", str(len(payload)))
            self.end_headers()
            self.wfile.write(payload)
        else:
            self._send_json(200, dict(response.get("headers", {})), body)

    def _serve_stream(self, case: dict[str, Any], res_cls: type, use_binary: bool) -> None:
        stream = case["response"]["stream"]
        content_type = "application/connect+proto" if use_binary else "application/connect+json"
        self.send_response(200)
        self.send_header("Content-Type", content_type)
        self.end_headers()
        for entry in stream.get("messages", []):
            message = res_cls()
            json_format.ParseDict(entry, message)
            if use_binary:
                payload = message.SerializeToString()
            else:
                payload = json.dumps(json.loads(json_format.MessageToJson(message))).encode()
            self.wfile.write(_envelope(0x00, payload))
            self.wfile.flush()
            delay = self._mock.delay_between_frames
            if delay:
                import time

                time.sleep(delay)
        end = stream.get("end", {}) or {}
        end_payload: dict[str, Any] = {"metadata": {}}
        if isinstance(end, dict) and end.get("error"):
            end_payload["error"] = end["error"]
        self.wfile.write(_envelope(0x02, json.dumps(end_payload).encode()))
        self.wfile.flush()


class ContractMockServer(ThreadingHTTPServer):
    daemon_threads = True
    allow_reuse_address = True

    def __init__(
        self,
        document: dict[str, Any] | None = None,
        delay_between_frames: float = 0.0,
    ) -> None:
        super().__init__(("127.0.0.1", 0), ContractMockHandler)
        self.document = document if document is not None else load_cases()
        self.cases_by_path = {c["request"]["path"]: c for c in self.document["cases"]}
        self.requests: list[dict[str, Any]] = []
        self.delay_between_frames = delay_between_frames

    @property
    def url(self) -> str:
        host, port = self.server_address
        return f"http://{host}:{port}"

    def recorded(self, path: str) -> dict[str, Any]:
        matches = [r for r in self.requests if r["path"] == path]
        if not matches:
            raise AssertionError(f"no recorded request for {path}")
        return matches[-1]


def start(delay_between_frames: float = 0.0) -> ContractMockServer:
    server = ContractMockServer(delay_between_frames=delay_between_frames)
    thread = threading.Thread(target=server.serve_forever, daemon=True)
    thread.start()
    return server

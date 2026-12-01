#!/usr/bin/env python3
"""Stdlib-only mock of the Tokuly Connect API for contract testing.

Replicates ``sdk/contract/cases.json`` without node, pnpm, or credentials:

- unary RPCs: match path + protoJSON body, reply with the cased response
  (or the cased Connect error status / ``x-tokuly-error`` header);
- ``non-json-error`` case: 502 ``text/plain`` gateway reply;
- server-streaming RPCs: ``application/connect+json`` envelope frames
  (data frames + end frame, or an end frame carrying a Connect error);
- every request is recorded and exposed at ``GET /__contract/requests``
  (reset with ``POST /__contract/reset``), mirroring the node mock server.

Only the Python standard library is used.
"""

from __future__ import annotations

import http.server
import json
import os
import threading

CASES_PATH = os.environ.get(
    "TOKULY_CONTRACT_CASES",
    os.path.join(
        os.path.dirname(os.path.abspath(__file__)),
        "..", "..", "contract", "cases.json",
    ),
)

import sys

sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))

from host.framing import encode_data, encode_end  # noqa: E402


def load_cases(path: str = CASES_PATH) -> dict:
    with open(path, encoding="utf-8") as handle:
        return json.load(handle)


class Handler(http.server.BaseHTTPRequestHandler):
    document: dict = {}
    requests: list = []

    def log_message(self, *args):  # keep test output quiet
        pass

    def _send_json(self, status: int, headers: dict, payload: dict) -> None:
        body = json.dumps(payload, ensure_ascii=False).encode("utf-8")
        self.send_response(status)
        self.send_header("Content-Type", "application/json")
        self.send_header("Content-Length", str(len(body)))
        for name, value in (headers or {}).items():
            if name.lower() in ("content-type", "content-length"):
                continue
            self.send_header(name, value)
        self.end_headers()
        self.wfile.write(body)

    def _record(self, body, raw: bytes | None = None, non_compliant: bool = False) -> None:
        self.requests.append(
            {
                "method": self.command,
                "path": self.path.split("?", 1)[0],
                "headers": {k.lower(): v for k, v in dict(self.headers).items()},
                "body": body,
                **({"rawBody": raw.decode("utf-8", errors="replace")} if raw is not None else {}),
                **({"nonCompliantResponse": True} if non_compliant else {}),
            }
        )

    def do_GET(self):  # noqa: N802
        if self.path.split("?", 1)[0] == "/__contract/requests":
            payload = json.dumps({"requests": self.requests}).encode()
            self.send_response(200)
            self.send_header("Content-Type", "application/json")
            self.send_header("Content-Length", str(len(payload)))
            self.end_headers()
            self.wfile.write(payload)
            return
        self.send_error(404)

    def do_POST(self):  # noqa: N802
        path = self.path.split("?", 1)[0]
        if path == "/__contract/reset":
            self.requests.clear()
            self._send_json(200, {}, {})
            return
        length = int(self.headers.get("Content-Length") or 0)
        raw = self.rfile.read(length) if length else b""
        try:
            body = json.loads(raw.decode("utf-8")) if raw else {}
        except ValueError:
            body = {}

        for case in self.document["cases"]:
            if case["request"]["path"] != path:
                continue
            want = case["request"].get("body", {})
            if isinstance(want, dict) and isinstance(body, dict) and body != want:
                continue

            response = case["response"]
            ctype = (response.get("headers", {}).get("content-type", "") or "").lower()
            if "bodyText" in response:  # non-compliant gateway bypass
                encoded = response["bodyText"].encode("utf-8")
                self._record(body, raw, non_compliant=True)
                self.send_response(response["status"])
                for name, value in response.get("headers", {}).items():
                    self.send_header(name, value)
                self.send_header("Content-Length", str(len(encoded)))
                self.end_headers()
                self.wfile.write(encoded)
                return

            self._record(body, raw)
            if "stream" in response:  # server-streaming: envelope frames
                frames = b"".join(encode_data(m) for m in response["stream"].get("messages", []))
                end = response["stream"].get("end", {})
                frames += encode_end(end.get("error"))
                self.send_response(response["status"])
                self.send_header("Content-Type", "application/connect+json")
                self.send_header("Content-Length", str(len(frames)))
                for name, value in response.get("headers", {}).items():
                    if name.lower() in ("content-type", "content-length"):
                        continue
                    self.send_header(name, value)
                self.end_headers()
                self.wfile.write(frames)
                return

            self._send_json(response["status"], response.get("headers", {}), response.get("body", {}))
            return

        self._record(body, raw)
        self._send_json(404, {}, {"code": "not_found", "message": f"no contract case for {path}"})


class MockServer:
    def __init__(self, host: str = "127.0.0.1", port: int = 0) -> None:
        handler = type("ContractHandler", (Handler,), {})
        handler.document = load_cases()
        handler.requests = []
        self._server = http.server.ThreadingHTTPServer((host, port), handler)
        self.url = f"http://{host}:{self._server.server_address[1]}"
        self.handler = handler
        self._thread = threading.Thread(target=self._server.serve_forever, daemon=True)

    def start(self) -> "MockServer":
        self._thread.start()
        return self

    def stop(self) -> None:
        self._server.shutdown()
        self._server.server_close()
        self._thread.join(timeout=5)


def main() -> int:
    server = MockServer().start()
    print(f"Tokuly Brainfuck SDK contract mock listening at {server.url}")
    try:
        server._thread.join()
    except KeyboardInterrupt:
        pass
    return 0


if __name__ == "__main__":
    raise SystemExit(main())

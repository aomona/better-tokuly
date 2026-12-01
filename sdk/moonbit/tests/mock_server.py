#!/usr/bin/env python3
"""Stdlib-only mock Tokuly Connect server implementing the contract vectors.

Reads sdk/contract/cases.json and serves:
  POST /tokuly/...            unary Connect-JSON or Connect streaming
  GET  /__contract/requests   recorded requests (for assertions)
  POST /__contract/reset      clear recorded requests

Both Content-Length and chunked request bodies are accepted. Streaming uses
real Connect envelope framing (1 flag byte + big-endian u32 length).
"""

import json
import os
import struct
import threading
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer

REPO = os.path.dirname(
    os.path.dirname(
        os.path.dirname(
            os.path.dirname(os.path.abspath(__file__)))))
CASES_PATH = os.path.join(REPO, "sdk", "contract", "cases.json")


def load_cases(path=CASES_PATH):
    with open(path, encoding="utf-8") as handle:
        return json.load(handle)["cases"]


def read_body(handler):
    if handler.headers.get("Transfer-Encoding", "").lower() == "chunked":
        return read_chunked(handler.rfile)
    length = handler.headers.get("Content-Length")
    if length is None:
        return b""
    return handler.rfile.read(int(length))


def read_chunked(reader):
    body = b""

    def readline():
        line = reader.readline()
        if not line:
            raise EOFError("truncated chunked body")
        return line

    while True:
        line = readline().strip()
        if not line:
            continue
        size = int(line.split(b";")[0], 16)
        if size == 0:
            readline()
            break
        chunk = reader.read(size)
        if len(chunk) < size:
            raise EOFError("truncated chunked body")
        body += chunk
        readline()
    return body


def decode_envelopes(data):
    """Split Connect streaming frames into (data_payloads, end_payload)."""
    payloads = []
    offset = 0
    while True:
        if offset + 5 > len(data):
            raise ValueError("truncated envelope header")
        flags = data[offset]
        (length,) = struct.unpack(">I", data[offset + 1:offset + 5])
        start = offset + 5
        end = start + length
        if end > len(data):
            raise ValueError("truncated envelope payload")
        payload = data[start:end]
        offset = end
        if flags & 0x02:
            return payloads, payload
        if flags & 0x01:
            raise ValueError("compressed frames unsupported")
        payloads.append(payload)


def encode_envelope(payload, end=False):
    return bytes([0x02 if end else 0x00]) + struct.pack(">I", len(payload)) + payload


def connect_error(status, code, message, details=(), extra_headers=None):
    body = json.dumps(
        {
            "code": code,
            "message": message,
            "details": list(details),
        }
    ).encode()
    headers = {"Content-Type": "application/json"}
    headers.update(extra_headers or {})
    return status, headers, body


class Handler(BaseHTTPRequestHandler):
    protocol_version = "HTTP/1.1"
    server_version = "TokulyMock/1.0"

    def log_message(self, *args):  # keep test output clean
        pass

    def _send(self, status, headers, body):
        raw = bytes(body)
        self.send_response(status)
        for key, value in headers.items():
            self.send_header(key, value)
        self.send_header("Content-Length", str(len(raw)))
        self.send_header("Connection", "close")
        self.end_headers()
        self.wfile.write(raw)
        self.close_connection = True

    def do_GET(self):
        if self.path == "/__contract/requests":
            with self.server.lock:
                recorded = list(self.server.requests)
            self._send(
                200, {"Content-Type": "application/json"},
                json.dumps({"requests": recorded}).encode(),
            )
            return
        status, headers, body = connect_error(
            404, "unimplemented", "unknown path %s" % self.path)
        self._send(status, headers, body)

    def do_POST(self):
        if self.path == "/__contract/reset":
            with self.server.lock:
                self.server.requests.clear()
            self._send(200, {"Content-Type": "application/json"}, b"{}")
            return
        try:
            raw = read_body(self)
        except Exception as exc:
            status, headers, body = connect_error(
                400, "invalid_argument", "cannot read body: %s" % exc)
            self._send(status, headers, body)
            return
        headers = {k.lower(): v for k, v in self.headers.items()}
        content_type = headers.get("content-type", "").split(";")[0].strip()
        path = self.path.split("?")[0]
        try:
            if content_type == "application/connect+json":
                payloads, end = decode_envelopes(raw)
                if not payloads:
                    raise ValueError("streaming request needs one message")
                request_json = json.loads(payloads[0].decode("utf-8"))
                self._handle(path, headers, request_json, streaming=True)
            else:
                text = raw.decode("utf-8") if raw else "{}"
                request_json = json.loads(text) if text.strip() else {}
                self._handle(path, headers, request_json, streaming=False)
        except Exception as exc:  # framing/JSON failures are transport errors
            status, headers_out, body = connect_error(
                400, "invalid_argument", str(exc))
            self._send(status, headers_out, body)

    def _handle(self, path, headers, request_json, streaming):
        record = {
            "method": "POST",
            "path": path,
            "headers": headers,
            "body": request_json,
            "streaming": streaming,
        }
        with self.server.lock:
            self.server.requests.append(record)
        case = find_case(self.server.cases, path, request_json)
        if case is None:
            status, headers_out, body = connect_error(
                404, "not_found",
                "no contract case for %s %s" % (path, request_json))
            self._send(status, headers_out, body)
            return
        response = case["response"]
        if "bodyText" in response:
            self._send(
                response["status"], response.get("headers", {}),
                response["bodyText"].encode(),
            )
            return
        if streaming:
            self._handle_stream(case)
            return
        body = response.get("body")
        if isinstance(body, dict) and "code" in body:
            status, headers_out, payload = connect_error(
                response["status"], body.get("code", "unknown"),
                body.get("message", ""),
                body.get("details", []),
                response.get("headers", {}),
            )
            self._send(status, headers_out, payload)
            return
        self._send(
            response["status"], response.get("headers", {}),
            json.dumps(body if body is not None else {}).encode(),
        )

    def _handle_stream(self, case):
        response = case["response"]
        stream = response.get("stream")
        if not stream:
            status, headers_out, body = connect_error(
                500, "internal", "contract case is not streaming")
            self._send(status, headers_out, body)
            return
        out = b""
        for message in stream.get("messages", []):
            out += encode_envelope(json.dumps(message).encode())
        end = stream.get("end", {})
        if isinstance(end, dict) and "error" in end:
            error = end["error"]
            payload = json.dumps({
                "error": {
                    "code": error.get("code", "unknown"),
                    "message": error.get("message", ""),
                }
            }).encode()
        else:
            payload = json.dumps(end if isinstance(end, dict) else {}).encode()
        out += encode_envelope(payload, end=True)
        headers = {"Content-Type": "application/connect+json"}
        headers.update(response.get("headers", {}))
        self._send(response["status"], headers, out)


def find_case(cases, path, request_json):
    for case in cases:
        if case["request"].get("path") != path:
            continue
        if case["request"].get("body", {}) == request_json:
            return case
    return None


def start(host="127.0.0.1", port=0, cases=None):
    server = ThreadingHTTPServer((host, port), Handler)
    server.daemon_threads = True
    server.cases = cases if cases is not None else load_cases()
    server.requests = []
    server.lock = threading.Lock()
    thread = threading.Thread(target=server.serve_forever, daemon=True)
    thread.start()
    return server, thread


if __name__ == "__main__":
    import sys

    port = int(sys.argv[1]) if len(sys.argv) > 1 else 8080
    server, _ = start(port=port)
    print("Tokuly MoonBit mock server at http://127.0.0.1:%d" % port,
          flush=True)
    try:
        threading.Event().wait()
    except KeyboardInterrupt:
        pass

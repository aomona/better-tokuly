#!/usr/bin/env python3
"""Tokuly sh SDK — local contract mock server (Python stdlib only).

Serves the language-neutral vectors from sdk/contract/cases.json so the
sh SDK tests run without network access or real Tokuly credentials.

Endpoints:
    POST /<Service>/<Method>   unary JSON or Connect-envelope streaming
    GET  /__contract/requests  recorded requests (for header assertions)
    POST /__contract/reset     clear the request log

Streaming responses use real Connect envelope framing
(flags + uint32 BE length + payload, end frame flags=0x02), so the shell
decoder is exercised against wire-compatible bytes.
"""

import json
import os
import struct
import sys
from http.server import BaseHTTPRequestHandler, HTTPServer
from urllib.parse import urlparse

HERE = os.path.dirname(os.path.abspath(__file__))
CASES_PATH = os.path.normpath(os.path.join(HERE, "..", "..", "contract", "cases.json"))

with open(CASES_PATH, "r", encoding="utf-8") as f:
    DOCUMENT = json.load(f)

REQUESTS = []


def frame(payload: bytes, end: bool = False) -> bytes:
    return bytes([0x02 if end else 0x00]) + struct.pack(">I", len(payload)) + payload


def find_case(path, body):
    same_path = [c for c in DOCUMENT["cases"] if c["request"]["path"] == path]
    if not same_path:
        return None
    if body is not None:
        for c in same_path:
            if c["request"].get("body", {}) == body:
                return c
    return same_path[0]


class Handler(BaseHTTPRequestHandler):
    server_version = "TokulyShContractMock/1.0"

    def log_message(self, *args):
        pass

    def _record(self, body, raw):
        headers = {}
        for k, v in self.headers.items():
            lk = k.lower()
            headers[lk] = v if lk not in headers else headers[lk] + ", " + v
        REQUESTS.append({
            "method": self.command,
            "path": urlparse(self.path).path,
            "headers": headers,
            "body": body,
            "rawBody": raw,
        })

    def do_GET(self):
        parsed = urlparse(self.path)
        if parsed.path == "/__contract/requests":
            payload = json.dumps({"requests": REQUESTS}).encode()
            self.send_response(200)
            self.send_header("Content-Type", "application/json")
            self.send_header("Content-Length", str(len(payload)))
            self.end_headers()
            self.wfile.write(payload)
            return
        self.send_response(404)
        self.send_header("Content-Length", "0")
        self.end_headers()

    def do_POST(self):
        parsed = urlparse(self.path)
        if parsed.path == "/__contract/reset":
            REQUESTS.clear()
            self.send_response(200)
            self.send_header("Content-Type", "application/json")
            self.send_header("Content-Length", "2")
            self.end_headers()
            self.wfile.write(b"{}")
            return
        length = int(self.headers.get("Content-Length") or 0)
        raw = self.rfile.read(length) if length else b""
        try:
            body = json.loads(raw.decode("utf-8")) if raw else {}
        except (ValueError, UnicodeDecodeError):
            body = None
        self._record(body, raw.decode("utf-8", "replace"))

        case = find_case(parsed.path, body)
        if case is None:
            payload = json.dumps({
                "code": "not_found",
                "message": "no contract case for %s" % parsed.path,
            }).encode()
            self.send_response(404)
            self.send_header("Content-Type", "application/json")
            self.send_header("Content-Length", str(len(payload)))
            self.end_headers()
            self.wfile.write(payload)
            return

        resp = case["response"]
        if "bodyText" in resp:
            payload = resp["bodyText"].encode()
            self.send_response(resp.get("status", 200))
            for k, v in (resp.get("headers") or {}).items():
                self.send_header(k, v)
            self.send_header("Content-Length", str(len(payload)))
            self.end_headers()
            self.wfile.write(payload)
            return

        if "stream" in resp:
            out = bytearray()
            for msg in resp["stream"].get("messages", []):
                out.extend(frame(json.dumps(msg, separators=(",", ":")).encode()))
            end = resp["stream"].get("end", {})
            if end.get("error"):
                err = end["error"]
                end_payload = json.dumps({"error": {
                    "code": err.get("code"),
                    "message": err.get("message"),
                }}).encode()
            else:
                end_payload = b"{}"
            out.extend(frame(end_payload, end=True))
            out = bytes(out)
            self.send_response(resp.get("status", 200))
            resp_headers = dict(resp.get("headers") or {})
            if "content-type" not in {k.lower() for k in resp_headers}:
                resp_headers["Content-Type"] = "application/connect+json"
            for k, v in resp_headers.items():
                self.send_header(k, v)
            self.send_header("Content-Length", str(len(out)))
            self.end_headers()
            self.wfile.write(out)
            return

        status = resp.get("status", 200)
        payload = json.dumps(resp.get("body", {})).encode()
        if status != 200 and isinstance(resp.get("body"), dict) and "code" in resp["body"]:
            pass  # Connect error: non-2xx with {code,message,details}
        self.send_response(status)
        for k, v in (resp.get("headers") or {}).items():
            self.send_header(k, v)
        if "content-type" not in {k.lower() for k in (resp.get("headers") or {})}:
            self.send_header("Content-Type", "application/json")
        self.send_header("Content-Length", str(len(payload)))
        self.end_headers()
        self.wfile.write(payload)


def main():
    port = int(sys.argv[1]) if len(sys.argv) > 1 else 0
    server = HTTPServer(("127.0.0.1", port), Handler)
    print("PORT=%d" % server.server_address[1], flush=True)
    try:
        server.serve_forever()
    except KeyboardInterrupt:
        pass


if __name__ == "__main__":
    main()

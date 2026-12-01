#!/usr/bin/env python3
"""Tokuly C++ SDK contract mock server (Python standard library only).

Serves the language-neutral vectors in sdk/contract/cases.json over the
Connect JSON protocol so the C++ contract tests can run without real
Tokuly credentials:

  - unary RPCs:        POST {path} with application/json, 200 + JSON body,
                       or the recorded error status + Connect error envelope.
  - server streaming:  single-envelope application/connect+json request,
                       application/connect+json enveloped response frames
                       (data {"result": ...} / end {"metadata": ...} with an
                       optional end {"error": ...}).
  - gateway errors:    non-JSON status + raw body (e.g. 502 Bad Gateway).

Recording endpoints (used by the tests to assert on wire behavior):

  - GET  /__contract/requests  -> {"requests": [{method, path, headers, body, rawBody}]}
  - POST /__contract/reset     -> clears the recording; responds {}
"""
import argparse
import json
import os
import struct
import sys
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer

HERE = os.path.dirname(os.path.abspath(__file__))
CASES_JSON = os.path.normpath(os.path.join(HERE, "..", "..", "contract", "cases.json"))


def load_cases():
    with open(CASES_JSON, encoding="utf-8") as f:
        return json.load(f)["cases"]


def envelope(payload: bytes, flags: int) -> bytes:
    return struct.pack(">BI", flags, len(payload)) + payload


def decode_request_body(content_type: str, raw: bytes):
    if content_type == "application/connect+json":
        # Server-streaming RPCs send a single enveloped request message.
        if len(raw) < 5:
            raise ValueError("truncated connect envelope")
        flags, length = struct.unpack(">BI", raw[:5])
        payload = raw[5:5 + length]
        if len(payload) != length:
            raise ValueError("truncated connect envelope")
        return json.loads(payload.decode("utf-8"))
    if not raw:
        return {}
    return json.loads(raw.decode("utf-8"))


class Handler(BaseHTTPRequestHandler):
    protocol_version = "HTTP/1.1"

    def log_message(self, *args):
        pass

    def _send(self, status, headers, body: bytes):
        self.send_response(status)
        for key, value in headers.items():
            self.send_header(key, value)
        self.send_header("Content-Length", str(len(body)))
        self.send_header("Connection", "close")
        self.end_headers()
        self.wfile.write(body)

    def do_GET(self):
        if self.path == "/__contract/requests":
            payload = json.dumps({"requests": self.server.recorded}).encode("utf-8")
            self._send(200, {"Content-Type": "application/json"}, payload)
        else:
            self._send(404, {"Content-Type": "application/json"},
                       b'{"code":"unimplemented","message":"unknown path"}')

    def do_POST(self):
        if self.path == "/__contract/reset":
            self.server.recorded.clear()
            self._send(200, {"Content-Type": "application/json"}, b"{}")
            return
        if self.path == "/__contract/requests":
            payload = json.dumps({"requests": self.server.recorded}).encode("utf-8")
            self._send(200, {"Content-Type": "application/json"}, payload)
            return
        length = int(self.headers.get("Content-Length", "0") or "0")
        raw = self.rfile.read(length) if length else b""
        content_type = (self.headers.get("Content-Type", "") or "").split(";")[0].strip()
        try:
            body = decode_request_body(content_type, raw)
        except Exception:
            body = None
        headers = {k.lower(): v for k, v in self.headers.items()}
        self.server.recorded.append({
            "method": "POST",
            "path": self.path,
            "headers": headers,
            "body": body,
            "rawBody": raw.decode("utf-8", "replace"),
        })
        case = self.select_case(self.path, body)
        if case is None:
            self._send(404, {"Content-Type": "application/json"},
                       b'{"code":"not_found","message":"no contract case"}')
            return
        self.respond(case)

    def select_case(self, path, body):
        candidates = [c for c in self.server.cases if c["request"]["path"] == path]
        for case in candidates:
            if case["request"].get("body", {}) == body:
                return case
        for case in candidates:
            if "bodyText" in case.get("response", {}):
                return case
        return candidates[0] if candidates else None

    def respond(self, case):
        response = case["response"]
        if "bodyText" in response:
            headers = dict(response.get("headers", {}))
            self._send(response.get("status", 200), headers,
                       response["bodyText"].encode("utf-8"))
            return
        if "stream" in response:
            self.respond_stream(case, response)
            return
        headers = {"Content-Type": "application/json"}
        for key, value in response.get("headers", {}).items():
            headers[key] = value
        self._send(response.get("status", 200), headers,
                   json.dumps(response.get("body", {})).encode("utf-8"))

    def respond_stream(self, case, response):
        stream = response["stream"]
        out = b""
        for message in stream.get("messages", []):
            out += envelope(json.dumps({"result": message}).encode("utf-8"), 0x00)
        end = stream.get("end", {}) or {}
        if end.get("error"):
            payload = {"metadata": {}, "error": end["error"]}
        else:
            payload = {"metadata": {}}
        out += envelope(json.dumps(payload).encode("utf-8"), 0x02)
        headers = {"Content-Type": "application/connect+json"}
        for key, value in response.get("headers", {}).items():
            headers[key] = value
        self._send(response.get("status", 200), headers, out)


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("--port", type=int, default=0)
    parser.add_argument("--host", default="127.0.0.1")
    args = parser.parse_args()
    server = ThreadingHTTPServer((args.host, args.port), Handler)
    server.daemon_threads = True
    server.cases = load_cases()
    server.recorded = []
    port = server.server_address[1]
    print("PORT=%d" % port, flush=True)
    try:
        server.serve_forever()
    except KeyboardInterrupt:
        pass


if __name__ == "__main__":
    main()

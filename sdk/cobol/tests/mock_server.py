#!/usr/bin/env python3
"""Minimal stdlib mock of the Tokuly Connect API for contract tests.

Implements exactly the vectors in sdk/contract/cases.json:
  * unary success  -> 200 + JSON body + headers
  * Connect error  -> error status + {"code","message","details"} JSON
                      + x-tokuly-error header
  * gateway error  -> non-JSON status + raw text body
  * streaming      -> application/connect+json envelope framing:
                      0x00 data frames with JSON payloads, one 0x02 end
                      frame carrying {} or {"code","message"} on failure

Also records every request for header assertions:
  GET  /__contract/requests  -> {"requests": [...]}
  POST /__contract/reset     -> clears the log

Only the Python standard library is used; no real credentials needed.
"""

import json
import os
import struct
import threading
from http.server import BaseHTTPRequestHandler, HTTPServer

CASES_PATH = os.path.join(os.path.dirname(os.path.dirname(
    os.path.abspath(__file__))), "..", "contract", "cases.json")


def load_cases(path=CASES_PATH):
    with open(path, "r", encoding="utf-8") as fh:
        return json.load(fh)["cases"]


def encode_frame(flags, payload):
    if isinstance(payload, str):
        payload = payload.encode("utf-8")
    return struct.pack(">BI", flags, len(payload)) + payload


class Handler(BaseHTTPRequestHandler):
    cases = []
    requests = []
    server_version = "TokulyCobolMock/0.1"

    def log_message(self, *args):  # keep test output quiet
        pass

    def _record(self, body):
        headers = {k.lower(): v for k, v in self.headers.items()}
        try:
            parsed = json.loads(body) if body else {}
        except ValueError:
            parsed = body
        self.requests.append({"method": self.command, "path": self.path,
                              "headers": headers, "body": parsed,
                              "rawBody": body})

    def _send(self, status, headers, raw):
        data = raw.encode("utf-8") if isinstance(raw, str) else raw
        self.send_response(status)
        for key, value in (headers or {}).items():
            self.send_header(key, value)
        self.send_header("Content-Length", str(len(data)))
        self.end_headers()
        self.wfile.write(data)

    def do_GET(self):
        if self.path == "/__contract/requests":
            self._send(200, {"Content-Type": "application/json"},
                       json.dumps({"requests": self.requests}))
        else:
            self._send(404, {"Content-Type": "application/json"},
                       json.dumps({"code": "unimplemented",
                                   "message": "no such mock route"}))

    def do_POST(self):
        if self.path == "/__contract/reset":
            del self.requests[:]
            self._send(200, {"Content-Type": "application/json"}, "{}")
            return
        length = int(self.headers.get("Content-Length") or 0)
        raw = self.rfile.read(length).decode("utf-8") if length else ""
        case = self._match(raw)
        if case is None:
            self._record(raw)
            self._send(404, {"Content-Type": "application/json"},
                       json.dumps({"code": "not_found",
                                   "message": "no contract case matched"}))
            return
        self._record(raw)
        resp = case["response"]
        if "bodyText" in resp:  # non-compliant gateway bypass
            self._send(resp["status"], resp.get("headers"),
                       resp["bodyText"])
            return
        body = resp.get("body", {})
        if isinstance(body, dict) and "code" in body:
            self._send(resp["status"], resp.get("headers"),
                       json.dumps(body))
            return
        if "stream" in resp:
            self._serve_stream(case, resp)
            return
        self._send(resp["status"], resp.get("headers"), json.dumps(body))

    def _match(self, raw):
        try:
            want = json.loads(raw) if raw else {}
        except ValueError:
            want = None
        for case in self.cases:
            if case["request"]["path"] != self.path:
                continue
            if want == case["request"].get("body", {}):
                return case
        return None

    def _serve_stream(self, case, resp):
        stream = resp["stream"]
        out = b""
        for message in stream.get("messages", []):
            out += encode_frame(0x00, json.dumps(message))
        end = stream.get("end", {})
        if isinstance(end, dict) and "error" in end:
            err = end["error"]
            out += encode_frame(0x02, json.dumps(
                {"code": err.get("code", "unknown"),
                 "message": err.get("message", "")}))
        else:
            out += encode_frame(0x02, "{}")
        headers = dict(resp.get("headers") or {})
        headers.setdefault("Content-Type", "application/connect+json")
        self.send_response(resp["status"])
        for key, value in headers.items():
            self.send_header(key, value)
        self.send_header("Content-Length", str(len(out)))
        self.end_headers()
        self.wfile.write(out)


def start(host="127.0.0.1", port=0):
    Handler.cases = load_cases()
    Handler.requests = []
    server = HTTPServer((host, port), Handler)
    thread = threading.Thread(target=server.serve_forever, daemon=True)
    thread.start()
    addr = server.server_address
    return server, "http://%s:%d" % (addr[0], addr[1])


if __name__ == "__main__":
    server, url = start(port=int(os.environ.get("PORT", "8080")))
    print("Tokuly COBOL mock server listening at %s" % url)
    try:
        threading.Event().wait()
    except KeyboardInterrupt:
        pass

#!/usr/bin/env python3
"""Minimal stdlib mock of the Tokuly Connect API for the bash SDK tests.

Serves the vectors in sdk/contract/cases.json without real credentials:

* unary success  -> 200 + canned protoJSON body
* Connect error  -> status + {"code","message","details"} + x-tokuly-error
* gateway error  -> non-JSON status + raw text body
* streaming      -> application/connect+json length-prefix envelopes
                    (data frames flags=0x00, end frame flags=0x02)

Introspection (mirrors the node contract mock):
    GET  /__contract/requests  -> {"requests": [...]}
    POST /__contract/reset      -> {}

Usage: python3 tests/mock-server.py --port 0   # prints the listen URL first
"""
import argparse
import json
import os
import struct
import threading
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer

CASES_PATH = os.path.join(os.path.dirname(os.path.abspath(__file__)),
                          "..", "..", "contract", "cases.json")

REQUESTS = []
LOCK = threading.Lock()


def load_cases():
    with open(CASES_PATH, "r", encoding="utf-8") as handle:
        return json.load(handle)["cases"]


CASES = load_cases()
BY_PATH = {}
for case in CASES:
    BY_PATH.setdefault(case["request"]["path"], []).append(case)

STREAM_PATHS = {c["request"]["path"] for c in CASES
                if c["expect"]["kind"] in ("stream", "streamError")}


def envelope(flags, payload):
    return struct.pack(">BI", flags, len(payload)) + payload


class Handler(BaseHTTPRequestHandler):
    server_version = "TokulyBashMock/0.1"
    protocol_version = "HTTP/1.1"

    def log_message(self, *args):  # keep test output clean
        pass

    def _send(self, status, headers, body):
        data = body if isinstance(body, bytes) else body.encode("utf-8")
        self.send_response(status)
        for key, value in headers.items():
            self.send_header(key, value)
        self.send_header("Content-Length", str(len(data)))
        self.end_headers()
        self.wfile.write(data)

    def do_GET(self):
        if self.path == "/__contract/requests":
            with LOCK:
                snapshot = list(REQUESTS)
            self._send(200, {"Content-Type": "application/json"},
                       json.dumps({"requests": snapshot}))
        else:
            self._send(404, {"Content-Type": "application/json"},
                       json.dumps({"code": "unimplemented",
                                   "message": "not found"}))

    def do_POST(self):
        if self.path == "/__contract/reset":
            with LOCK:
                REQUESTS.clear()
            self._send(200, {"Content-Type": "application/json"}, "{}")
            return

        length = int(self.headers.get("Content-Length", 0) or 0)
        raw = self.rfile.read(length) if length else b""
        try:
            body = json.loads(raw.decode("utf-8")) if raw.strip() else {}
        except json.JSONDecodeError:
            body = {}
        headers = {k.lower(): v for k, v in self.headers.items()}
        entry = {"method": "POST", "path": self.path,
                 "headers": headers, "body": body,
                 "streaming": self.path in STREAM_PATHS}
        with LOCK:
            REQUESTS.append(entry)

        candidates = BY_PATH.get(self.path)
        if not candidates:
            self._send(404, {"Content-Type": "application/json"},
                       json.dumps({"code": "not_found",
                                   "message": "no contract case for " + self.path}))
            return
        # Prefer the case whose request body matches (mirrors mock-server.mjs).
        case = next((c for c in candidates
                     if c["request"].get("body", {}) == body), candidates[0])
        response = case["response"]

        if "bodyText" in response:  # non-compliant gateway bypass
            entry["rawBody"] = response["bodyText"]
            entry["nonCompliantResponse"] = True
            self._send(response["status"], response.get("headers", {}),
                       response["bodyText"])
            return

        if "stream" in response:
            frames = b""
            for message in response["stream"].get("messages", []):
                frames += envelope(0x00, json.dumps(message).encode("utf-8"))
            end = response["stream"].get("end", {})
            frames += envelope(0x02, json.dumps(end).encode("utf-8"))
            out_headers = {"Content-Type": "application/connect+json"}
            out_headers.update(response.get("headers", {}))
            self._send(response.get("status", 200), out_headers, frames)
            return

        out_headers = {"Content-Type": "application/json"}
        out_headers.update(response.get("headers", {}))
        self._send(response.get("status", 200), out_headers,
                   json.dumps(response.get("body", {})))

    do_PUT = do_POST


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("--port", type=int, default=0)
    parser.add_argument("--host", default="127.0.0.1")
    args = parser.parse_args()
    server = ThreadingHTTPServer((args.host, args.port), Handler)
    port = server.server_address[1]
    print("http://%s:%d" % (args.host, port), flush=True)
    try:
        server.serve_forever()
    except KeyboardInterrupt:
        pass


if __name__ == "__main__":
    main()

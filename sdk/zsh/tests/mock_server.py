#!/usr/bin/env python3
"""Minimal stdlib mock server for the Tokuly zsh SDK contract tests.

Replays sdk/contract/cases.json without any Tokuly credentials:

- unary cases: match by request path, record the request, reply with the
  canned status/headers/body.
- server-streaming cases: match by path, record the request, reply with
  Connect envelope frames (0x00 data / 0x02 end) built from
  response.stream.messages / response.stream.end.
- non-JSON gateway case: reply with the raw bodyText and content-type.

Endpoints:
    POST /<Service>/<Method>   contract RPCs
    GET  /__contract/requests   recorded requests (list)
    POST /__contract/reset      clear recorded requests

Usage: python3 mock_server.py [--port 18080] [--cases PATH]
Prints the base URL on stdout ("READY <url>") so test harnesses can parse it.
"""

import argparse
import json
import struct
import sys
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path

HERE = Path(__file__).resolve()
DEFAULT_CASES = HERE.parents[2] / "contract" / "cases.json"

request_log = []
cases = []


def find_case(path):
    for item in cases:
        if item["request"]["path"] == path:
            return item
    return None


def encode_stream(messages, end):
    out = bytearray()
    for message in messages or []:
        payload = json.dumps(message, separators=(",", ":")).encode("utf-8")
        out += struct.pack(">BI", 0x00, len(payload)) + payload
    payload = json.dumps(end if end is not None else {}, separators=(",", ":")).encode("utf-8")
    out += struct.pack(">BI", 0x02, len(payload)) + payload
    return bytes(out)


class Handler(BaseHTTPRequestHandler):
    server_version = "TokulyZshMock/0.1.0"

    def log_message(self, *args):  # keep test output clean
        pass

    def _send(self, status, headers, body):
        self.send_response(status)
        for key, value in headers.items():
            self.send_header(key, value)
        self.send_header("content-length", str(len(body)))
        self.end_headers()
        self.wfile.write(body)

    def do_GET(self):
        if self.path == "/__contract/requests":
            payload = json.dumps({"requests": request_log}).encode("utf-8")
            self._send(200, {"content-type": "application/json"}, payload)
        else:
            self._send(404, {"content-type": "application/json"}, b'{"code":"not_found"}')

    def do_POST(self):
        length = int(self.headers.get("content-length") or 0)
        raw = self.rfile.read(length) if length else b""
        if self.path == "/__contract/reset":
            del request_log[:]
            self._send(200, {"content-type": "application/json"}, b"{}")
            return
        item = find_case(self.path)
        if item is None:
            self._send(404, {"content-type": "application/json"},
                        b'{"code":"not_found","message":"no contract case"}')
            return
        try:
            body = json.loads(raw.decode("utf-8")) if raw.strip() else {}
        except ValueError:
            body = {"__invalid_json__": raw.decode("utf-8", "replace")}
        request_log.append({
            "method": "POST",
            "path": self.path,
            "headers": {k.lower(): v for k, v in self.headers.items()},
            "body": body,
            "rawBody": raw.decode("utf-8", "replace"),
        })
        response = item["response"]
        headers = dict(response.get("headers", {}))
        if "stream" in response:
            stream = response["stream"]
            payload = encode_stream(stream.get("messages"), stream.get("end"))
            headers.setdefault("content-type", "application/connect+json")
            self._send(response.get("status", 200), headers, payload)
        elif "bodyText" in response:
            self._send(response.get("status", 200), headers,
                       response["bodyText"].encode("utf-8"))
        else:
            payload = json.dumps(response.get("body", {})).encode("utf-8")
            headers.setdefault("content-type", "application/json")
            self._send(response.get("status", 200), headers, payload)


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("--port", type=int, default=18080)
    parser.add_argument("--cases", default=str(DEFAULT_CASES))
    args = parser.parse_args()
    global cases
    document = json.loads(Path(args.cases).read_text(encoding="utf-8"))
    cases = document["cases"]
    server = ThreadingHTTPServer(("127.0.0.1", args.port), Handler)
    url = "http://127.0.0.1:%d" % server.server_address[1]
    print("READY %s" % url, flush=True)
    try:
        server.serve_forever()
    except KeyboardInterrupt:
        pass


if __name__ == "__main__":
    main()

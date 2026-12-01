#!/usr/bin/env python3
"""Minimal stdlib-only mock server implementing sdk/contract/cases.json.

Serves unary cases by request path (first matching case wins), the non-JSON
gateway case as raw text, and streaming cases as Connect enveloped frames
(flags 0x00 data / 0x02 end). Records every request for assertions at
GET /__contract/requests and resets at POST /__contract/reset.

Usage: python3 lib/mock.py [--port 0] [--cases PATH]
Prints the base URL on stdout, serves until killed.
"""
import argparse
import json
import struct
import sys
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path

HERE = Path(__file__).resolve().parent
DEFAULT_CASES = HERE.parent.parent / "contract" / "cases.json"


def load_cases(path):
    with open(path, encoding="utf-8") as fh:
        return json.load(fh)["cases"]


REQUESTS = []


def frame(payload: bytes, flags: int) -> bytes:
    return struct.pack(">BI", flags, len(payload)) + payload


def encode_stream(stream: dict) -> bytes:
    out = b""
    for message in stream.get("messages", []):
        out += frame(json.dumps(message, ensure_ascii=False).encode("utf-8"), 0x00)
    out += frame(json.dumps(stream.get("end", {}), ensure_ascii=False).encode("utf-8"), 0x02)
    return out


class Handler(BaseHTTPRequestHandler):
    cases = []

    def log_message(self, *args):
        pass

    def _record(self, path, headers, body):
        REQUESTS.append(
            {"method": self.command, "path": path, "headers": dict(headers), "body": body}
        )

    def do_GET(self):
        if self.path == "/__contract/requests":
            data = json.dumps({"requests": REQUESTS}).encode("utf-8")
            self.send_response(200)
            self.send_header("content-type", "application/json")
            self.send_header("content-length", str(len(data)))
            self.end_headers()
            self.wfile.write(data)
            return
        self.send_response(404)
        self.end_headers()

    def do_POST(self):
        if self.path == "/__contract/reset":
            REQUESTS.clear()
            self.send_response(200)
            self.send_header("content-type", "application/json")
            self.end_headers()
            self.wfile.write(b"{}")
            return
        length = int(self.headers.get("content-length", 0) or 0)
        raw = self.rfile.read(length) if length else b""
        try:
            body = json.loads(raw.decode("utf-8")) if raw else {}
        except ValueError:
            body = {"_unparseable": raw.decode("utf-8", "replace")}
        self._record(self.path, self.headers, body)

        case = next((c for c in self.cases if c["request"]["path"] == self.path), None)
        if case is None:
            self._send_json(
                404, {"code": "not_found", "message": "no contract case"}, {}
            )
            return
        resp = case["response"]
        if "bodyText" in resp:
            data = resp["bodyText"].encode("utf-8")
            self.send_response(resp["status"])
            for key, value in (resp.get("headers") or {}).items():
                self.send_header(key, value)
            self.send_header("content-length", str(len(data)))
            self.end_headers()
            self.wfile.write(data)
            return
        if "stream" in resp:
            data = encode_stream(resp["stream"])
            self.send_response(resp["status"])
            for key, value in (resp.get("headers") or {}).items():
                self.send_header(key, value)
            self.send_header("content-length", str(len(data)))
            self.end_headers()
            self.wfile.write(data)
            return
        self._send_json(resp["status"], resp.get("body", {}), resp.get("headers", {}))

    def _send_json(self, status, body, headers):
        data = json.dumps(body, ensure_ascii=False).encode("utf-8")
        self.send_response(status)
        for key, value in (headers or {}).items():
            self.send_header(key, value)
        if "content-type" not in {k.lower() for k in (headers or {})}:
            self.send_header("content-type", "application/json")
        self.send_header("content-length", str(len(data)))
        self.end_headers()
        self.wfile.write(data)


def main() -> int:
    parser = argparse.ArgumentParser()
    parser.add_argument("--port", type=int, default=0)
    parser.add_argument("--cases", default=str(DEFAULT_CASES))
    parser.add_argument("--host", default="127.0.0.1")
    args = parser.parse_args()
    Handler.cases = load_cases(args.cases)
    server = ThreadingHTTPServer((args.host, args.port), Handler)
    host, port = server.server_address[:2]
    print(f"http://{host}:{port}", flush=True)
    try:
        server.serve_forever()
    except KeyboardInterrupt:
        return 0


if __name__ == "__main__":
    raise SystemExit(main())

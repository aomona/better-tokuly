#!/usr/bin/env python3
"""Local Connect-protocol mock server for the Pascal SDK live suite.

Serves the language-neutral vectors in sdk/contract/cases.json over real
HTTP using only the Python standard library (no real Tokuly credentials).

Routes:
  POST /{service}/{Method}  - match a contract case by semantic request body
  GET  /__contract/requests - recorded requests (path, headers, body)
  GET  /__contract/reset    - clear the recording

Prints "TOKULY_MOCK_URL=<url>" on stdout once ready.
"""
import json
import os
import struct
import sys
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer

HERE = os.path.dirname(os.path.abspath(__file__))
# tests/ -> pascal/ -> sdk/ -> repo root
REPO_ROOT = os.path.dirname(os.path.dirname(os.path.dirname(HERE)))
CASES_PATH = os.path.join(REPO_ROOT, "sdk", "contract", "cases.json")

with open(CASES_PATH, encoding="utf-8") as fh:
    DOCUMENT = json.load(fh)

REQUESTS = []


def envelope(flags, payload: bytes) -> bytes:
    return struct.pack(">BI", flags, len(payload)) + payload


def json_equal(a, b) -> bool:
    return json.dumps(a, sort_keys=True) == json.dumps(b, sort_keys=True)


class Handler(BaseHTTPRequestHandler):
    server_version = "TokulyPascalMock/1"
    protocol_version = "HTTP/1.1"

    def log_message(self, *args):
        pass

    def _send(self, status, headers, chunks):
        body_len = sum(len(c) for c in chunks)
        self.send_response(status)
        for name, value in headers:
            self.send_header(name, value)
        self.send_header("Content-Length", str(body_len))
        self.end_headers()
        # Small writes exercise the client's incremental frame parser.
        for chunk in chunks:
            for i in range(0, len(chunk), 7):
                self.wfile.write(chunk[i : i + 7])
                self.wfile.flush()

    def do_GET(self):
        if self.path == "/__contract/requests":
            payload = json.dumps({"requests": REQUESTS}).encode()
            self._send(200, [("Content-Type", "application/json")], [payload])
        elif self.path == "/__contract/reset":
            REQUESTS.clear()
            self._send(200, [("Content-Type", "application/json")], [b"{}"])
        else:
            self._send(404, [("Content-Type", "application/json")],
                        [b'{"code":"not_found","message":"unknown route"}'])

    def do_POST(self):
        length = int(self.headers.get("Content-Length") or 0)
        raw = self.rfile.read(length) if length else b""
        try:
            req_body = json.loads(raw.decode("utf-8") or "{}")
        except Exception:
            req_body = None
        headers = {k.lower(): v for k, v in self.headers.items()}
        service = method = None
        if self.path.startswith("/"):
            rest = self.path[1:]
            if "/" in rest:
                service, method = rest.split("/", 1)
        candidates = [
            c for c in DOCUMENT["cases"]
            if c["request"].get("service") == service
            and c["request"].get("method") == method
        ]
        found = None
        for case in candidates:
            if json_equal(case["request"].get("body", {}), req_body):
                found = case
                break
        REQUESTS.append({
            "path": self.path,
            "headers": headers,
            "body": req_body,
            "streaming": self.path.endswith(
                ("WatchFriendLocations", "WatchLiveShare",
                 "WatchAsset", "DiscoverNearby")),
        })
        if found is None:
            self._send(404, [("Content-Type", "application/json")],
                        [json.dumps({"code": "not_found",
                                     "message": "no contract case for %s" % self.path}
                                    ).encode()])
            return
        resp = found["response"]
        status = resp.get("status", 200)
        resp_headers = [(k, v) for k, v in resp.get("headers", {}).items()]
        if "stream" in resp:
            stream = resp["stream"]
            chunks = []
            for message in stream.get("messages", []):
                chunks.append(envelope(0x00, json.dumps(message).encode()))
            end = stream.get("end", {})
            end_payload = {}
            if isinstance(end, dict) and "error" in end:
                end_payload["error"] = end["error"]
            chunks.append(envelope(0x02, json.dumps(end_payload).encode()))
            self._send(200, resp_headers, chunks)
        elif "bodyText" in resp:
            self._send(status, resp_headers, [resp["bodyText"].encode()])
        elif status != 200:
            self._send(status, resp_headers,
                        [json.dumps(resp.get("body", {})).encode()])
        else:
            self._send(status, resp_headers,
                        [json.dumps(resp.get("body", {})).encode()])


def main() -> int:
    port = int(os.environ.get("TOKULY_MOCK_PORT", "0"))
    server = ThreadingHTTPServer(("127.0.0.1", port), Handler)
    url = "http://127.0.0.1:%d" % server.server_address[1]
    print("TOKULY_MOCK_URL=" + url, flush=True)
    try:
        server.serve_forever()
    except KeyboardInterrupt:
        pass
    return 0


if __name__ == "__main__":
    sys.exit(main())

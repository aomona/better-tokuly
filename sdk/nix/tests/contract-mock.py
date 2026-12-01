#!/usr/bin/env python3
"""Fallback contract mock server (Python standard library only).

Implements the same wire behavior as sdk/contract/mock-server.mjs for the
vectors in sdk/contract/cases.json: unary Connect JSON, Connect JSON error
bodies with x-tokuly-error, non-JSON gateway errors, and enveloped
server-streaming (data frames + terminal end frame, incl. end-frame errors).
Records requests at GET /__contract/requests and clears them at
POST /__contract/reset, matching the reference mock's introspection API.

Used by tests/run-tests.sh only when node (+tsx) is unavailable. The
preferred backend is always the reference mock server.
"""

import json
import struct
import sys
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path

NIX_DIR = Path(__file__).resolve().parent.parent
CASES = json.loads((NIX_DIR.parent / "contract" / "cases.json").read_text(encoding="utf-8"))["cases"]
BY_PATH = {c["request"]["path"]: c for c in CASES}
REQUESTS = []


def de_envelope(data):
    """Return (payloads, end_error). payloads: list of data-frame JSON values."""
    payloads = []
    off = 0
    first_payload = None
    while off + 5 <= len(data):
        flags, length = struct.unpack(">BI", data[off:off + 5])
        frame = data[off + 5:off + 5 + length]
        if len(frame) < length:
            break
        off += 5 + length
        if flags == 0:
            value = json.loads(frame.decode("utf-8"))
            payloads.append(value)
            if first_payload is None:
                first_payload = value
        elif flags == 2:
            break
    return payloads, first_payload


def send_json(handler, status, body, extra_headers=()):
    data = json.dumps(body, ensure_ascii=False).encode("utf-8")
    handler.send_response(status)
    handler.send_header("content-type", "application/json")
    handler.send_header("content-length", str(len(data)))
    for name, value in extra_headers:
        handler.send_header(name, value)
    handler.end_headers()
    handler.wfile.write(data)


class Handler(BaseHTTPRequestHandler):
    server_version = "tokuly-nix-fallback-mock"

    def log_message(self, *args):
        pass

    def _record(self, body, raw_body=None, non_compliant=False):
        headers = {k.lower(): v for k, v in dict(self.headers).items()}
        entry = {
            "method": self.command,
            "path": self.path.split("?")[0],
            "headers": headers,
            "body": body,
        }
        if raw_body is not None:
            entry["rawBody"] = raw_body
        if non_compliant:
            entry["nonCompliantResponse"] = True
        REQUESTS.append(entry)

    def do_GET(self):
        if self.path == "/__contract/requests":
            return send_json(self, 200, {"requests": REQUESTS})
        self.send_response(404)
        self.end_headers()

    def do_POST(self):
        if self.path == "/__contract/reset":
            REQUESTS.clear()
            length = int(self.headers.get("content-length") or 0)
            self.rfile.read(length)
            return send_json(self, 200, {})
        length = int(self.headers.get("content-length") or 0)
        raw = self.rfile.read(length)
        case = BY_PATH.get(self.path.split("?")[0])
        if case is None:
            return send_json(self, 404, {"code": "unimplemented",
                                         "message": "unknown method"})
        req = case["request"]
        is_stream = req.get("contentType", "") == "application/connect+json"
        if is_stream:
            payloads, body = de_envelope(raw)
            body = body if body is not None else {}
        else:
            body = json.loads(raw.decode("utf-8")) if raw.strip() else {}
        self._record(body)

        resp = case["response"]
        if "bodyText" in resp:  # non-JSON gateway error
            # Annotate the single recorded request (recorded above); a second
            # entry would break the driver's one-request-per-vector assertion.
            REQUESTS[-1]["rawBody"] = resp["bodyText"]
            REQUESTS[-1]["nonCompliantResponse"] = True
            data = resp["bodyText"].encode("utf-8")
            self.send_response(resp["status"])
            for name, value in resp.get("headers", {}).items():
                self.send_header(name, value)
            self.send_header("content-length", str(len(data)))
            self.end_headers()
            self.wfile.write(data)
            return

        if is_stream:
            stream = resp.get("stream", {})
            out = b""
            for message in stream.get("messages", []):
                payload = json.dumps(message, ensure_ascii=False).encode("utf-8")
                out += struct.pack(">BI", 0, len(payload)) + payload
            end = stream.get("end", {})
            end_payload = json.dumps(end, ensure_ascii=False).encode("utf-8")
            out += struct.pack(">BI", 2, len(end_payload)) + end_payload
            self.send_response(resp["status"])
            for name, value in resp.get("headers", {}).items():
                self.send_header(name, value)
            self.send_header("content-length", str(len(out)))
            self.end_headers()
            self.wfile.write(out)
            return

        body_out = resp["body"]
        if isinstance(body_out, dict) and "code" in body_out:
            return send_json(self, resp["status"], body_out,
                             [(k, v) for k, v in resp.get("headers", {}).items()
                              if k.lower() != "content-type"])
        return send_json(self, resp["status"], body_out)


def main():
    port = int(sys.argv[1]) if len(sys.argv) > 1 else 8080
    server = ThreadingHTTPServer(("127.0.0.1", port), Handler)
    print(f"tokuly-nix fallback contract mock on http://127.0.0.1:{port}", flush=True)
    server.serve_forever()


if __name__ == "__main__":
    main()

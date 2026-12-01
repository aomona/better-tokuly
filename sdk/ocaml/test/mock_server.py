#!/usr/bin/env python3
"""Minimal Tokuly Connect mock server for the OCaml SDK e2e tests.

Implements the wire behavior of sdk/contract/cases.json over real HTTP:
unary Connect JSON, Connect error objects (code/message/details +
x-tokuly-error), non-JSON gateway errors, and Connect envelope framing for
server-streaming RPCs. Standard library only.

Endpoints:
  POST <connect path>   route by path + request JSON (see ROUTES below)
  GET  /__last           last received request {method, path, headers, body}
  GET  /__reset          clear recorded state
"""
import argparse
import json
import struct
import threading
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer

STATE = {"last": None}
LOCK = threading.Lock()


def envelope(flags, payload: bytes) -> bytes:
    return struct.pack(">BI", flags, len(payload)) + payload


def stream_body(messages, end=None):
    out = b""
    for m in messages:
        out += envelope(0x00, json.dumps(m).encode())
    out += envelope(0x02, json.dumps(end or {}).encode())
    return out


def handle_route(path, body):
    """Returns (status, headers, raw_bytes)."""
    if path == "/tokuly.identity.v1.AuthService/GetAuthCapabilities":
        return 200, {"Content-Type": "application/json"}, b'{"capabilities":{"passkeysAvailable":true}}'
    if path == "/tokuly.identity.v1.AuthService/SignIn":
        if (body.get("identifier") == "alice" and isinstance(body.get("client"), dict)
                and body["client"].get("deviceName") == "Pixel 10"):
            return 200, {"Content-Type": "application/json"}, json.dumps({
                "accessToken": "access-token", "refreshToken": "refresh-token",
                "mfaRequired": False, "sessionId": "session-1"}).encode()
        return 400, {"Content-Type": "application/json"}, json.dumps({
            "code": "invalid_argument", "message": "bad sign-in"}).encode()
    if path == "/tokuly.spaces.v1.SpaceService/UpdateSpace":
        ok = (body.get("spaceId") == "space-1" and isinstance(body.get("tags"), list)
              and body.get("audience") == "SPACE_AUDIENCE_FRIENDS"
              and body.get("scheduledAt") == "2026-12-01T10:00:00Z")
        if ok:
            return 200, {"Content-Type": "application/json"}, b"{}"
        return 400, {"Content-Type": "application/json"}, json.dumps({
            "code": "invalid_argument", "message": "bad update-space"}).encode()
    if path == "/tokuly.social.v1.FollowService/UpdateFollowPrefs":
        if body.get("muteSeconds") == "3600" and body.get("notifyLevel") == "FOLLOW_NOTIFY_LEVEL_ALL":
            return 200, {"Content-Type": "application/json"}, b"{}"
        return 400, {"Content-Type": "application/json"}, json.dumps({
            "code": "invalid_argument", "message": "bad follow-prefs"}).encode()
    if path == "/tokuly.stamp.v1.StampLibraryService/CutOutSubject":
        if body.get("image") == "AQID":
            return 200, {"Content-Type": "application/json"}, b"{}"
        return 400, {"Content-Type": "application/json"}, json.dumps({
            "code": "invalid_argument", "message": "bad image"}).encode()
    if path == "/tokuly.ask.v1.QuestionBoxService/BlockSender":
        if "questionId" in body and len(body) == 1:
            return 200, {"Content-Type": "application/json"}, b"{}"
        return 400, {"Content-Type": "application/json"}, json.dumps({
            "code": "invalid_argument", "message": "bad block-sender"}).encode()
    if path == "/tokuly.identity.v1.AuthService/CheckHandle":
        if body.get("handle") == "rate-limited":
            return 429, {"Content-Type": "application/json",
                         "X-Tokuly-Error": "RATE_LIMITED"}, json.dumps({
                "code": "resource_exhausted", "message": "too many handle checks",
                "details": [{"type": "google.protobuf.StringValue",
                             "value": "RATE_LIMITED"}]}).encode()
        return 200, {"Content-Type": "application/json"}, b'{"available":true}'
    if path == "/tokuly.identity.v1.AuthService/VerifyEmail":
        if body.get("token") == "gateway-error":
            return 502, {"Content-Type": "text/plain"}, b"bad gateway"
        return 200, {"Content-Type": "application/json"}, b"{}"
    if path == "/tokuly.geo.v1.LocationService/WatchFriendLocations":
        return 200, {"Content-Type": "application/connect+json"}, stream_body(
            [{"location": {"userId": "user-1"}}, {"location": {"userId": "user-2"}}])
    if path == "/tokuly.geo.v1.LocationService/WatchLiveShare":
        if body.get("token") == "expired-token":
            return 200, {"Content-Type": "application/connect+json"}, stream_body(
                [], {"error": {"code": "permission_denied",
                               "message": "location sharing is disabled"}})
        return 200, {"Content-Type": "application/connect+json"}, stream_body([])
    return 404, {"Content-Type": "application/json"}, json.dumps({
        "code": "unimplemented", "message": "unknown mock route " + path}).encode()


class Handler(BaseHTTPRequestHandler):
    protocol_version = "HTTP/1.1"

    def log_message(self, *args):
        pass

    def _send(self, status, headers, raw: bytes):
        self.send_response(status)
        for k, v in headers.items():
            self.send_header(k, v)
        self.send_header("Content-Length", str(len(raw)))
        self.send_header("Connection", "close")
        self.end_headers()
        self.wfile.write(raw)

    def do_GET(self):
        if self.path == "/__last":
            with LOCK:
                last = STATE["last"]
            self._send(200, {"Content-Type": "application/json"},
                       json.dumps(last or {}).encode())
        elif self.path == "/__reset":
            with LOCK:
                STATE["last"] = None
            self._send(200, {"Content-Type": "application/json"}, b"{}")
        else:
            self._send(404, {"Content-Type": "application/json"},
                       b'{"code":"unimplemented","message":"not found"}')

    def do_POST(self):
        length = int(self.headers.get("Content-Length", "0") or "0")
        raw = self.rfile.read(length) if length > 0 else b""
        try:
            body = json.loads(raw.decode() or "{}")
        except Exception:
            body = {}
        with LOCK:
            STATE["last"] = {
                "method": "POST",
                "path": self.path,
                "headers": {k.lower(): v for k, v in dict(self.headers).items()},
                "body": body,
                "rawBody": raw.decode(errors="replace"),
            }
        status, headers, out = handle_route(self.path, body)
        self._send(status, headers, out)


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--port", type=int, default=18080)
    args = ap.parse_args()
    server = ThreadingHTTPServer(("127.0.0.1", args.port), Handler)
    print("mock listening on 127.0.0.1:%d" % args.port, flush=True)
    server.serve_forever()


if __name__ == "__main__":
    main()

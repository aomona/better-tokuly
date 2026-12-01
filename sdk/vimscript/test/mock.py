#!/usr/bin/env python3
"""Minimal Connect-JSON mock for the Tokuly Vim script SDK e2e tests.

Implements the routing semantics of sdk/contract/cases.json without any
Node dependency: unary POST routes returning protoJSON, Connect error
bodies with x-tokuly-error, a plain-text gateway error, and
application/connect+json envelope-framed server streams.

Endpoints:
  POST /{service}/{Method}   contract RPCs (unary or streaming)
  GET  /__contract/requests  recorded requests (method/path/headers/body)
  POST /__contract/reset     clear the recording
"""
import json
import struct
import sys
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer

CASES = [
    {
        "id": "auth-capabilities-success",
        "path": "/tokuly.identity.v1.AuthService/GetAuthCapabilities",
        "body": {},
        "status": 200,
        "headers": {"content-type": "application/json"},
        "response": {"capabilities": {"passkeysAvailable": True}},
    },
    {
        "id": "sign-in-nested-scalars",
        "path": "/tokuly.identity.v1.AuthService/SignIn",
        "body": {
            "identifier": "alice",
            "password": "secret",
            "client": {
                "platform": "PLATFORM_ANDROID",
                "deviceName": "Pixel 10",
                "appVersion": "1.0.0",
                "deviceId": "device-1",
                "locale": "ja-JP",
                "timeZone": "Asia/Tokyo",
            },
            "addAccount": False,
        },
        "status": 200,
        "headers": {"content-type": "application/json"},
        "response": {
            "accessToken": "access-token",
            "refreshToken": "refresh-token",
            "mfaRequired": False,
            "sessionId": "session-1",
        },
    },
    {
        "id": "update-space-well-known-types",
        "path": "/tokuly.spaces.v1.SpaceService/UpdateSpace",
        "body": {
            "spaceId": "space-1",
            "title": "勉強会",
            "tags": ["study", "friends"],
            "setTags": True,
            "audience": "SPACE_AUDIENCE_FRIENDS",
            "scheduledAt": "2026-12-01T10:00:00Z",
        },
        "status": 200,
        "headers": {"content-type": "application/json"},
        "response": {},
    },
    {
        "id": "follow-prefs-int64",
        "path": "/tokuly.social.v1.FollowService/UpdateFollowPrefs",
        "body": {
            "userId": "user-1",
            "muted": True,
            "muteSeconds": "3600",
            "notifyLevel": "FOLLOW_NOTIFY_LEVEL_ALL",
        },
        "status": 200,
        "headers": {"content-type": "application/json"},
        "response": {},
    },
    {
        "id": "cut-out-subject-bytes",
        "path": "/tokuly.stamp.v1.StampLibraryService/CutOutSubject",
        "body": {"image": "AQID"},
        "status": 200,
        "headers": {"content-type": "application/json"},
        "response": {},
    },
    {
        "id": "block-sender-oneof",
        "path": "/tokuly.ask.v1.QuestionBoxService/BlockSender",
        "body": {"questionId": "question-1"},
        "status": 200,
        "headers": {"content-type": "application/json"},
        "response": {},
    },
    {
        "id": "connect-error",
        "path": "/tokuly.identity.v1.AuthService/CheckHandle",
        "body": {"handle": "rate-limited"},
        "status": 429,
        "headers": {
            "content-type": "application/json",
            "x-tokuly-error": "RATE_LIMITED",
        },
        "response": {
            "code": "resource_exhausted",
            "message": "too many handle checks",
            "details": [
                {"type": "google.protobuf.StringValue", "value": "RATE_LIMITED"}
            ],
        },
    },
    {
        "id": "non-json-error",
        "path": "/tokuly.identity.v1.AuthService/VerifyEmail",
        "body": {"token": "gateway-error"},
        "status": 502,
        "headers": {"content-type": "text/plain"},
        "raw": "bad gateway",
    },
    {
        "id": "watch-friend-locations-stream",
        "path": "/tokuly.geo.v1.LocationService/WatchFriendLocations",
        "body": {},
        "status": 200,
        "headers": {"content-type": "application/connect+json"},
        "stream": [
            {"location": {"userId": "user-1"}},
            {"location": {"userId": "user-2"}},
        ],
        "end": {},
    },
    {
        "id": "watch-friend-locations-stream-error",
        "path": "/tokuly.geo.v1.LocationService/WatchLiveShare",
        "body": {"token": "expired-token"},
        "status": 200,
        "headers": {"content-type": "application/connect+json"},
        "stream": [],
        "end": {
            "error": {
                "code": "permission_denied",
                "message": "location sharing is disabled",
            }
        },
    },
]


def encode_stream(messages, end) -> bytes:
    out = b""
    for message in messages:
        payload = json.dumps(message, ensure_ascii=False).encode("utf-8")
        out += bytes([0]) + struct.pack(">I", len(payload)) + payload
    payload = json.dumps(end, ensure_ascii=False).encode("utf-8")
    out += bytes([2]) + struct.pack(">I", len(payload)) + payload
    return out


class Handler(BaseHTTPRequestHandler):
    requests = []
    protocol_version = "HTTP/1.1"

    def log_message(self, *args):
        pass

    def _send(self, status, headers, body: bytes):
        self.send_response(status)
        for name, value in headers.items():
            self.send_header(name, value)
        self.send_header("content-length", str(len(body)))
        self.end_headers()
        self.wfile.write(body)

    def do_GET(self):
        if self.path == "/__contract/requests":
            self._send(
                200,
                {"content-type": "application/json"},
                json.dumps({"requests": Handler.requests}).encode(),
            )
        else:
            self._send(404, {"content-type": "application/json"}, b'{"code":"not_found"}')

    def do_POST(self):
        if self.path == "/__contract/reset":
            Handler.requests = []
            length = int(self.headers.get("content-length") or 0)
            if length:
                self.rfile.read(length)
            self._send(200, {"content-type": "application/json"}, b"{}")
            return
        length = int(self.headers.get("content-length") or 0)
        raw = self.rfile.read(length) if length else b""
        try:
            body = json.loads(raw.decode("utf-8")) if raw.strip() else {}
        except ValueError:
            body = {"__unparseable__": raw.decode("utf-8", "replace")}
        lowered = {name.lower(): value for name, value in self.headers.items()}
        Handler.requests.append(
            {
                "method": "POST",
                "path": self.path,
                "headers": lowered,
                "body": body,
            }
        )
        for case in CASES:
            if case["path"] == self.path and case["body"] == body:
                if "stream" in case:
                    self._send(
                        case["status"], case["headers"],
                        encode_stream(case["stream"], case["end"]),
                    )
                elif "raw" in case:
                    self._send(
                        case["status"], case["headers"],
                        case["raw"].encode("utf-8"),
                    )
                else:
                    self._send(
                        case["status"], case["headers"],
                        json.dumps(case["response"]).encode("utf-8"),
                    )
                return
        self._send(
            404,
            {"content-type": "application/json"},
            json.dumps(
                {"code": "not_found", "message": "no contract case"}
            ).encode("utf-8"),
        )


def main() -> int:
    port = int(sys.argv[1]) if len(sys.argv) > 1 else 0
    server = ThreadingHTTPServer(("127.0.0.1", port), Handler)
    print(server.server_address[1], flush=True)
    try:
        server.serve_forever()
    except KeyboardInterrupt:
        pass
    return 0


if __name__ == "__main__":
    raise SystemExit(main())

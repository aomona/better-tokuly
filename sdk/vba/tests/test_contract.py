"""Contract tests for the VBA SDK, runnable locally without Tokuly credentials.

Strategy (Tier 3): VBA cannot execute on this Linux host, so these tests drive
``vba_harness.py`` — a line-for-line Python mirror of the VBA transport logic
(TokulyClient.cls / TokulyJson.bas / TokulyStream.bas / TokulyServices.bas) —
against a stdlib-only local mock server that implements the language-neutral
vectors in ``sdk/contract/cases.json``:

- request path is ``/{service}/{method}``
- Connect headers + bearer token are sent
- protoJSON lowerCamelCase is preserved (nested message, enum, repeated,
  int64-as-string, bytes-as-base64, Timestamp, oneof)
- success bodies decode; Connect code/message/details/reason are preserved
- non-JSON gateway errors keep HTTP status + raw body
- server-streaming data/end/error frames parse per the Connect envelope framing

Run: ``python3 tests/run_tests.py`` (or ``python3 -m unittest discover -s tests``).
"""

import json
import os
import threading
import unittest
from http.server import BaseHTTPRequestHandler, HTTPServer

import vba_harness as H

HERE = os.path.dirname(os.path.abspath(__file__))
VBA_DIR = os.path.dirname(HERE)
CASES_PATH = os.path.normpath(os.path.join(VBA_DIR, "..", "contract", "cases.json"))
RPCS_PATH = os.path.normpath(os.path.join(VBA_DIR, "..", "catalog", "rpcs.json"))


def load_cases():
    with open(CASES_PATH, encoding="utf-8") as fh:
        return json.load(fh)["cases"]


def case_by_id(cases, case_id):
    for case in cases:
        if case["id"] == case_id:
            return case
    raise KeyError(case_id)


class ContractHandler(BaseHTTPRequestHandler):
    """Minimal Connect-JSON mock implementing the contract vectors."""

    cases = []
    requests = []
    protocol_version = "HTTP/1.1"

    def log_message(self, *args):
        pass

    def _read_json(self):
        length = int(self.headers.get("Content-Length", "0") or "0")
        raw = self.rfile.read(length) if length else b""
        return raw.decode("utf-8") if raw else ""

    def _record(self, body_text):
        try:
            parsed = json.loads(body_text) if body_text else {}
        except ValueError:
            parsed = {}
        ContractHandler.requests.append({
            "path": self.path.split("?")[0],
            "headers": {k.lower(): v for k, v in self.headers.items()},
            "body": parsed,
            "raw": body_text,
        })

    def _send_json(self, status, obj, extra=None):
        payload = json.dumps(obj).encode("utf-8")
        self.send_response(status)
        self.send_header("Content-Type", "application/json")
        self.send_header("Content-Length", str(len(payload)))
        for key, value in (extra or {}).items():
            self.send_header(key, value)
        self.end_headers()
        self.wfile.write(payload)

    def do_POST(self):
        body_text = self._read_json()
        self._record(body_text)
        path = self.path.split("?")[0]
        match = next((c for c in self.cases if c["request"]["path"] == path), None)
        if match is None:
            self._send_json(404, {"code": "not_found", "message": "no contract case for " + path})
            return
        expected = match["request"].get("body", {})
        try:
            actual = json.loads(body_text) if body_text else {}
        except ValueError:
            actual = None
        if actual != expected:
            self._send_json(400, {"code": "invalid_argument",
                                 "message": "request body does not match case " + match["id"]})
            return
        response = match["response"]
        ctype = response.get("headers", {}).get("content-type", "application/json")
        if "bodyText" in response:  # non-compliant gateway case
            payload = response["bodyText"].encode("utf-8")
            self.send_response(response["status"])
            self.send_header("Content-Type", ctype)
            self.send_header("Content-Length", str(len(payload)))
            self.end_headers()
            self.wfile.write(payload)
            return
        if "stream" in response:  # server-streaming case
            frames = b""
            for message in response["stream"].get("messages", []):
                frames += H.build_data_frame(json.dumps(message))
            end = response["stream"].get("end", {})
            if isinstance(end, dict) and "error" in end:
                frames += H.build_end_frame(json.dumps(end["error"]))
            else:
                frames += H.build_end_frame()
            self.send_response(response["status"])
            self.send_header("Content-Type", ctype)
            self.send_header("Content-Length", str(len(frames)))
            for key, value in response.get("headers", {}).items():
                if key.lower() not in ("content-type", "content-length"):
                    self.send_header(key, value)
            self.end_headers()
            self.wfile.write(frames)
            return
        extra = {k: v for k, v in response.get("headers", {}).items()
                 if k.lower() not in ("content-type", "content-length")}
        self._send_json(response["status"], response.get("body", {}), extra)


class ContractTest(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.cases = load_cases()
        ContractHandler.cases = cls.cases
        cls.server = HTTPServer(("127.0.0.1", 0), ContractHandler)
        cls.port = cls.server.server_address[1]
        cls.thread = threading.Thread(target=cls.server.serve_forever, daemon=True)
        cls.thread.start()
        cls.config = H.TokulyConfig("http://127.0.0.1:%d" % cls.port,
                                    access_token="contract-token",
                                    client_platform="vba/test")

    @classmethod
    def tearDownClass(cls):
        cls.server.shutdown()
        cls.thread.join(timeout=5)

    def setUp(self):
        ContractHandler.requests = []

    def last_request(self):
        self.assertTrue(ContractHandler.requests, "mock server recorded no request")
        return ContractHandler.requests[-1]

    def call(self, case_id):
        case = case_by_id(self.cases, case_id)
        req = case["request"]
        body = json.dumps(req.get("body", {}))
        kind = case["expect"]["kind"]
        if kind in ("stream", "streamError"):
            return H.stream_call(self.config, req["service"], req["method"], body)
        return H.send_unary(self.config, req["service"], req["method"], body)

    # ---- unary success -------------------------------------------------

    def test_auth_capabilities_empty_request_and_bearer(self):
        text = self.call("auth-capabilities-success")
        doc = json.loads(text)
        # protoJSON lowerCamelCase preserved end to end.
        self.assertTrue(doc["capabilities"]["passkeysAvailable"])
        req = self.last_request()
        self.assertEqual(req["path"], "/tokuly.identity.v1.AuthService/GetAuthCapabilities")
        self.assertEqual(req["headers"].get("content-type"), "application/json")
        self.assertEqual(req["headers"].get("connect-protocol-version"), "1")
        self.assertEqual(req["headers"].get("authorization"), "Bearer contract-token")
        self.assertEqual(req["body"], {})

    def test_sign_in_nested_scalars(self):
        text = self.call("sign-in-nested-scalars")
        doc = json.loads(text)
        self.assertEqual(doc["accessToken"], "access-token")
        self.assertEqual(doc["sessionId"], "session-1")
        req = self.last_request()
        client = req["body"]["client"]
        self.assertEqual(client["platform"], "PLATFORM_ANDROID")
        self.assertEqual(client["timeZone"], "Asia/Tokyo")
        self.assertFalse(req["body"]["addAccount"])

    def test_update_space_well_known_types(self):
        self.call("update-space-well-known-types")
        req = self.last_request()
        # Timestamp stays RFC 3339 text; repeated + enum + bool pass through.
        self.assertEqual(req["body"]["scheduledAt"], "2026-12-01T10:00:00Z")
        self.assertEqual(req["body"]["tags"], ["study", "friends"])
        self.assertEqual(req["body"]["audience"], "SPACE_AUDIENCE_FRIENDS")
        self.assertEqual(req["body"]["title"], "勉強会")

    def test_follow_prefs_int64_as_string(self):
        self.call("follow-prefs-int64")
        req = self.last_request()
        # int64 MUST stay a JSON string — a float64 parse would lose precision.
        self.assertEqual(req["body"]["muteSeconds"], "3600")
        self.assertIsInstance(req["body"]["muteSeconds"], str)
        self.assertEqual(req["body"]["notifyLevel"], "FOLLOW_NOTIFY_LEVEL_ALL")

    def test_cut_out_subject_bytes_base64(self):
        self.call("cut-out-subject-bytes")
        req = self.last_request()
        self.assertEqual(req["body"]["image"], "AQID")

    def test_block_sender_oneof(self):
        text = self.call("block-sender-oneof")
        self.assertEqual(json.loads(text), {})
        req = self.last_request()
        self.assertEqual(req["body"], {"questionId": "question-1"})

    # ---- errors --------------------------------------------------------

    def test_connect_error_preserved(self):
        with self.assertRaises(H.TokulyError) as ctx:
            self.call("connect-error")
        err = ctx.exception
        self.assertEqual(err.http_status, 429)
        self.assertEqual(err.code, "resource_exhausted")
        self.assertEqual(err.message, "too many handle checks")
        self.assertEqual(err.reason, "RATE_LIMITED")  # x-tokuly-error
        details = json.loads(err.details)
        self.assertEqual(details[0]["value"], "RATE_LIMITED")

    def test_non_json_gateway_error(self):
        with self.assertRaises(H.TokulyError) as ctx:
            self.call("non-json-error")
        err = ctx.exception
        self.assertEqual(err.http_status, 502)
        self.assertEqual(err.raw_body, "bad gateway")
        self.assertEqual(err.message, "bad gateway")

    # ---- server streaming ----------------------------------------------

    def test_watch_friend_locations_stream(self):
        messages = self.call("watch-friend-locations-stream")
        self.assertEqual(len(messages), 2)
        users = [json.loads(m)["location"]["userId"] for m in messages]
        self.assertEqual(users, ["user-1", "user-2"])
        req = self.last_request()
        self.assertEqual(req["path"], "/tokuly.geo.v1.LocationService/WatchFriendLocations")
        self.assertEqual(req["headers"].get("content-type"), "application/connect+json")
        self.assertEqual(req["headers"].get("connect-protocol-version"), "1")

    def test_watch_live_share_stream_error(self):
        with self.assertRaises(H.TokulyError) as ctx:
            self.call("watch-friend-locations-stream-error")
        err = ctx.exception
        self.assertEqual(err.code, "permission_denied")
        self.assertEqual(err.message, "location sharing is disabled")
        req = self.last_request()
        self.assertEqual(req["path"], "/tokuly.geo.v1.LocationService/WatchLiveShare")

    # ---- transport ------------------------------------------------------

    def test_url_and_config(self):
        cfg = H.TokulyConfig("https://api.tokuly.example/", "tok")
        self.assertEqual(H.service_url(cfg, "tokuly.identity.v1.AuthService", "SignIn"),
                         "https://api.tokuly.example/tokuly.identity.v1.AuthService/SignIn")
        headers = H.build_headers(cfg, "application/json")
        self.assertEqual(headers["Authorization"], "Bearer tok")
        self.assertEqual(headers["Connect-Protocol-Version"], "1")
        with self.assertRaises(ValueError):
            H.TokulyConfig("  ")

    def test_unreachable_host_is_unavailable(self):
        cfg = H.TokulyConfig("http://127.0.0.1:1", timeout_ms=1000)
        with self.assertRaises(H.TokulyError) as ctx:
            H.send_unary(cfg, "tokuly.identity.v1.AuthService", "SignIn", "{}")
        self.assertEqual(ctx.exception.code, "unavailable")


if __name__ == "__main__":
    unittest.main()

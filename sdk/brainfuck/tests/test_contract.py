"""Contract tests: wire behavior against the stdlib mock (no credentials).

Mirrors ``sdk/contract/cases.json`` through the host bridge:

- request path is ``{service}/{method}``
- Connect headers + bearer token are sent
- protoJSON lowerCamelCase / nested / enum / repeated / int64 / bytes /
  Timestamp / oneof survive the round trip byte-identical
- success bodies decode
- Connect error status/code/message/details/reason survive
- non-JSON gateway errors keep status + raw body
- server-streaming data/end/error frames decode incrementally
- a Brainfuck program genuinely builds a request body in the call path
"""

import json
import os
import sys
import unittest
import urllib.request

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
sys.path.insert(0, ROOT)

from host.bridge import build_body_file, execute_file, parse_envelope  # noqa: E402
from host.client import TokulyClient  # noqa: E402
from host.errors import TokulyError  # noqa: E402
from tests.mock_server import MockServer  # noqa: E402

TOKEN = "contract-token"


def recorded(server: MockServer, index: int = -1) -> dict:
    with urllib.request.urlopen(f"{server.url}/__contract/requests") as response:
        payload = json.loads(response.read().decode("utf-8"))
    return payload["requests"][index]


class ContractTest(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.server = MockServer().start()
        cls.addClassCleanup(cls.server.stop)

    def setUp(self):
        urllib.request.urlopen(
            urllib.request.Request(f"{self.server.url}/__contract/reset", data=b"{}")
        ).read()

    def client(self, **kwargs) -> TokulyClient:
        kwargs.setdefault("access_token", TOKEN)
        return TokulyClient(self.server.url, **kwargs)

    # -- unary -----------------------------------------------------------
    def test_empty_unary_path_headers_body(self):
        body = build_body_file(os.path.join(ROOT, "src", "empty_body.b"))
        self.assertEqual(body, {})
        response = self.client().call(
            "tokuly.identity.v1.AuthService", "GetAuthCapabilities", body
        )
        self.assertEqual(response, {"capabilities": {"passkeysAvailable": True}})
        request = recorded(self.server)
        self.assertEqual(
            request["path"], "/tokuly.identity.v1.AuthService/GetAuthCapabilities"
        )
        self.assertEqual(request["headers"].get("content-type"), "application/json")
        self.assertEqual(request["headers"].get("connect-protocol-version"), "1")
        self.assertEqual(request["headers"].get("authorization"), "Bearer contract-token")

    def test_nested_enum_bool_lower_camel(self):
        body = {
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
        }
        response = self.client().call("tokuly.identity.v1.AuthService", "SignIn", body)
        self.assertEqual(response["accessToken"], "access-token")
        self.assertEqual(response["sessionId"], "session-1")
        request = recorded(self.server)
        self.assertEqual(request["body"], body)
        self.assertIn("deviceName", request["body"]["client"])
        self.assertNotIn("device_name", request["body"]["client"])

    def test_well_known_types_passthrough(self):
        body = {
            "spaceId": "space-1",
            "title": "勉強会",
            "tags": ["study", "friends"],
            "setTags": True,
            "audience": "SPACE_AUDIENCE_FRIENDS",
            "scheduledAt": "2026-12-01T10:00:00Z",
        }
        self.client().call("tokuly.spaces.v1.SpaceService", "UpdateSpace", body)
        self.assertEqual(recorded(self.server)["body"], body)

    def test_int64_string_enum(self):
        body = {
            "userId": "user-1",
            "muted": True,
            "muteSeconds": "3600",
            "notifyLevel": "FOLLOW_NOTIFY_LEVEL_ALL",
        }
        self.client().call("tokuly.social.v1.FollowService", "UpdateFollowPrefs", body)
        sent = recorded(self.server)["body"]
        self.assertEqual(sent["muteSeconds"], "3600")
        self.assertIsInstance(sent["muteSeconds"], str)

    def test_bytes_base64(self):
        body = {"image": "AQID"}
        self.client().call("tokuly.stamp.v1.StampLibraryService", "CutOutSubject", body)
        self.assertEqual(recorded(self.server)["body"], body)

    def test_oneof_single_member(self):
        body = {"questionId": "question-1"}
        self.client().call("tokuly.ask.v1.QuestionBoxService", "BlockSender", body)
        self.assertEqual(recorded(self.server)["body"], body)

    # -- errors ----------------------------------------------------------
    def test_connect_error_preserved(self):
        with self.assertRaises(TokulyError) as caught:
            self.client().call(
                "tokuly.identity.v1.AuthService",
                "CheckHandle",
                {"handle": "rate-limited"},
            )
        error = caught.exception
        self.assertEqual(error.status, 429)
        self.assertEqual(error.code, "resource_exhausted")
        self.assertEqual(error.message, "too many handle checks")
        self.assertEqual(error.reason, "RATE_LIMITED")
        self.assertEqual(error.headers.get("x-tokuly-error"), "RATE_LIMITED")
        self.assertTrue(
            any(d.get("value") == "RATE_LIMITED" for d in error.details),
            error.details,
        )
        self.assertIn("resource_exhausted", error.raw)

    def test_non_json_gateway_error(self):
        with self.assertRaises(TokulyError) as caught:
            self.client().call(
                "tokuly.identity.v1.AuthService", "VerifyEmail", {"token": "gateway-error"}
            )
        error = caught.exception
        self.assertEqual(error.status, 502)
        self.assertIsNone(error.code)
        self.assertEqual(error.raw, "bad gateway")
        self.assertEqual(error.message, "bad gateway")

    # -- streaming -------------------------------------------------------
    def test_streaming_success_incremental(self):
        client = self.client()
        messages = []
        iterator = client.stream(
            "tokuly.geo.v1.LocationService", "WatchFriendLocations", {}
        )
        self.assertTrue(hasattr(iterator, "__next__"))
        for message in iterator:
            messages.append(message)
        self.assertEqual(len(messages), 2)
        self.assertEqual(messages[0]["location"]["userId"], "user-1")
        self.assertEqual(messages[1]["location"]["userId"], "user-2")
        request = recorded(self.server)
        self.assertEqual(request["headers"].get("content-type"), "application/connect+json")
        self.assertEqual(request["headers"].get("connect-protocol-version"), "1")

    def test_streaming_end_error(self):
        with self.assertRaises(TokulyError) as caught:
            self.client().collect(
                "tokuly.geo.v1.LocationService",
                "WatchLiveShare",
                {"token": "expired-token"},
            )
        error = caught.exception
        self.assertEqual(error.code, "permission_denied")
        self.assertEqual(error.message, "location sharing is disabled")

    # -- brainfuck in the call path --------------------------------------
    def test_brainfuck_envelope_drives_call(self):
        stdout = execute_file(os.path.join(ROOT, "examples", "hello.b"))
        service, method, body = parse_envelope(stdout)
        self.assertEqual(service, "tokuly.identity.v1.AuthService")
        self.assertEqual(method, "GetAuthCapabilities")
        response = self.client().call(service, method, body)
        self.assertTrue(response["capabilities"]["passkeysAvailable"])

    def test_generated_service_client(self):
        from generated import clients as gen

        service = gen.SERVICES["tokuly.identity.v1.AuthService"](self.client())
        response = service.get_auth_capabilities({})
        self.assertTrue(response["capabilities"]["passkeysAvailable"])


if __name__ == "__main__":
    unittest.main()

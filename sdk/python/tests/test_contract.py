"""Contract tests for the Tokuly Python SDK (no real credentials needed).

Each test replays a vector from ``sdk/contract/cases.json`` against the
in-process mock in :mod:`mock_server` and asserts the wire behaviour required
by ``sdk/README.md``: request paths, Connect headers, bearer tokens, protoJSON
lowerCamelCase, nested/enum/repeated/int64/bytes/Timestamp/oneof serialisation,
success decoding, error preservation (status/code/message/details/reason), and
incremental server-streaming (data/end/error frames).
"""

from __future__ import annotations

import asyncio
import json
import sys
import time
import unittest
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))

import mock_server
from google.protobuf import json_format
from google.protobuf.wrappers_pb2 import StringValue

sys.path.insert(0, str(Path(__file__).resolve().parent.parent / "src"))

from tokuly import AsyncTokulyClient, TokulyClient  # noqa: E402
from tokuly.common.v1 import common_pb2  # noqa: E402
from tokuly.errors import TokulyApiError  # noqa: E402
from tokuly.geo.v1 import geo_pb2  # noqa: E402
from tokuly.identity.v1 import identity_pb2  # noqa: E402


def _json(message) -> dict:
    return json.loads(json_format.MessageToJson(message))


class ContractTest(unittest.TestCase):
    @classmethod
    def setUpClass(cls) -> None:
        cls.server = mock_server.start()
        cls.addClassCleanup(cls.server.shutdown)
        cls.addClassCleanup(cls.server.server_close)
        cls.url = cls.server.url
        cls.json_client = TokulyClient(
            cls.url, access_token="contract-token", use_binary_format=False
        )
        cls.bin_client = TokulyClient(cls.url, access_token="contract-token")

    def recorded(self, path: str, content_type: str | None = None) -> dict:
        matches = [r for r in self.server.requests if r["path"] == path]
        if content_type is not None:
            matches = [r for r in matches if r["content_type"] == content_type]
        if not matches:
            raise AssertionError(f"no recorded request for {path} ({content_type})")
        return matches[-1]

    # -- path / headers / auth -------------------------------------------
    def test_request_path_connect_headers_and_bearer_token(self) -> None:
        auth = self.json_client.service("tokuly.identity.v1.AuthService")
        response = auth.get_auth_capabilities(identity_pb2.GetAuthCapabilitiesRequest())
        self.assertTrue(response.capabilities.passkeys_available)
        seen = self.recorded("/tokuly.identity.v1.AuthService/GetAuthCapabilities")
        self.assertEqual(seen["method"], "POST")
        self.assertEqual(seen["headers"]["content-type"], "application/json")
        self.assertEqual(seen["headers"]["connect-protocol-version"], "1")
        self.assertEqual(seen["headers"]["authorization"], "Bearer contract-token")
        self.assertEqual(seen["body"], {})

    def test_client_platform_and_extra_headers(self) -> None:
        client = TokulyClient(
            self.url,
            access_token="contract-token",
            client_platform="tokuly-python-test/0.1",
            headers={"X-Custom": "yes"},
            use_binary_format=False,
        )
        client.auth.get_auth_capabilities(identity_pb2.GetAuthCapabilitiesRequest())
        seen = self.recorded("/tokuly.identity.v1.AuthService/GetAuthCapabilities")
        self.assertEqual(seen["headers"]["x-tokuly-client"], "tokuly-python-test/0.1")
        self.assertEqual(seen["headers"]["x-custom"], "yes")

    def test_token_provider_callable(self) -> None:
        client = TokulyClient(
            self.url, access_token=lambda: "contract-token", use_binary_format=False
        )
        response = client.auth.get_auth_capabilities(identity_pb2.GetAuthCapabilitiesRequest())
        self.assertTrue(response.capabilities.passkeys_available)
        seen = self.recorded("/tokuly.identity.v1.AuthService/GetAuthCapabilities")
        self.assertEqual(seen["headers"]["authorization"], "Bearer contract-token")

    # -- protoJSON shapes --------------------------------------------------
    def test_nested_message_enum_and_scalars(self) -> None:
        request = identity_pb2.SignInRequest(
            identifier="alice",
            password="secret",
            client=identity_pb2.ClientInfo(
                platform=common_pb2.PLATFORM_ANDROID,
                device_name="Pixel 10",
                app_version="1.0.0",
                device_id="device-1",
                locale="ja-JP",
                time_zone="Asia/Tokyo",
            ),
            add_account=False,
        )
        response = self.json_client.auth.sign_in(request)
        self.assertEqual(response.access_token, "access-token")
        self.assertEqual(response.refresh_token, "refresh-token")
        self.assertFalse(response.mfa_required)
        seen = self.recorded("/tokuly.identity.v1.AuthService/SignIn")
        # Note: proto3 omits scalar fields holding default values, so
        # addAccount=false is (correctly) absent from the protoJSON body.
        self.assertEqual(
            seen["body"],
            {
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
            },
        )

    def test_mapping_request_is_accepted(self) -> None:
        response = self.json_client.auth.sign_in(
            {
                "identifier": "alice",
                "password": "secret",
                "client": {"platform": "PLATFORM_ANDROID"},
            }
        )
        self.assertEqual(response.access_token, "access-token")

    def test_well_known_types_timestamp_repeated_enum(self) -> None:
        from tokuly.spaces.v1 import spaces_pb2

        request = spaces_pb2.UpdateSpaceRequest(
            space_id="space-1",
            title="勉強会",
            tags=["study", "friends"],
            set_tags=True,
            audience=spaces_pb2.SPACE_AUDIENCE_FRIENDS,
        )
        request.scheduled_at.FromJsonString("2026-12-01T10:00:00Z")
        response = self.json_client.service("tokuly.spaces.v1.SpaceService").update_space(request)
        self.assertEqual(_json(response), {})
        seen = self.recorded("/tokuly.spaces.v1.SpaceService/UpdateSpace")
        self.assertEqual(
            seen["body"],
            {
                "spaceId": "space-1",
                "title": "勉強会",
                "tags": ["study", "friends"],
                "setTags": True,
                "audience": "SPACE_AUDIENCE_FRIENDS",
                "scheduledAt": "2026-12-01T10:00:00Z",
            },
        )

    def test_int64_keeps_protojson_string(self) -> None:
        from tokuly.social.v1 import social_pb2

        request = social_pb2.UpdateFollowPrefsRequest(
            user_id="user-1", muted=True, mute_seconds=3600,
            notify_level=social_pb2.FOLLOW_NOTIFY_LEVEL_ALL,
        )
        self.json_client.service("tokuly.social.v1.FollowService").update_follow_prefs(request)
        seen = self.recorded("/tokuly.social.v1.FollowService/UpdateFollowPrefs")
        # int64 must travel as a protoJSON string on the wire.
        self.assertEqual(seen["body"]["muteSeconds"], "3600")
        raw = json.loads(seen["raw_body"].decode("utf-8"))
        self.assertEqual(raw["muteSeconds"], "3600")

    def test_bytes_use_base64(self) -> None:
        from tokuly.stamp.v1 import stamp_pb2

        request = stamp_pb2.CutOutSubjectRequest(image=b"\x01\x02\x03")
        self.json_client.service("tokuly.stamp.v1.StampLibraryService").cut_out_subject(request)
        seen = self.recorded("/tokuly.stamp.v1.StampLibraryService/CutOutSubject")
        self.assertEqual(seen["body"], {"image": "AQID"})
        self.assertEqual(
            self.bin_client.service("tokuly.stamp.v1.StampLibraryService")
            .cut_out_subject(request)
            .DESCRIPTOR.full_name,
            "tokuly.stamp.v1.CutOutSubjectResponse",
        )

    def test_oneof_serialises_single_member(self) -> None:
        from tokuly.ask.v1 import ask_pb2

        request = ask_pb2.BlockSenderRequest(question_id="question-1")
        self.json_client.service("tokuly.ask.v1.QuestionBoxService").block_sender(request)
        seen = self.recorded("/tokuly.ask.v1.QuestionBoxService/BlockSender")
        self.assertEqual(seen["body"], {"questionId": "question-1"})

    # -- errors ------------------------------------------------------------
    def test_connect_error_preserves_all_fields(self) -> None:
        with self.assertRaises(TokulyApiError) as ctx:
            self.json_client.auth.check_handle(identity_pb2.CheckHandleRequest(handle="rate-limited"))
        error = ctx.exception
        self.assertEqual(error.http_status, 429)
        self.assertEqual(error.code, "resource_exhausted")
        self.assertEqual(error.message, "too many handle checks")
        self.assertEqual(error.reason, "RATE_LIMITED")
        self.assertEqual(error.headers.get("x-tokuly-error"), "RATE_LIMITED")
        self.assertEqual(
            error.details_raw, ({"type": "google.protobuf.StringValue", "value": "RATE_LIMITED"},)
        )
        unpacked = StringValue()
        self.assertTrue(any(d.Unpack(unpacked) for d in error.details))
        self.assertEqual(unpacked.value, "RATE_LIMITED")

    def test_non_json_gateway_error_keeps_status_and_raw_body(self) -> None:
        with self.assertRaises(TokulyApiError) as ctx:
            self.json_client.auth.verify_email(identity_pb2.VerifyEmailRequest(token="gateway-error"))
        error = ctx.exception
        self.assertEqual(error.http_status, 502)
        self.assertIsNone(error.code)
        self.assertEqual(error.raw_body, "bad gateway")
        self.assertIn("bad gateway", str(error))

    # -- binary parity ------------------------------------------------------
    def test_binary_unary_roundtrip(self) -> None:
        request = identity_pb2.SignInRequest(identifier="alice", password="secret")
        response = self.bin_client.auth.sign_in(request)
        self.assertEqual(response.access_token, "access-token")
        seen = self.recorded("/tokuly.identity.v1.AuthService/SignIn")
        self.assertEqual(seen["headers"]["content-type"], "application/proto")
        self.assertEqual(seen["body"]["identifier"], "alice")

    # -- server streaming ----------------------------------------------------
    def test_server_streaming_success_is_incremental(self) -> None:
        service = self.json_client.service("tokuly.geo.v1.LocationService")
        stream = service.watch_friend_locations(geo_pb2.WatchFriendLocationsRequest())
        import collections.abc as abc

        self.assertIsInstance(stream, abc.Iterator)
        seen = self.recorded(
            "/tokuly.geo.v1.LocationService/WatchFriendLocations",
            "application/connect+json",
        )
        self.assertEqual(seen["headers"]["content-type"], "application/connect+json")
        messages = list(stream)
        self.assertEqual(len(messages), 2)
        self.assertEqual(
            [m.location.user_id for m in messages], ["user-1", "user-2"]
        )

    def test_server_streaming_frames_arrive_before_end_frame(self) -> None:
        slow = mock_server.start(delay_between_frames=0.3)
        self.addCleanup(slow.shutdown)
        self.addCleanup(slow.server_close)
        client = TokulyClient(slow.url, use_binary_format=False)
        stream = client.service("tokuly.geo.v1.LocationService").watch_friend_locations(
            geo_pb2.WatchFriendLocationsRequest()
        )
        started = time.monotonic()
        first = next(iter(stream))
        first_at = time.monotonic() - started
        rest = list(stream)
        total_at = time.monotonic() - started
        self.assertEqual(first.location.user_id, "user-1")
        self.assertEqual(len(rest), 1)
        # The first message must surface well before the end frame does.
        self.assertLess(first_at, total_at - 0.15)

    def test_server_streaming_binary(self) -> None:
        stream = self.bin_client.service("tokuly.geo.v1.LocationService").watch_friend_locations(
            geo_pb2.WatchFriendLocationsRequest()
        )
        messages = list(stream)
        self.assertEqual([m.location.user_id for m in messages], ["user-1", "user-2"])
        seen = self.recorded(
            "/tokuly.geo.v1.LocationService/WatchFriendLocations",
            "application/connect+proto",
        )
        self.assertEqual(seen["headers"]["content-type"], "application/connect+proto")

    def test_server_streaming_end_frame_error(self) -> None:
        service = self.json_client.service("tokuly.geo.v1.LocationService")
        stream = service.watch_live_share(geo_pb2.WatchLiveShareRequest(token="expired-token"))
        with self.assertRaises(TokulyApiError) as ctx:
            list(stream)
        error = ctx.exception
        self.assertEqual(error.code, "permission_denied")
        self.assertEqual(error.message, "location sharing is disabled")

    # -- async ---------------------------------------------------------------
    def test_async_unary_and_token_provider(self) -> None:
        async def main() -> bool:
            async def provider() -> str:
                return "contract-token"

            client = AsyncTokulyClient(self.url, access_token=provider, use_binary_format=False)
            response = await client.auth.get_auth_capabilities(
                identity_pb2.GetAuthCapabilitiesRequest()
            )
            return response.capabilities.passkeys_available

        self.assertTrue(asyncio.run(main()))
        seen = self.recorded("/tokuly.identity.v1.AuthService/GetAuthCapabilities")
        self.assertEqual(seen["headers"]["authorization"], "Bearer contract-token")

    def test_async_server_streaming(self) -> None:
        async def main() -> list[str]:
            client = AsyncTokulyClient(self.url, use_binary_format=False)
            out = []
            async for message in client.service(
                "tokuly.geo.v1.LocationService"
            ).watch_friend_locations(geo_pb2.WatchFriendLocationsRequest()):
                out.append(message.location.user_id)
            return out

        self.assertEqual(asyncio.run(main()), ["user-1", "user-2"])

    def test_async_streaming_error(self) -> None:
        async def main() -> None:
            client = AsyncTokulyClient(self.url, use_binary_format=False)
            async for _ in client.service("tokuly.geo.v1.LocationService").watch_live_share(
                geo_pb2.WatchLiveShareRequest(token="expired-token")
            ):
                pass

        with self.assertRaises(TokulyApiError) as ctx:
            asyncio.run(main())
        self.assertEqual(ctx.exception.code, "permission_denied")


if __name__ == "__main__":
    unittest.main()

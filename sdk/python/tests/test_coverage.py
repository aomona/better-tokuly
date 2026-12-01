"""Coverage tests: the SDK must expose the entire Tokuly API surface.

These tests compare the generated clients against ``sdk/catalog/rpcs.json``
(the compiler-validated catalog): every service, every RPC, the exact
server-streaming set, request/response message types, and Connect paths.
Counts are derived from the catalog rather than hard-coded so the tests
track proto changes instead of freezing an old surface in place.
"""

from __future__ import annotations

import json
import subprocess
import sys
import unittest
from pathlib import Path

HERE = Path(__file__).resolve().parent
SDK_PYTHON = HERE.parent

sys.path.insert(0, str(SDK_PYTHON / "src"))

from tokuly import AsyncTokulyClient, TokulyClient  # noqa: E402
from tokuly import clients, services  # noqa: E402
from tokuly.errors import TokulyApiError  # noqa: E402

RPCS_JSON = SDK_PYTHON.parent / "catalog" / "rpcs.json"

EXPECTED_STREAMING = {
    ("tokuly.geo.v1.LocationService", "WatchFriendLocations"),
    ("tokuly.geo.v1.LocationService", "WatchLiveShare"),
    ("tokuly.media.v1.MediaService", "WatchAsset"),
    ("tokuly.social.v1.FriendService", "DiscoverNearby"),
}


class CoverageTest(unittest.TestCase):
    @classmethod
    def setUpClass(cls) -> None:
        cls.catalog = json.loads(RPCS_JSON.read_text())

    def test_counts_match_catalog(self) -> None:
        self.assertEqual(services.SERVICE_COUNT, self.catalog["serviceCount"])
        self.assertEqual(services.METHOD_COUNT, self.catalog["methodCount"])
        self.assertEqual(len(services.SERVICES), self.catalog["serviceCount"])
        total = sum(len(s["methods"]) for s in services.SERVICES.values())
        self.assertEqual(total, self.catalog["methodCount"])

    def test_descriptor_hash_matches(self) -> None:
        self.assertEqual(services.DESCRIPTOR_SHA256, self.catalog["descriptorSha256"])

    def test_streaming_set_is_exact(self) -> None:
        found = {
            (full, name)
            for full, service in services.SERVICES.items()
            for name, spec in service["methods"].items()
            if spec["server_streaming"]
        }
        self.assertEqual(found, EXPECTED_STREAMING)
        for full, name in EXPECTED_STREAMING:
            entry = next(
                m for s in self.catalog["services"] if s["name"] == full for m in s["methods"]
                if m["name"] == name
            )
            self.assertEqual(entry["kind"], "server_streaming")

    def test_every_service_has_sync_and_async_clients(self) -> None:
        for entry in self.catalog["services"]:
            full = entry["name"]
            self.assertIn(full, clients.SERVICE_CLIENTS, full)
            self.assertIn(full, clients.ASYNC_SERVICE_CLIENTS, full)
            sync_cls = clients.SERVICE_CLIENTS[full]
            async_cls = clients.ASYNC_SERVICE_CLIENTS[full]
            self.assertEqual(sync_cls.SERVICE, full)
            self.assertEqual(async_cls.SERVICE, full)
            for method in entry["methods"]:
                self.assertTrue(
                    hasattr(sync_cls, self._snake(method["camelName"])),
                    f"{full} missing {method['name']}",
                )
                self.assertTrue(
                    hasattr(async_cls, self._snake(method["camelName"])),
                    f"Async {full} missing {method['name']}",
                )

    def _snake(self, camel: str) -> str:
        import re

        return re.sub(
            r"(?<=[a-z0-9])(?=[A-Z])|(?<=[A-Z])(?=[A-Z][a-z])", "_", camel
        ).lower()

    def test_every_method_metadata_matches_catalog(self) -> None:
        for entry in self.catalog["services"]:
            full = entry["name"]
            specs = services.SERVICES[full]["methods"]
            self.assertEqual({m["name"] for m in entry["methods"]}, set(specs))
            for method in entry["methods"]:
                spec = specs[method["name"]]
                self.assertEqual(spec["path"], method["path"])
                self.assertEqual(spec["kind"], method["kind"])
                self.assertEqual(spec["request_type"], method["requestType"])
                self.assertEqual(spec["response_type"], method["responseType"])
                req_cls = clients.message_class(spec["request_module"], spec["request_class"])
                res_cls = clients.message_class(spec["response_module"], spec["response_class"])
                self.assertEqual(req_cls.DESCRIPTOR.full_name, method["requestType"])
                self.assertEqual(res_cls.DESCRIPTOR.full_name, method["responseType"])

    def test_connect_paths_have_service_method_shape(self) -> None:
        for full, service in services.SERVICES.items():
            for name, spec in service["methods"].items():
                self.assertEqual(spec["path"], f"/{full}/{name}")

    def test_generated_files_have_no_drift(self) -> None:
        proc = subprocess.run(
            [sys.executable, "tools/gen_clients.py", "--check"],
            cwd=SDK_PYTHON,
            capture_output=True,
            text=True,
        )
        self.assertEqual(proc.returncode, 0, proc.stdout + proc.stderr)

    def test_unknown_service_and_method_raise_tokuly_error(self) -> None:
        client = TokulyClient("http://127.0.0.1:1", use_binary_format=False)
        with self.assertRaises(TokulyApiError):
            client.service("tokuly.nope.v1.NopeService")
        with self.assertRaises(TokulyApiError):
            client.auth.call("NopeMethod", {})
        with self.assertRaises(TokulyApiError):
            AsyncTokulyClient("http://127.0.0.1:1").service("tokuly.nope.v1.NopeService")


if __name__ == "__main__":
    unittest.main()

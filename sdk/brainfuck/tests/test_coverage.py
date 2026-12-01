"""Coverage tests: every RPC in the descriptor catalog is reachable."""

import inspect
import json
import os
import re
import sys
import unittest

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
sys.path.insert(0, ROOT)

CATALOG_PATH = os.path.join(ROOT, "..", "catalog", "rpcs.json")

from generated import clients as gen  # noqa: E402


def load_catalog() -> dict:
    with open(CATALOG_PATH, encoding="utf-8") as handle:
        return json.load(handle)


class CoverageTest(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.catalog = load_catalog()
        with open(os.path.join(ROOT, "generated", "manifest.json"), encoding="utf-8") as handle:
            cls.manifest = json.load(handle)

    def test_counts_match_catalog(self):
        catalog = self.__class__.catalog
        manifest = self.__class__.manifest
        # The manifest must mirror the catalog it was generated from; the
        # expected size is whatever the current descriptor catalog says, so
        # this test never hard-codes a service/RPC count.
        self.assertEqual(manifest["service_count"], catalog["serviceCount"])
        self.assertEqual(manifest["method_count"], catalog["methodCount"])
        self.assertEqual(
            manifest["descriptor_sha256"], catalog["descriptorSha256"]
        )

    def test_every_service_has_client_class(self):
        catalog = self.__class__.catalog
        self.assertEqual(len(gen.SERVICES), catalog["serviceCount"])
        for service in catalog["services"]:
            self.assertIn(service["name"], gen.SERVICES, service["name"])
            cls = gen.SERVICES[service["name"]]
            self.assertEqual(cls.SERVICE, service["name"])

    def test_every_rpc_has_method(self):
        catalog = self.__class__.catalog
        missing = []
        for service in catalog["services"]:
            cls = gen.SERVICES[service["name"]]
            available = {
                name for name, _ in inspect.getmembers(cls, predicate=inspect.isfunction)
            }
            for method in service["methods"]:
                py_name = re.sub(r"(?<!^)(?=[A-Z])", "_", method["camelName"]).lower()
                if py_name not in available:
                    missing.append(f"{service['name']}/{method['name']}")
        self.assertEqual(missing, [])
        total = sum(
            len(
                [
                    name
                    for name, member in inspect.getmembers(cls, predicate=inspect.isfunction)
                    if not name.startswith("_")
                ]
            )
            for cls in gen.SERVICES.values()
        )
        expected = sum(len(service["methods"]) for service in catalog["services"])
        self.assertEqual(total, expected)
        self.assertEqual(total, catalog["methodCount"])

    def test_streaming_kinds_match(self):
        catalog = self.__class__.catalog
        streaming = sorted(
            f"{s['name']}/{m['name']}"
            for s in catalog["services"]
            for m in s["methods"]
            if m["kind"] == "server_streaming"
        )
        # The manifest must list exactly the catalog's server-streaming RPCs;
        # the count itself is whatever the current API surface says.
        self.assertEqual(sorted(self.manifest["streaming"]["server_streaming"]), streaming)
        self.assertGreaterEqual(len(streaming), 1)
        # Every server-streaming RPC must be exposed as an incremental
        # iterator (``stream``), not a unary ``call``.
        for entry in streaming:
            service_name, _, rpc = entry.partition("/")
            cls = gen.SERVICES[service_name]
            for service in catalog["services"]:
                if service["name"] != service_name:
                    continue
                for method in service["methods"]:
                    if method["name"] != rpc:
                        continue
                    py_name = re.sub(r"(?<!^)(?=[A-Z])", "_", method["camelName"]).lower()
                    source = inspect.getsource(getattr(cls, py_name))
                    self.assertIn(".stream(", source)
        geo_source = inspect.getsource(gen.SERVICES["tokuly.geo.v1.LocationService"])
        self.assertIn("Iterator[dict]", geo_source)
        geo = gen.SERVICES["tokuly.geo.v1.LocationService"]
        source = inspect.getsource(geo.watch_friend_locations)
        self.assertIn(".stream(", source)
        self.assertIn("Iterator[dict]", inspect.getsource(geo))

    def test_request_paths_match_catalog(self):
        catalog = self.__class__.catalog
        for service in catalog["services"]:
            for method in service["methods"]:
                self.assertEqual(
                    method["path"], f"/{service['name']}/{method['name']}"
                )


if __name__ == "__main__":
    unittest.main()

"""Generated-code coverage + VBA structural checks for the VBA SDK.

- Every service/RPC in sdk/catalog/rpcs.json has a generated VBA entry
  (service constant + catalog row + wrapper function), with the 4
  server-streaming RPCs mapped to Collection-returning functions.
- Generated manifest matches the descriptor hash and counts.
- VBA sources are syntactically sane: module attributes, Option Explicit,
  balanced Function/Sub/Property ... End, no duplicate global names, and the
  wire constants mirror vba_harness.py (parity with the VBA transport).
- Regeneration is reproducible: re-running tools/generate.py is a no-op diff.

Run: ``python3 tests/run_tests.py``.
"""

import json
import os
import re
import subprocess
import unittest

HERE = os.path.dirname(os.path.abspath(__file__))
VBA_DIR = os.path.dirname(HERE)
SRC_DIR = os.path.join(VBA_DIR, "src")
GEN_DIR = os.path.join(VBA_DIR, "generated")
RPCS_PATH = os.path.normpath(os.path.join(VBA_DIR, "..", "catalog", "rpcs.json"))

STREAMING_KIND = "server_streaming"


def load_rpcs():
    with open(RPCS_PATH, encoding="utf-8") as fh:
        return json.load(fh)


def read_vba(name, generated=False):
    base = GEN_DIR if generated else SRC_DIR
    with open(os.path.join(base, name), encoding="utf-8") as fh:
        return fh.read()


def vba_functions(text):
    return re.findall(r"(?im)^\s*Public\s+Function\s+([A-Za-z0-9_]+)\s*\(", text)


def vba_subs(text):
    return re.findall(r"(?im)^\s*Public\s+Sub\s+([A-Za-z0-9_]+)\s*\(", text)


class GeneratedCoverageTest(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.catalog = load_rpcs()
        with open(os.path.join(GEN_DIR, "manifest.json"), encoding="utf-8") as fh:
            cls.manifest = json.load(fh)
        cls.rpcs = [(s["name"], m["name"], m["kind"])
                    for s in cls.catalog["services"] for m in s["methods"]]
        cls.gen_sources = {}
        for name in cls.manifest["catalogFiles"] + cls.manifest["methodFiles"]:
            cls.gen_sources[name] = read_vba(name, generated=True)

    def test_manifest_matches_source_of_truth(self):
        self.assertEqual(self.manifest["descriptorSha256"],
                         self.catalog["descriptorSha256"])
        self.assertEqual(self.manifest["serviceCount"], self.catalog["serviceCount"])
        self.assertEqual(self.manifest["methodCount"], self.catalog["methodCount"])
        self.assertEqual(self.manifest["methodCount"], len(self.rpcs))
        self.assertEqual(self.manifest["serverStreamingCount"],
                         sum(1 for _, _, k in self.rpcs if k != "unary"))

    def test_every_service_has_constant(self):
        blob = "\n".join(self.gen_sources[n] for n in self.manifest["catalogFiles"])
        for service in self.catalog["services"]:
            self.assertIn('"%s"' % service["name"], blob,
                          "missing catalog entry for %s" % service["name"])
        consts = re.findall(r"Public Const (TokulySvc_\w+) As String", blob)
        self.assertEqual(len(consts), self.catalog["serviceCount"])
        self.assertEqual(len(set(consts)), len(consts), "duplicate service constants")

    def test_every_rpc_has_catalog_row(self):
        blob = "\n".join(self.gen_sources[n] for n in self.manifest["catalogFiles"]
                         if n != "TokulyCatalog.bas")
        rows = re.findall(r'Table\.Add "([^"]+)", "([^"]+)"', blob)
        self.assertEqual(len(rows), len(self.rpcs))
        expected = {("%s/%s" % (s, m), k) for s, m, k in self.rpcs}
        self.assertEqual(set(rows), expected)

    def test_every_rpc_has_wrapper_function(self):
        blob = "\n".join(self.gen_sources[n] for n in self.manifest["methodFiles"])
        funcs = []
        for name in self.manifest["methodFiles"]:
            funcs.extend(vba_functions(self.gen_sources[name]))
        self.assertEqual(len(funcs), len(self.rpcs))
        self.assertEqual(len(set(funcs)), len(funcs), "duplicate wrapper names")
        for name in funcs:
            self.assertRegex(name, r"^[A-Za-z][A-Za-z0-9_]*$")
            self.assertLessEqual(len(name), 255)

    def test_streaming_wrappers_return_collections(self):
        streaming = [n for n in self.manifest["serverStreamingRpcs"]]
        self.assertEqual(len(streaming), 4)
        blob = "\n".join(self.gen_sources[n] for n in self.manifest["methodFiles"])
        for rpc in streaming:
            service, method = rpc.split("/")
            self.assertIn('StreamCall("%s", "%s"' % (service, method), blob)
        self.assertEqual(blob.count("As Collection"), len(streaming))
        self.assertEqual(blob.count(".SendUnary("),
                         len(self.rpcs) - len(streaming))

    def test_expected_streaming_rpcs(self):
        self.assertEqual(sorted(self.manifest["serverStreamingRpcs"]), sorted([
            "tokuly.geo.v1.LocationService/WatchFriendLocations",
            "tokuly.geo.v1.LocationService/WatchLiveShare",
            "tokuly.media.v1.MediaService/WatchAsset",
            "tokuly.social.v1.FriendService/DiscoverNearby",
        ]))

    def test_regeneration_is_reproducible(self):
        before = dict(self.gen_sources)
        with open(os.path.join(GEN_DIR, "manifest.json"), encoding="utf-8") as fh:
            manifest_before = fh.read()
        proc = subprocess.run(["python3", os.path.join(VBA_DIR, "tools", "generate.py")],
                              capture_output=True, text=True, cwd=VBA_DIR)
        self.assertEqual(proc.returncode, 0, proc.stderr)
        for name, text in before.items():
            self.assertEqual(read_vba(name, generated=True), text,
                             "regeneration changed %s" % name)
        with open(os.path.join(GEN_DIR, "manifest.json"), encoding="utf-8") as fh:
            self.assertEqual(fh.read(), manifest_before)


class VbaStructureTest(unittest.TestCase):
    HAND_WRITTEN = ["TokulyJson.bas", "TokulyStream.bas", "TokulyServices.bas",
                    "TokulyConfig.cls", "TokulyError.cls", "TokulyClient.cls"]

    def test_files_present(self):
        for name in self.HAND_WRITTEN:
            self.assertTrue(os.path.isfile(os.path.join(SRC_DIR, name)), name)

    def test_module_headers_and_option_explicit(self):
        for name in self.HAND_WRITTEN:
            text = read_vba(name)
            base = name.rsplit(".", 1)[0]
            self.assertIn('Attribute VB_Name = "%s"' % base, text, name)
            self.assertRegex(text, r"(?m)^Option Explicit", name)

    def test_balanced_blocks(self):
        pairs = [("Function", r"(?im)^\s*(?:Public|Private)\s+Function\b",
                  r"(?im)^\s*End Function"),
                 ("Sub", r"(?im)^\s*(?:Public|Private)\s+Sub\b", r"(?im)^\s*End Sub"),
                 ("Property", r"(?im)^\s*Public\s+Property\b", r"(?im)^\s*End Property")]
        for name in self.HAND_WRITTEN + ["TokulyCatalog.bas"]:
            text = read_vba(name) if not name.startswith("TokulyCatalog") \
                else read_vba(name, generated=True)
            for label, opener, closer in pairs:
                self.assertEqual(len(re.findall(opener, text)), len(re.findall(closer, text)),
                                 "%s: unbalanced %s" % (name, label))

    def test_no_duplicate_global_names(self):
        # Only standard-module (.bas) members live in the global namespace;
        # class (.cls) members such as Init are scoped to their class.
        names = []
        for name in ["TokulyJson.bas", "TokulyStream.bas", "TokulyServices.bas"]:
            text = read_vba(name)
            names.extend(vba_functions(text))
            names.extend(vba_subs(text))
            names.extend(re.findall(r"(?im)^\s*Public\s+Const\s+(\w+)", text))
        for fname in os.listdir(GEN_DIR):
            if fname.endswith(".bas"):
                text = read_vba(fname, generated=True)
                names.extend(vba_functions(text))
                names.extend(vba_subs(text))
                names.extend(re.findall(r"(?im)^\s*Public\s+Const\s+(\w+)", text))
        cls_names = ["TokulyConfig", "TokulyClient", "TokulyError"]
        for cname in cls_names:
            self.assertNotIn(cname.lower(), [n.lower() for n in names])
        lowered = [n.lower() for n in names]  # VBA is case-insensitive
        self.assertEqual(len(lowered), len(set(lowered)), "duplicate VBA globals")

    def test_wire_constants_parity_with_harness(self):
        client = read_vba("TokulyClient.cls")
        stream = read_vba("TokulyStream.bas")
        services = read_vba("TokulyServices.bas")
        self.assertIn('"Connect-Protocol-Version", TOKULY_PROTOCOL_VERSION', client)
        self.assertIn('TOKULY_PROTOCOL_VERSION As String = "1"', client)
        self.assertIn('SetRequestHeader "Content-Type", ContentType', client)
        self.assertIn('ApplyHeaders Http, "application/json"', client)
        self.assertIn('SetRequestHeader "Accept", "application/json"', client)
        self.assertIn('"application/connect+json"', client)
        self.assertIn('"Authorization", "Bearer "', client)
        self.assertIn('"x-tokuly-client"', client)
        self.assertIn('"x-tokuly-error"', client)
        self.assertIn("TOKULY_FLAG_END As Long = 2", stream)
        self.assertIn("16777216", stream)  # big-endian 4-byte length
        self.assertIn("TokulyRegisterCatalog", services)
        self.assertIn("server_streaming", services)
        import vba_harness as harness
        self.assertEqual(harness.PROTOCOL_VERSION, "1")
        self.assertEqual(harness.STREAM_CONTENT_TYPE, "application/connect+json")
        self.assertEqual(harness.FLAG_END, 2)

    def test_no_proto_regex_parsing(self):
        for name in self.HAND_WRITTEN:
            text = read_vba(name).lower()
            self.assertNotIn(".proto", text, name)


if __name__ == "__main__":
    unittest.main()

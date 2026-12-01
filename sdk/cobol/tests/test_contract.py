#!/usr/bin/env python3
"""Contract + coverage tests for the Tokuly COBOL SDK (Tier 3).

Runs against the stdlib mock server in mock_server.py -- no real
Tokuly credentials, no network, no COBOL compiler required (the
compile check is skipped gracefully when `cobc` is absent).

Run:  python3 -m unittest discover -s tests -v   (from sdk/cobol)
  or: make test
"""

import json
import os
import re
import shutil
import subprocess
import sys
import tempfile
import unittest
import urllib.request

HERE = os.path.dirname(os.path.abspath(__file__))
SDK_COBOL = os.path.dirname(HERE)
BIN = os.path.join(SDK_COBOL, "bin", "tokuly-cobol")
CATALOG_JSON = os.path.join(SDK_COBOL, "generated", "tokuly-catalog.json")
COPYBOOK = os.path.join(SDK_COBOL, "generated", "TOKULY-SERVICES.cpy")
RPCS_JSON = os.path.join(SDK_COBOL, "..", "catalog", "rpcs.json")
IR_JSON = os.path.join(SDK_COBOL, "..", "ir", "api.json")
CASES_JSON = os.path.join(SDK_COBOL, "..", "contract", "cases.json")

sys.path.insert(0, HERE)
import mock_server  # noqa: E402


def run_cli(*argv):
    proc = subprocess.run([sys.executable, BIN] + list(argv),
                          stdout=subprocess.PIPE, stderr=subprocess.PIPE,
                          text=True)
    return proc.returncode, proc.stdout, proc.stderr


def read_json(path):
    with open(path, "r", encoding="utf-8") as fh:
        return json.load(fh)


def get_json(url):
    with urllib.request.urlopen(url) as resp:
        return json.load(resp)


class ContractTest(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.server, cls.base_url = mock_server.start()
        cls.tmp = tempfile.mkdtemp(prefix="tokuly-cobol-test-")

    @classmethod
    def tearDownClass(cls):
        cls.server.shutdown()
        cls.server.server_close()
        shutil.rmtree(cls.tmp, ignore_errors=True)

    def setUp(self):
        urllib.request.urlopen(self.base_url + "/__contract/reset",
                               data=b"{}")

    # -- helpers ------------------------------------------------------
    def unary(self, case, token="contract-token", extra=()):
        req = os.path.join(self.tmp, case["request"]["path"].replace(
            "/", "_") + ".req")
        with open(req, "w", encoding="utf-8") as fh:
            json.dump(case["request"].get("body", {}), fh)
        out = req + ".out"
        err = req + ".err"
        res = req + ".res"
        code, _, _ = run_cli(
            "unary", "--base-url", self.base_url,
            "--service", case["request"]["service"],
            "--method", case["request"]["method"],
            "--request-file", req, "--token", token,
            "--output", out, "--error-file", err,
            "--result-file", res, *extra)
        recorded = get_json(
            self.base_url + "/__contract/requests")["requests"]
        return code, out, err, res, recorded

    def result_summary(self, path):
        summary = {}
        with open(path, "r", encoding="utf-8") as fh:
            for line in fh:
                line = line.rstrip("\n")
                if "=" in line:  # split on FIRST "=" only (COBOL UNSTRING)
                    key, value = line.split("=", 1)
                    summary[key.strip()] = value.strip()
        return summary

    def case(self, case_id):
        with open(CASES_JSON, "r", encoding="utf-8") as fh:
            for item in json.load(fh)["cases"]:
                if item["id"] == case_id:
                    return item
        raise AssertionError("missing case " + case_id)

    # -- contract vectors ---------------------------------------------
    def test_auth_capabilities_success(self):
        case = self.case("auth-capabilities-success")
        code, out, _, res, recorded = self.unary(case)
        self.assertEqual(code, 0, recorded)
        self.assertEqual(len(recorded), 1)
        sent = recorded[0]
        self.assertEqual(sent["path"], case["request"]["path"])
        self.assertEqual(sent["headers"].get("content-type"),
                         "application/json")
        self.assertEqual(sent["headers"].get("connect-protocol-version"),
                         "1")
        self.assertEqual(sent["headers"].get("authorization"),
                         "Bearer contract-token")
        self.assertEqual(sent["body"], {})
        body = read_json(out)
        self.assertEqual(body, case["response"]["body"])
        self.assertTrue(body["capabilities"]["passkeysAvailable"])
        summary = self.result_summary(res)
        self.assertEqual(summary, {"KIND": "unary", "EXIT": "0",
                                   "STATUS": "200", "CODE": "",
                                   "REASON": ""})

    def test_sign_in_nested_scalars(self):
        case = self.case("sign-in-nested-scalars")
        code, out, _, _, recorded = self.unary(case)
        self.assertEqual(code, 0)
        sent_body = recorded[0]["body"]
        # protoJSON lowerCamelCase names travel untouched.
        self.assertEqual(sent_body["client"]["deviceName"], "Pixel 10")
        self.assertEqual(sent_body["client"]["platform"],
                         "PLATFORM_ANDROID")
        self.assertFalse(sent_body["addAccount"])
        body = read_json(out)
        self.assertEqual(body["accessToken"], "access-token")
        self.assertEqual(body["sessionId"], "session-1")

    def test_update_space_well_known_types(self):
        case = self.case("update-space-well-known-types")
        code, out, _, _, recorded = self.unary(case)
        self.assertEqual(code, 0)
        sent_body = recorded[0]["body"]
        self.assertEqual(sent_body["scheduledAt"],
                         "2026-12-01T10:00:00Z")  # Timestamp passthrough
        self.assertEqual(sent_body["tags"], ["study", "friends"])
        self.assertEqual(sent_body["audience"], "SPACE_AUDIENCE_FRIENDS")

    def test_follow_prefs_int64(self):
        case = self.case("follow-prefs-int64")
        code, _, _, _, recorded = self.unary(case)
        self.assertEqual(code, 0)
        # int64 stays a protoJSON string: no float rounding on the wire.
        self.assertEqual(recorded[0]["body"]["muteSeconds"], "3600")

    def test_cut_out_subject_bytes(self):
        case = self.case("cut-out-subject-bytes")
        code, _, _, _, recorded = self.unary(case)
        self.assertEqual(code, 0)
        self.assertEqual(recorded[0]["body"]["image"], "AQID")  # base64

    def test_block_sender_oneof(self):
        case = self.case("block-sender-oneof")
        code, _, _, _, recorded = self.unary(case)
        self.assertEqual(code, 0)
        self.assertEqual(recorded[0]["body"], {"questionId": "question-1"})

    def test_connect_error_preserved(self):
        case = self.case("connect-error")
        code, _, err, res, _ = self.unary(case)
        self.assertEqual(code, 2)
        doc = read_json(err)
        self.assertEqual(doc["status"], 429)
        self.assertEqual(doc["code"], "resource_exhausted")
        self.assertEqual(doc["message"], "too many handle checks")
        self.assertEqual(doc["details"],
                         [{"type": "google.protobuf.StringValue",
                           "value": "RATE_LIMITED"}])
        self.assertEqual(doc["reason"], "RATE_LIMITED")  # x-tokuly-error
        summary = self.result_summary(res)
        self.assertEqual(summary["STATUS"], "429")
        self.assertEqual(summary["CODE"], "resource_exhausted")
        self.assertEqual(summary["REASON"], "RATE_LIMITED")

    def test_non_json_gateway_error(self):
        case = self.case("non-json-error")
        code, _, err, res, _ = self.unary(case)
        self.assertEqual(code, 2)
        doc = read_json(err)
        self.assertEqual(doc["status"], 502)
        self.assertEqual(doc["rawBody"], "bad gateway")
        self.assertEqual(self.result_summary(res)["STATUS"], "502")

    def test_watch_friend_locations_stream(self):
        case = self.case("watch-friend-locations-stream")
        req = os.path.join(self.tmp, "stream.req")
        with open(req, "w", encoding="utf-8") as fh:
            json.dump({}, fh)
        outdir = os.path.join(self.tmp, "frames")
        err = os.path.join(self.tmp, "stream.err")
        res = os.path.join(self.tmp, "stream.res")
        code, stdout, _ = run_cli(
            "stream", "--base-url", self.base_url,
            "--service", case["request"]["service"],
            "--method", case["request"]["method"],
            "--request-file", req, "--token", "contract-token",
            "--output-dir", outdir, "--error-file", err,
            "--result-file", res)
        self.assertEqual(code, 0, err if os.path.exists(err) else stdout)
        frames = [read_json(os.path.join(outdir, name))
                  for name in ["frame-000001.json", "frame-000002.json"]]
        self.assertEqual(frames[0]["location"]["userId"], "user-1")
        self.assertEqual(frames[1]["location"]["userId"], "user-2")
        end = read_json(os.path.join(outdir, "end.json"))
        self.assertEqual(end["status"], "ok")
        self.assertEqual(end["messageCount"], 2)
        recorded = get_json(
            self.base_url + "/__contract/requests")["requests"]
        self.assertEqual(recorded[0]["headers"].get("content-type"),
                         "application/connect+json")
        self.assertEqual(recorded[0]["headers"].get(
            "connect-protocol-version"), "1")
        summary = self.result_summary(res)
        self.assertEqual(summary["FRAMES"], "2")
        self.assertEqual(summary["KIND"], "stream")

    def test_watch_live_share_stream_error(self):
        case = self.case("watch-friend-locations-stream-error")
        req = os.path.join(self.tmp, "stream-err.req")
        with open(req, "w", encoding="utf-8") as fh:
            json.dump(case["request"]["body"], fh)
        outdir = os.path.join(self.tmp, "frames-err")
        err = os.path.join(self.tmp, "stream-err.err")
        res = os.path.join(self.tmp, "stream-err.res")
        code, _, _ = run_cli(
            "stream", "--base-url", self.base_url,
            "--service", case["request"]["service"],
            "--method", case["request"]["method"],
            "--request-file", req, "--token", "contract-token",
            "--output-dir", outdir, "--error-file", err,
            "--result-file", res)
        self.assertEqual(code, 2)
        doc = read_json(err)
        self.assertEqual(doc["code"], "permission_denied")
        self.assertEqual(doc["message"], "location sharing is disabled")

    # -- full-coverage checks ------------------------------------------
    def test_catalog_matches_ir(self):
        with open(RPCS_JSON, "r", encoding="utf-8") as fh:
            catalog = json.load(fh)
        with open(IR_JSON, "r", encoding="utf-8") as fh:
            ir = json.load(fh)
        with open(CATALOG_JSON, "r", encoding="utf-8") as fh:
            embedded = json.load(fh)
        self.assertEqual(catalog["descriptorSha256"],
                         ir["descriptorSha256"])
        self.assertEqual(embedded["descriptorSha256"],
                         catalog["descriptorSha256"])
        # Derive expected counts from sdk/catalog/rpcs.json (like #1414
        # for the TypeScript SDK) so the next proto change does not
        # break every SDK.
        services = catalog["services"]
        expected_services = len(services)
        expected_rpcs = sum(len(s["methods"]) for s in services)
        kinds = [m["kind"] for s in services for m in s["methods"]]
        expected_unary = kinds.count("unary")
        expected_streaming = expected_rpcs - expected_unary
        self.assertEqual(catalog["serviceCount"], expected_services)
        self.assertEqual(catalog["methodCount"], expected_rpcs)
        self.assertEqual(embedded["serviceCount"], expected_services)
        self.assertEqual(embedded["methodCount"], expected_rpcs)
        embedded_kinds = [m["kind"] for s in embedded["services"]
                          for m in s["methods"]]
        self.assertEqual(embedded_kinds.count("unary"), expected_unary)
        self.assertEqual(len(embedded_kinds) - embedded_kinds.count("unary"),
                         expected_streaming)

    def test_generated_copybook_covers_every_rpc(self):
        with open(RPCS_JSON, "r", encoding="utf-8") as fh:
            catalog = json.load(fh)
        with open(COPYBOOK, "r", encoding="utf-8") as fh:
            text = fh.read()
        # Rows are blank-padded to fixed widths:
        #   SERVICE<spaces>|METHOD<spaces>|PATH<spaces>|KIND
        missing = []
        for svc in catalog["services"]:
            if svc["name"] not in text:
                missing.append(svc["name"])
            for method in svc["methods"]:
                row = re.compile(re.escape(svc["name"]) + r" *\|"
                                   + re.escape(method["name"]) + r" *\|"
                                   + re.escape(method["path"]))
                if not row.search(text):
                    missing.append("%s|%s" % (svc["name"],
                                              method["name"]))
        self.assertEqual(missing, [])
        code, stdout, _ = run_cli("catalog")
        self.assertEqual(code, 0)
        listed = json.loads(stdout)
        # Expected counts come from sdk/catalog/rpcs.json, never
        # hard-coded, so proto additions do not break the SDK tests.
        expected_services = len(catalog["services"])
        expected_rpcs = sum(len(s["methods"]) for s in catalog["services"])
        self.assertEqual(len(listed["services"]), expected_services)
        self.assertEqual(sum(len(s["methods"])
                             for s in listed["services"]), expected_rpcs)
        for name in ("tokuly.identity.v1.AuthService",
                     "tokuly.geo.v1.LocationService",
                     "tokuly.social.v1.FollowService"):
            code, stdout, _ = run_cli("catalog", "--service", name)
            self.assertEqual(code, 0)
            self.assertIn(name, stdout)

    def test_unknown_service_rejected(self):
        code, _, stderr = run_cli(
            "unary", "--base-url", self.base_url,
            "--service", "tokuly.nope.v1.NopeService",
            "--method", "Nope", "--request", "{}")
        self.assertEqual(code, 1)
        self.assertIn("unknown service/method", stderr)

    def test_streaming_kind_enforced(self):
        code, _, stderr = run_cli(
            "unary", "--base-url", self.base_url,
            "--service", "tokuly.geo.v1.LocationService",
            "--method", "WatchFriendLocations", "--request", "{}")
        self.assertEqual(code, 1)
        self.assertIn("use `stream`", stderr)

    def test_generator_is_reproducible(self):
        code = subprocess.run(
            [sys.executable,
             os.path.join(SDK_COBOL, "tools", "generate_cobol.py"),
             "--check"],
            stdout=subprocess.PIPE, stderr=subprocess.STDOUT,
            text=True).returncode
        self.assertEqual(code, 0)

    def test_cobol_sources_compile(self):
        cobc = shutil.which("cobc")
        if cobc is None:
            self.skipTest("cobc not installed; COBOL syntax not compiled "
                          "here (sources still ship and are reviewed)")
        include = [s for inc in (os.path.join(SDK_COBOL, "copybooks"),
                                 os.path.join(SDK_COBOL, "generated"))
                   for s in ("-I", inc)]
        sources = [os.path.join(SDK_COBOL, "src", name)
                   for name in ("TOKULY-LOOKUP.cbl", "TOKULY-CLIENT.cbl",
                                "TOKULY-STREAM.cbl")]
        sources += [os.path.join(SDK_COBOL, "examples", name)
                    for name in ("HELLO.cbl", "WATCH.cbl")]
        for path in sources:
            proc = subprocess.run(
                [cobc, "-fsyntax-only", "-free"] + include + [path],
                stdout=subprocess.PIPE, stderr=subprocess.PIPE, text=True)
            self.assertEqual(proc.returncode, 0,
                             "cobc failed for %s:\n%s" % (path,
                                                           proc.stderr))


if __name__ == "__main__":
    unittest.main(verbosity=2)

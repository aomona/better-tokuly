#!/usr/bin/env python3
"""Orchestrator for the Pascal SDK test suite.

1. Regenerates derived files (tools/gen_pascal.py) from the current
   sdk/catalog/rpcs.json and sdk/ir/api.json, and verifies full API
   coverage (every service/RPC/message/enum the catalog and IR describe)
   against the regenerated units.
2. Compiles the FPC contract test program (skipped with a warning if fpc
   is unavailable; coverage checks still run).
3. Runs the mock-transport suite (no network) and the live suite against
   tests/mock_server.py (real HTTP through TFPHTTPClient).
4. Verifies recorded requests server-side (paths, Connect headers, bearer).

Usage: python3 tests/run_contract_tests.py   (from sdk/pascal/)
Exit code 0 when everything passes.
"""
import json
import os
import re
import shutil
import subprocess
import sys
import time
import urllib.request

HERE = os.path.dirname(os.path.abspath(__file__))
PASCAL_DIR = os.path.dirname(HERE)
REPO_ROOT = os.path.dirname(os.path.dirname(PASCAL_DIR))

CATALOG_PATH = os.path.join(REPO_ROOT, "sdk", "catalog", "rpcs.json")
IR_PATH = os.path.join(REPO_ROOT, "sdk", "ir", "api.json")
CASES_PATH = os.path.join(REPO_ROOT, "sdk", "contract", "cases.json")

FAILURES = []


def check(cond, name):
    print(("PASS " if cond else "FAIL ") + name)
    if not cond:
        FAILURES.append(name)


def run(cmd, **kw):
    return subprocess.run(cmd, **kw)


def main() -> int:
    print("== step 1: regenerate + coverage ==")
    r = run([sys.executable, os.path.join(PASCAL_DIR, "tools", "gen_pascal.py")],
            capture_output=True, text=True)
    print(r.stdout.strip())
    if r.returncode != 0:
        print(r.stderr)
        return 1

    with open(CATALOG_PATH, encoding="utf-8") as fh:
        catalog = json.load(fh)
    with open(IR_PATH, encoding="utf-8") as fh:
        api = json.load(fh)
    with open(CASES_PATH, encoding="utf-8") as fh:
        cases_doc = json.load(fh)

    catalog_src = open(os.path.join(PASCAL_DIR, "generated",
                                    "tokulycatalog.pas"), encoding="utf-8").read()
    services_src = open(os.path.join(PASCAL_DIR, "generated",
                                     "tokulyservices.pas"), encoding="utf-8").read()
    with open(os.path.join(PASCAL_DIR, "generated", "descriptors.json"),
              encoding="utf-8") as fh:
        descriptors = json.load(fh)

    want_services = catalog["serviceCount"]
    want_methods = catalog["methodCount"]
    want_messages = api["summary"]["messageCount"]
    want_enums = api["summary"]["enumCount"]

    check("TokulyServiceCount = %d;" % want_services in catalog_src,
          "service count constant = %d" % want_services)
    check("TokulyRpcCount = %d;" % want_methods in catalog_src,
          "rpc count constant = %d" % want_methods)
    stream_count = sum(1 for s in catalog["services"]
                       for m in s["methods"] if m["kind"] == "server_streaming")
    check("TokulyServerStreamingCount = %d;" % stream_count in catalog_src,
          "streaming count constant = %d" % stream_count)
    check(catalog_src.count("(ServiceName:") == want_methods,
          "method table rows = %d" % want_methods)

    missing_paths = [m["path"] for s in catalog["services"]
                     for m in s["methods"] if m["path"] not in catalog_src]
    check(not missing_paths, "every RPC path present in catalog unit")
    if missing_paths:
        print("  missing:", missing_paths[:5])

    class_count = services_src.count(" = class(TObject)")
    check(class_count == want_services,
          "service client classes = %d" % want_services)
    unary_impl = services_src.count("FClient.CallUnary(")
    stream_impl = services_src.count("FClient.CallServerStreaming(")
    check(unary_impl + stream_impl == want_methods,
          "wrapper implementations = %d (unary=%d streaming=%d)"
          % (want_methods, unary_impl, stream_impl))
    check(stream_impl == stream_count,
          "streaming wrappers = %d" % stream_count)

    check(descriptors["descriptorSha256"] == catalog["descriptorSha256"],
          "descriptor sha matches catalog/IR")
    check(descriptors["messageCount"] == want_messages,
          "descriptor message count = %d" % want_messages)
    check(descriptors["enumCount"] == want_enums,
          "descriptor enum count = %d" % want_enums)
    types_needed = {m["requestType"] for s in catalog["services"]
                    for m in s["methods"]}
    types_needed |= {m["responseType"] for s in catalog["services"]
                     for m in s["methods"]}
    missing_types = [t for t in types_needed if t not in descriptors["messages"]]
    check(not missing_types, "every RPC request/response type in descriptors")
    if missing_types:
        print("  missing:", missing_types[:5])

    print("== step 2: compile FPC contract tests ==")
    build_dir = os.path.join(PASCAL_DIR, "tests", ".build")
    os.makedirs(build_dir, exist_ok=True)
    binary = os.path.join(build_dir, "tokuly_contract_tests")
    fpc = shutil.which("fpc")
    if fpc is None:
        print("WARN fpc not found; skipping compile+execute, coverage only")
    else:
        r = run([fpc, "-Mobjfpc", "-Sh",
                 "-Fu" + os.path.join(PASCAL_DIR, "src"),
                 "-Fu" + os.path.join(PASCAL_DIR, "generated"),
                 "-FU" + build_dir, "-FE" + build_dir,
                 os.path.join(PASCAL_DIR, "tests", "tokuly_contract_tests.pas")],
                capture_output=True, text=True, cwd=PASCAL_DIR)
        compiled = r.returncode == 0
        print(r.stdout[-1500:] if r.stdout else "")
        check(compiled, "fpc compiles contract tests without errors")
        if not compiled:
            print(r.stderr[-3000:])
            return 1

        print("== step 3: mock-transport suite (no network) ==")
        env = dict(os.environ)
        env["TOKULY_CASES_JSON"] = CASES_PATH
        env["TOKULY_DESCRIPTORS_JSON"] = os.path.join(
            PASCAL_DIR, "generated", "descriptors.json")
        r = run([binary], capture_output=True, text=True, cwd=PASCAL_DIR, env=env)
        print(r.stdout)
        m = re.search(r"RESULT pass=(\d+) fail=(\d+)", r.stdout)
        check(r.returncode == 0 and m and int(m.group(2)) == 0,
              "mock suite: all checks pass (exit=%d)" % r.returncode)

        print("== step 4: live suite against local mock server ==")
        server = subprocess.Popen(
            [sys.executable, os.path.join(PASCAL_DIR, "tests", "mock_server.py")],
            stdout=subprocess.PIPE, stderr=subprocess.STDOUT, text=True,
            cwd=PASCAL_DIR)
        mock_url = None
        assert server.stdout is not None
        for _ in range(100):
            line = server.stdout.readline()
            if not line:
                break
            if line.startswith("TOKULY_MOCK_URL="):
                mock_url = line.strip().split("=", 1)[1]
                break
        try:
            check(mock_url is not None, "mock server started")
            if mock_url is None:
                return 1
            with urllib.request.urlopen(mock_url + "/__contract/reset") as resp:
                resp.read()
            env["TOKULY_MOCK_URL"] = mock_url
            r = run([binary], capture_output=True, text=True,
                    cwd=PASCAL_DIR, env=env)
            print(r.stdout[-4000:])
            m = re.search(r"RESULT pass=(\d+) fail=(\d+)", r.stdout)
            check(r.returncode == 0 and m and int(m.group(2)) == 0,
                  "live suite: all checks pass (exit=%d)" % r.returncode)

            print("== step 5: recorded-request verification ==")
            with urllib.request.urlopen(mock_url + "/__contract/requests") as resp:
                recorded = json.loads(resp.read().decode())["requests"]
            by_path = {}
            for rec in recorded:
                by_path.setdefault(rec["path"], []).append(rec)
            for case in cases_doc["cases"]:
                path = case["request"]["path"]
                check(path in by_path, "server saw " + path)
            auth_paths = [c["request"]["path"]
                          for c in cases_doc["cases"]
                          if (c.get("expect", {}).get("requiredRequestHeaders",
                                                      {}).get("authorization"))]
            for path in auth_paths:
                got = by_path.get(path, [{}])[0].get("headers", {}).get(
                    "authorization", "")
                check(got == "Bearer contract-token",
                      path + " carried bearer token")
            for case in cases_doc["cases"]:
                if case["id"].startswith("watch-"):
                    recs = by_path.get(case["request"]["path"], [])
                    if recs:
                        check(recs[0]["headers"].get("content-type") ==
                              "application/connect+json",
                              case["id"] + " used streaming content type")
            unary_paths = [c["request"]["path"] for c in cases_doc["cases"]
                           if not c["id"].startswith("watch-")]
            for path in unary_paths:
                recs = by_path.get(path, [])
                if recs:
                    check(recs[0]["headers"].get("content-type") ==
                          "application/json", path + " used JSON content type")
                    check(recs[0]["headers"].get("connect-protocol-version") == "1",
                          path + " sent Connect protocol version")
        finally:
            server.terminate()
            server.wait(timeout=10)

    print("== summary ==")
    if FAILURES:
        print("FAILURES (%d):" % len(FAILURES))
        for name in FAILURES:
            print("  - " + name)
        return 1
    print("all Pascal SDK checks passed")
    return 0


if __name__ == "__main__":
    sys.exit(main())

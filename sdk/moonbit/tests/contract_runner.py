#!/usr/bin/env python3
"""End-to-end contract verification for the Tokuly MoonBit SDK.

Builds the MoonBit CLI, drives it against the stdlib mock server
(tests/mock_server.py) for every vector in sdk/contract/cases.json, and
asserts Connect wire behavior: paths, headers, bearer tokens, protoJSON
bodies, success decoding, error preservation (code/message/details/reason),
raw gateway bodies, and server-streaming data/end/error frames.

Also checks catalog coverage against sdk/catalog/rpcs.json (counts derived
dynamically, never hard-coded), descriptor hash agreement, client-side
validation, and generator reproducibility.

Only the Python standard library is used. Exits 0 when everything passes.

Generated `gen_*.mbt` files are build-time output and are not committed:
this runner regenerates them first via `tools/gen_moonbit.py` so a fresh
checkout (generator + hand-written sources only) still verifies end to end.
"""

import hashlib
import json
import os
import shutil
import subprocess
import sys
import urllib.request

REPO = os.path.dirname(
    os.path.dirname(
        os.path.dirname(
            os.path.dirname(os.path.abspath(__file__)))))
SDK_DIR = os.path.join(REPO, "sdk", "moonbit")
sys.path.insert(0, os.path.join(SDK_DIR, "tests"))

import mock_server  # noqa: E402

MOON = shutil.which("moon") or os.path.expanduser("~/.moon/bin/moon")
TIMEOUT = 30


def run(argv, **kwargs):
    return subprocess.run(
        argv, capture_output=True, text=True, timeout=TIMEOUT, **kwargs)


def exe_path():
    regen = run(
        [sys.executable, "tools/gen_moonbit.py"], cwd=SDK_DIR)
    if regen.returncode != 0:
        raise SystemExit("moonbit generate failed:\n%s\n%s"
                         % (regen.stdout, regen.stderr))
    build = run(
        [MOON, "build", "--target", "native", "cmd/tokuly"], cwd=SDK_DIR)
    if build.returncode != 0:
        raise SystemExit("moon build failed:\n%s\n%s"
                         % (build.stdout, build.stderr))
    out = os.path.join(
        SDK_DIR, "_build", "native", "debug", "build", "cmd", "tokuly",
        "tokuly.exe")
    if not os.path.exists(out):
        raise SystemExit("expected CLI binary missing: %s" % out)
    return out


def mock_get(server, path):
    with urllib.request.urlopen(
            "http://127.0.0.1:%d%s" % (server.server_port, path),
            timeout=TIMEOUT) as response:
        return json.load(response)


def mock_post(server, path):
    request = urllib.request.Request(
        "http://127.0.0.1:%d%s" % (server.server_port, path),
        data=b"", method="POST")
    with urllib.request.urlopen(request, timeout=TIMEOUT):
        pass


def reset(server):
    mock_post(server, "/__contract/reset")


def recorded(server):
    return mock_get(server, "/__contract/requests")["requests"]


def check_request(case, requests):
    assert len(requests) == 1, "expected 1 recorded request, got %d" % len(requests)
    seen = requests[0]
    expected = case["request"]
    assert seen["path"] == expected["path"], (seen["path"], expected["path"])
    assert seen["method"] == "POST", seen["method"]
    for key, value in case.get("expect", {}).get(
            "requiredRequestHeaders", {}).items():
        actual = seen["headers"].get(key.lower())
        assert actual == value, "header %s: %r != %r" % (key, actual, value)
    assert seen["body"] == expected.get("body", {}), (
        seen["body"], expected.get("body", {}))


def check_unary(case, result):
    expect = case["expect"]
    if expect["kind"] == "success":
        assert result.returncode == 0, result.stderr
        payload = json.loads(result.stdout)
        assert payload.get("ok") is True, payload
        assert payload["response"] == case["response"]["body"], (
            payload["response"], case["response"]["body"])
    elif expect["kind"] == "error":
        assert result.returncode == 1, (result.returncode, result.stdout)
        payload = json.loads(result.stdout)
        assert payload.get("ok") is False, payload
        error = payload["error"]
        assert error.get("httpStatus") == expect["status"], error
        for key in ("code", "message", "reason", "rawBody"):
            if key in expect:
                assert error.get(key) == expect[key], (key, error)
    else:
        raise AssertionError("unexpected expect kind %s" % expect["kind"])


def check_stream(case, result):
    expect = case["expect"]
    lines = [json.loads(line) for line in result.stdout.splitlines()
             if line.strip()]
    if expect["kind"] == "stream":
        assert result.returncode == 0, (result.returncode, result.stderr)
        messages = [line["message"] for line in lines if "message" in line]
        assert messages == case["response"]["stream"]["messages"], messages
        assert len(messages) == expect["messageCount"], messages
        assert lines and "end" in lines[-1], lines
    elif expect["kind"] == "streamError":
        assert result.returncode == 1, (result.returncode, result.stderr)
        assert lines and "streamError" in lines[-1], lines
        error = lines[-1]["streamError"]
        assert error.get("code") == expect["code"], error
        assert error.get("message") == expect["message"], error
    else:
        raise AssertionError("unexpected expect kind %s" % expect["kind"])


def file_hashes():
    digest = {}
    for root, _dirs, files in os.walk(SDK_DIR):
        if "_build" in root:
            continue
        for name in sorted(files):
            if name.endswith(".mbt") or name in ("moon.mod", "moon.pkg"):
                path = os.path.join(root, name)
                with open(path, "rb") as handle:
                    digest[os.path.relpath(path, SDK_DIR)] = hashlib.sha256(
                        handle.read()).hexdigest()
    return digest


def main():
    failures = []
    passed = []
    binary = exe_path()
    catalog = json.load(
        open(os.path.join(REPO, "sdk", "catalog", "rpcs.json"),
             encoding="utf-8"))
    kinds = {}
    for service in catalog["services"]:
        for method in service["methods"]:
            kinds[(service["name"], method["name"])] = method["kind"]
    server, _thread = mock_server.start()
    base = "http://127.0.0.1:%d" % server.server_port

    def cli(*args):
        return run([binary, "--base-url", base, *args])

    # 0. offline coverage: counts and descriptor hash from the CLI itself
    # Counts are derived dynamically from sdk/catalog/rpcs.json.
    try:
        payload = json.loads(cli("list").stdout)
        assert payload["serviceCount"] == catalog["serviceCount"]
        assert payload["rpcCount"] == catalog["methodCount"]
        assert payload["descriptorSha256"] == catalog["descriptorSha256"]
        passed.append("coverage: %d services / %d RPCs, hash %s"
                      % (catalog["serviceCount"], catalog["methodCount"],
                         catalog["descriptorSha256"][:12]))
    except Exception as exc:
        failures.append("coverage: %s" % exc)

    # 1. contract vectors
    cases = mock_server.load_cases()
    for case in cases:
        label = case["id"]
        try:
            reset(server)
            service = case["request"]["service"]
            method = case["request"]["method"]
            kind = kinds[(service, method)]
            body = json.dumps(case["request"].get("body", {}))
            args = []
            required = case.get("expect", {}).get("requiredRequestHeaders", {})
            if "authorization" in required:
                token = required["authorization"].split(" ", 1)[1]
                args += ["--token", token]
            sub = "stream" if kind == "server_streaming" else "call"
            result = cli(*args, sub, service, method, body)
            check_request(case, recorded(server))
            if kind == "server_streaming":
                check_stream(case, result)
            else:
                check_unary(case, result)
            passed.append(label)
        except Exception as exc:
            failures.append("%s: %s" % (label, exc))

    # 2. client-side validation blocks a bad request before any I/O
    try:
        reset(server)
        result = cli("call", "tokuly.identity.v1.AuthService",
                     "CheckHandle", '{"handle":42}')
        assert result.returncode == 1, (result.returncode, result.stdout)
        payload = json.loads(result.stdout)
        assert payload.get("ok") is False, payload
        assert "validation" in payload["error"], payload
        assert recorded(server) == [], recorded(server)
        passed.append("validation: bad request rejected with no I/O")
    except Exception as exc:
        failures.append("validation: %s" % exc)

    # 3. generator reproducibility
    try:
        before = file_hashes()
        regen = run([sys.executable, "tools/gen_moonbit.py"], cwd=SDK_DIR)
        assert regen.returncode == 0, regen.stderr
        assert file_hashes() == before, "generator output drifted"
        passed.append("generate: reproducible (%d files)"
                      % len(before))
    except Exception as exc:
        failures.append("generate: %s" % exc)

    server.shutdown()
    print("passed %d/%d" % (len(passed), len(passed) + len(failures)))
    for label in passed:
        print("  PASS %s" % label)
    for label in failures:
        print("  FAIL %s" % label)
    return 1 if failures else 0


if __name__ == "__main__":
    sys.exit(main())

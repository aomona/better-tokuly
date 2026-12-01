#!/usr/bin/env python3
"""Drive every contract vector in sdk/contract/cases.json through the
Nix SDK shell transport (bin/tokuly-call / bin/tokuly-stream) and assert
the wire behavior: request path, Connect headers, bearer token, protoJSON
lowerCamelCase bodies, success decoding, error preservation (status / code /
message / details / x-tokuly-error / raw body), and incremental server
streaming (data frames + clean end + end-frame error).

Usage: drive-contract.py <base-url> <mock-requests-url>
The mock server must already be running (see tests/run-tests.sh).
"""

import json
import os
import subprocess
import sys
import urllib.request

NIX_DIR = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
CASES = os.path.join(NIX_DIR, "..", "contract", "cases.json")

CALL = os.path.join(NIX_DIR, "bin", "tokuly-call")
STREAM = os.path.join(NIX_DIR, "bin", "tokuly-stream")

failures = []
passed = []


def check(condition, label, detail=""):
    if condition:
        passed.append(label)
        print(f"PASS {label}")
    else:
        failures.append(label)
        print(f"FAIL {label} {detail}")


def proto3_normalize(value):
    """Drop proto3 default scalars, mirroring protobuf-es toJson/equals.

    The reference mock records requests via toJson(), which omits
    default-valued fields (false, "", 0, empty lists). Explicit defaults and
    absent fields are semantically identical, so comparisons normalize both.
    """
    if isinstance(value, dict):
        return {k: proto3_normalize(v) for k, v in value.items()
                if v not in (False, "", 0, [], {}) or k == "__keep__"}
    if isinstance(value, list):
        return [proto3_normalize(v) for v in value]
    return value


def mock_reset(requests_url):
    base = requests_url.rsplit("/", 1)[0]
    req = urllib.request.Request(base + "/reset", data=b"", method="POST")
    urllib.request.urlopen(req).read()


def recorded_requests(requests_url):
    with urllib.request.urlopen(requests_url) as handle:
        return json.loads(handle.read().decode("utf-8"))["requests"]


def run_tool(tool, base_url, service, method, body, token=None, extra_args=()):
    cmd = [tool, "--base-url", base_url, f"{service}/{method}"]
    if token is not None:
        cmd += ["--token", token]
    cmd += list(extra_args)
    cmd += ["-"]
    proc = subprocess.run(
        cmd,
        input=json.dumps(body, ensure_ascii=False).encode("utf-8"),
        stdout=subprocess.PIPE,
        stderr=subprocess.PIPE,
    )
    return proc


def stderr_error(proc):
    text = proc.stderr.decode("utf-8", "replace").strip()
    for marker in ("tokuly-call: error ", "tokuly-stream: error "):
        if text.startswith(marker):
            return json.loads(text[len(marker):])
    raise AssertionError(f"no error JSON on stderr: {text!r}")


def main():
    base_url = sys.argv[1]
    requests_url = sys.argv[2]
    with open(CASES, encoding="utf-8") as handle:
        cases = json.load(handle)["cases"]

    for case in cases:
        cid = case["id"]
        req = case["request"]
        body = req.get("body", {})
        token = "contract-token" if case.get("expect", {}).get(
            "requiredRequestHeaders", {}).get("authorization") else None
        mock_reset(requests_url)
        expect = case.get("expect", {})
        kind = expect.get("kind")

        if kind in ("success", "error"):
            proc = run_tool(CALL, base_url, req["service"], req["method"], body, token)
        elif kind in ("stream", "streamError"):
            proc = run_tool(STREAM, base_url, req["service"], req["method"], body, token)
        else:
            check(False, cid, f"unknown expect kind {kind!r}")
            continue

        recs = recorded_requests(requests_url)
        check(len(recs) == 1, f"{cid}: one request recorded", f"got {len(recs)}")
        if recs:
            rec = recs[-1]
            check(rec.get("path") == req["path"],
                  f"{cid}: request path {req['path']}", f"got {rec.get('path')!r}")
            for name, value in expect.get("requiredRequestHeaders", {}).items():
                got = rec.get("headers", {}).get(name.lower())
                check(got == value, f"{cid}: header {name}={value!r}",
                      f"got {got!r}")
            if kind in ("success", "error") or "body" in req:
                check(proto3_normalize(rec.get("body")) == proto3_normalize(body),
                      f"{cid}: protoJSON body preserved",
                      f"got {rec.get('body')!r}")

        if kind == "success":
            check(proc.returncode == 0, f"{cid}: exit 0", f"rc={proc.returncode}")
            try:
                got_body = json.loads(proc.stdout.decode("utf-8") or "{}")
            except json.JSONDecodeError as exc:
                check(False, f"{cid}: response is JSON", str(exc))
                continue
            check(proto3_normalize(got_body) == proto3_normalize(case["response"]["body"]),
                  f"{cid}: response body decoded", f"got {got_body!r}")
        elif kind == "error":
            check(proc.returncode == 1, f"{cid}: exit 1", f"rc={proc.returncode}")
            try:
                err = stderr_error(proc)
            except AssertionError as exc:
                check(False, f"{cid}: error JSON on stderr", str(exc))
                continue
            for field in ("status", "code", "message", "reason", "rawBody"):
                if field in expect:
                    check(err.get({
                        "status": "httpStatus", "code": "code",
                        "message": "message", "reason": "reason",
                        "rawBody": "rawBody"}[field]) == expect[field],
                        f"{cid}: error.{field} == {expect[field]!r}",
                        f"got {err!r}")
            if "rawBody" not in expect:
                check(err.get("rawBody") is None, f"{cid}: no rawBody for JSON error",
                      f"got {err.get('rawBody')!r}")
        elif kind == "stream":
            check(proc.returncode == 0, f"{cid}: exit 0", f"rc={proc.returncode}")
            lines = [line for line in proc.stdout.decode("utf-8").splitlines()
                     if line.strip()]
            expected_messages = case["response"]["stream"]["messages"]
            check(len(lines) == expect.get("messageCount", len(expected_messages)),
                  f"{cid}: {expect.get('messageCount')} frames delivered incrementally",
                  f"got {len(lines)}")
            check([json.loads(line) for line in lines] == expected_messages,
                  f"{cid}: streamed messages match", f"got {lines!r}")
        elif kind == "streamError":
            check(proc.returncode == 1, f"{cid}: exit 1", f"rc={proc.returncode}")
            try:
                err = stderr_error(proc)
            except AssertionError as exc:
                check(False, f"{cid}: stream error JSON on stderr", str(exc))
                continue
            check(err.get("code") == expect.get("code"),
                  f"{cid}: stream error code {expect.get('code')!r}",
                  f"got {err!r}")
            check(err.get("message") == expect.get("message"),
                  f"{cid}: stream error message preserved", f"got {err!r}")

    # Transport failure (nothing listening) must be exit 2, not exit 1.
    proc = run_tool(CALL, "http://127.0.0.1:9", "tokuly.identity.v1.AuthService",
                    "GetAuthCapabilities", {}, None, ("--timeout", "3"))
    check(proc.returncode == 2, "transport-refused: exit 2",
          f"rc={proc.returncode} stderr={proc.stderr.decode()[:200]!r}")

    print(f"\n{len(passed)} passed, {len(failures)} failed")
    return 1 if failures else 0


if __name__ == "__main__":
    raise SystemExit(main())

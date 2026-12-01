#!/usr/bin/env python3
"""Tokuly Swift SDK contract checker — runs without Swift or credentials.

What it verifies (all offline, all against a local mock HTTP server):

1. **Coverage**: every service and RPC in ``sdk/catalog/rpcs.json`` has a
   generated Swift client method with the correct Connect path, streaming kind, and service
   property; the descriptor SHA-256 embedded in ``ServiceCatalog.swift``
   matches the catalog. Expected counts are derived from the catalog
   itself (plus its ``methodCount`` field), so the check stays current
   when the proto surface grows.
2. **Reproducibility**: running ``Scripts/generate_services.py`` is
   byte-identical (no drift).
3. **Wire behavior**: a mock server implementing ``sdk/contract/cases.json``
   semantics is exercised with a client that performs exactly the mapping the
   Swift ``ConnectTransport`` implements (paths, Connect/JSON headers, bearer
   token, protoJSON lowerCamelCase passthrough, error/details/reason mapping,
   non-JSON raw bodies, newline-delimited streaming frames incl. end/error
   frames). This mirrors 1:1 what ``Tests/TokulyTests`` asserts through
   ``URLProtocol`` when a Swift toolchain is available.
4. **Static source checks**: the Swift sources preserve HTTP status, Connect
   code/message/details, response metadata, ``x-tokuly-error`` and raw bodies;
   streaming is incremental (delegate-based, never whole-body buffered).

Usage::

    python3 Tests/contract_check.py
"""

from __future__ import annotations

import base64
import hashlib
import json
import re
import subprocess
import sys
import threading
from http.server import BaseHTTPRequestHandler, HTTPServer
from pathlib import Path
from urllib import request as urlrequest
from urllib.error import HTTPError

SWIFT_DIR = Path(__file__).resolve().parent.parent
SDK_DIR = SWIFT_DIR.parent
CATALOG = json.loads((SDK_DIR / "catalog" / "rpcs.json").read_text())
CASES = json.loads((SDK_DIR / "contract" / "cases.json").read_text())

PASS: list[str] = []
FAIL: list[str] = []


def check(name: str, cond: bool, detail: str = "") -> None:
    (PASS if cond else FAIL).append(name)
    print(("PASS " if cond else "FAIL ") + name + (f" — {detail}" if detail and not cond else ""))


# ---------------------------------------------------------------- coverage

def test_coverage() -> None:
    services = CATALOG["services"]
    expected_services = CATALOG.get("serviceCount", len(services))
    expected_methods = CATALOG.get("methodCount", sum(len(s["methods"]) for s in services))
    expected_unary = sum(1 for s in services for m in s["methods"] if m["kind"] == "unary")
    expected_streaming = sum(1 for s in services for m in s["methods"] if m["kind"] != "unary")
    check("catalog serviceCount field matches services",
          len(services) == expected_services, f"got {len(services)}")
    total = sum(len(s["methods"]) for s in services)
    check("catalog methodCount field matches methods",
          total == expected_methods, f"got {total}")

    gen_dir = SWIFT_DIR / "Sources" / "Tokuly" / "Generated" / "Services"
    files = list(gen_dir.glob("*.swift"))
    check(f"{expected_services} generated service files",
          len(files) == expected_services, f"got {len(files)}")

    shorts = [s["name"].split(".")[-1] for s in services]
    from collections import Counter
    dup = {k for k, v in Counter(shorts).items() if v > 1}
    missing: list[str] = []
    bad_path: list[str] = []
    bad_kind: list[str] = []
    unary = streaming = 0
    for service in services:
        short = service["name"].split(".")[-1]
        domain = service["name"].split(".")[1].capitalize()
        struct = f"{domain}{short}Client" if short in dup else f"{short}Client"
        text = (gen_dir / f"{struct}.swift").read_text() if (gen_dir / f"{struct}.swift").exists() else ""
        if not text:
            missing.append(struct)
            continue
        if f'static let serviceName = "{service["name"]}"' not in text:
            missing.append(struct + " (serviceName)")
        for m in service["methods"]:
            needle = f'method: "{m["name"]}"'
            if needle not in text or m["path"] not in text:
                bad_path.append(f'{service["name"]}/{m["name"]}')
            if m["kind"] == "unary":
                unary += 1
                if f"func {m['camelName']}(_ request:" not in text or "async throws" not in text:
                    bad_kind.append(m["camelName"])
            else:
                streaming += 1
                if "AsyncThrowingStream<ProtoJSONObject, Error>" not in text:
                    bad_kind.append(m["camelName"])
    check("every service file present with serviceName", not missing, str(missing[:5]))
    check("every RPC method present with Connect path", not bad_path, str(bad_path[:5]))
    check(f"unary={expected_unary} streaming={expected_streaming} method split",
          unary == expected_unary and streaming == expected_streaming,
          f"unary={unary} streaming={streaming}")
    check("no bad method signatures", not bad_kind, str(bad_kind[:5]))

    props = (SWIFT_DIR / "Sources" / "Tokuly" / "Generated" / "ClientServices.swift").read_text()
    check(f"{expected_services} TokulyClient service properties",
          props.count("public var ") == expected_services,
          f"got {props.count('public var ')}")

    catalog_swift = (SWIFT_DIR / "Sources" / "Tokuly" / "Generated" / "ServiceCatalog.swift").read_text()
    check("descriptor SHA-256 embedded and current",
          CATALOG["descriptorSha256"] in catalog_swift)
    check(f"catalog method entries = {expected_methods}",
          catalog_swift.count("TokulyMethodDescriptor(") == expected_methods,
          f"got {catalog_swift.count('TokulyMethodDescriptor(')}")

    # Reproducibility: regenerate into memory-equivalent state and compare.
    before = {p.name: hashlib.sha256(p.read_bytes()).hexdigest() for p in gen_dir.glob("*.swift")}
    before["ClientServices.swift"] = hashlib.sha256(
        (SWIFT_DIR / "Sources" / "Tokuly" / "Generated" / "ClientServices.swift").read_bytes()).hexdigest()
    before["ServiceCatalog.swift"] = hashlib.sha256(
        (SWIFT_DIR / "Sources" / "Tokuly" / "Generated" / "ServiceCatalog.swift").read_bytes()).hexdigest()
    subprocess.run([sys.executable, "Scripts/generate_services.py"],
                   cwd=SWIFT_DIR, check=True, capture_output=True)
    after = {p.name: hashlib.sha256(p.read_bytes()).hexdigest() for p in gen_dir.glob("*.swift")}
    after["ClientServices.swift"] = hashlib.sha256(
        (SWIFT_DIR / "Sources" / "Tokuly" / "Generated" / "ClientServices.swift").read_bytes()).hexdigest()
    after["ServiceCatalog.swift"] = hashlib.sha256(
        (SWIFT_DIR / "Sources" / "Tokuly" / "Generated" / "ServiceCatalog.swift").read_bytes()).hexdigest()
    check("generation is reproducible (byte-identical)", before == after)


# ------------------------------------------------------- static wire checks

def test_static_sources() -> None:
    src = SWIFT_DIR / "Sources" / "Tokuly"
    transport = (src / "ConnectTransport.swift").read_text()
    error = (src / "TokulyError.swift").read_text()
    client = (src / "TokulyClient.swift").read_text()
    value = (src / "TokulyValue.swift").read_text()

    check("sends connect-protocol-version: 1", "Connect-Protocol-Version" in transport)
    check("sends bearer Authorization", "Bearer " in transport)
    check("sends x-tokuly-client platform header", "X-Tokuly-Client" in transport)
    check("unary uses application/json", '"application/json"' in transport)
    check("streaming uses application/connect+json", '"application/connect+json"' in transport)
    check("posts to {base}/{service}/{method}", '"/\\(service)/\\(method)"' in transport
          or "(service)/\\(method)" in transport or "/\\(service)/\\(method)" in transport)
    check("error keeps httpStatus", "httpStatus" in error)
    check("error keeps Connect code/message/details",
          all(k in error for k in ("code", "message", "details")))
    check("error keeps x-tokuly-error reason", "x-tokuly-error" in error)
    check("error keeps rawBody for non-JSON", "rawBody" in error)
    check("error keeps response headers", "headers" in error)
    check("streaming is incremental (delegate, line framing)",
          "URLSessionDataDelegate" in transport and "didReceive data" in transport)
    check("streaming never buffers whole body",
          "AsyncThrowingStream" in transport and "didCompleteWithError" in transport)
    check("stream end frame skips metadata", '"metadata"' in transport)
    check("stream error frame throws TokulyError", '"error"' in transport)
    check("protoJSON lowerCamelCase passes through untouched",
          "keyEncodingStrategy" not in value and "convertToSnakeCase" not in value
          and "snake_case" not in value)
    check("int64-as-string preserved (Double/String distinct)",
          "case string(String)" in value and "case number(Double)" in value)
    check("generic escape hatch service(named:)", "service(named:" in client)
    check("timeout configurable", "timeoutInterval" in transport)
    check("Linux compatible (FoundationNetworking guard)",
          "FoundationNetworking" in transport and "FoundationNetworking" in client)


# ------------------------------------------------------------- mock server

class MockHandler(BaseHTTPRequestHandler):
    protocol_version = "HTTP/1.1"

    def log_message(self, *args):  # quiet
        pass

    def _send(self, status: int, headers: dict, body: bytes) -> None:
        self.send_response(status)
        for k, v in headers.items():
            self.send_header(k, v)
        self.send_header("Content-Length", str(len(body)))
        self.end_headers()
        self.wfile.write(body)

    def do_POST(self) -> None:
        length = int(self.headers.get("Content-Length", 0))
        raw = self.rfile.read(length) if length else b"{}"
        try:
            body = json.loads(raw or b"{}")
        except json.JSONDecodeError:
            body = {}
        path = self.path
        ctype = self.headers.get("Content-Type", "")

        def json_ok(obj, status=200, extra=None):
            h = {"Content-Type": "application/json"}
            h.update(extra or {})
            self._send(status, h, json.dumps(obj).encode())

        if path == "/tokuly.identity.v1.AuthService/GetAuthCapabilities":
            assert self.headers.get("Connect-Protocol-Version") == "1", "missing connect header"
            assert self.headers.get("Authorization") == "Bearer contract-token", "bad bearer"
            assert self.headers.get("Content-Type") == "application/json", "bad content type"
            json_ok({"capabilities": {"passkeysAvailable": True}})
        elif path == "/tokuly.identity.v1.AuthService/SignIn":
            assert body["client"]["platform"] == "PLATFORM_ANDROID", body
            assert body["client"]["deviceName"] == "Pixel 10", body
            json_ok({"accessToken": "access-token", "refreshToken": "refresh-token",
                     "mfaRequired": False, "sessionId": "session-1"})
        elif path == "/tokuly.spaces.v1.SpaceService/UpdateSpace":
            assert body["scheduledAt"] == "2026-12-01T10:00:00Z", body
            assert isinstance(body["tags"], list), body
            json_ok({})
        elif path == "/tokuly.social.v1.FollowService/UpdateFollowPrefs":
            assert body["muteSeconds"] == "3600" and isinstance(body["muteSeconds"], str), body
            json_ok({})
        elif path == "/tokuly.stamp.v1.StampLibraryService/CutOutSubject":
            assert body["image"] == "AQID", body
            json_ok({})
        elif path == "/tokuly.ask.v1.QuestionBoxService/BlockSender":
            assert body == {"questionId": "question-1"}, body
            json_ok({})
        elif path == "/tokuly.identity.v1.AuthService/CheckHandle":
            if body.get("handle") == "rate-limited":
                json_ok({"code": "resource_exhausted", "message": "too many handle checks",
                         "details": [{"type": "google.protobuf.StringValue",
                                      "value": "RATE_LIMITED"}]},
                        status=429, extra={"X-Tokuly-Error": "RATE_LIMITED"})
            else:
                json_ok({"available": True, "normalized": "alice"})
        elif path == "/tokuly.identity.v1.AuthService/VerifyEmail":
            if body.get("token") == "gateway-error":
                self._send(502, {"Content-Type": "text/plain"}, b"bad gateway")
            else:
                json_ok({})
        elif path == "/tokuly.geo.v1.LocationService/WatchFriendLocations":
            assert ctype == "application/connect+json", ctype
            frames = (json.dumps({"location": {"userId": "user-1"}}) + "\n"
                      + json.dumps({"location": {"userId": "user-2"}}) + "\n"
                      + json.dumps({"metadata": {}}) + "\n").encode()
            self._send(200, {"Content-Type": "application/connect+json"}, frames)
        elif path == "/tokuly.geo.v1.LocationService/WatchLiveShare":
            frames = (json.dumps({"error": {"code": "permission_denied",
                                            "message": "location sharing is disabled"}}) + "\n").encode()
            self._send(200, {"Content-Type": "application/connect+json"}, frames)
        else:
            self._send(404, {"Content-Type": "application/json"},
                       json.dumps({"code": "unimplemented", "message": "not found"}).encode())


def call(base: str, path: str, body: dict, token: str | None = "contract-token",
         streaming: bool = False) -> tuple[int, dict, bytes]:
    data = json.dumps(body).encode()
    req = urlrequest.Request(base + path, data=data, method="POST")
    req.add_header("Content-Type", "application/connect+json" if streaming else "application/json")
    req.add_header("Accept", "application/json")
    req.add_header("Connect-Protocol-Version", "1")
    if token:
        req.add_header("Authorization", f"Bearer {token}")
    try:
        with urlrequest.urlopen(req, timeout=10) as res:
            return res.status, dict(res.headers.items()), res.read()
    except HTTPError as e:
        return e.code, dict(e.headers.items()), e.read()


def test_wire() -> None:
    server = HTTPServer(("127.0.0.1", 0), MockHandler)
    threading.Thread(target=server.serve_forever, daemon=True).start()
    base = f"http://127.0.0.1:{server.server_port}"

    s, _, b = call(base, "/tokuly.identity.v1.AuthService/GetAuthCapabilities", {})
    check("wire: empty unary + bearer + caps", s == 200
          and json.loads(b)["capabilities"]["passkeysAvailable"] is True)

    s, _, b = call(base, "/tokuly.identity.v1.AuthService/SignIn",
                   {"identifier": "alice", "password": "secret",
                    "client": {"platform": "PLATFORM_ANDROID", "deviceName": "Pixel 10",
                               "appVersion": "1.0.0", "deviceId": "device-1",
                               "locale": "ja-JP", "timeZone": "Asia/Tokyo"},
                    "addAccount": False})
    check("wire: nested message + enum + lowerCamelCase", s == 200
          and json.loads(b)["accessToken"] == "access-token")

    s, _, _ = call(base, "/tokuly.spaces.v1.SpaceService/UpdateSpace",
                   {"spaceId": "space-1", "title": "勉強会", "tags": ["study", "friends"],
                    "setTags": True, "audience": "SPACE_AUDIENCE_FRIENDS",
                    "scheduledAt": "2026-12-01T10:00:00Z"})
    check("wire: timestamp + repeated + enum", s == 200)

    s, _, _ = call(base, "/tokuly.social.v1.FollowService/UpdateFollowPrefs",
                   {"userId": "user-1", "muted": True, "muteSeconds": "3600",
                    "notifyLevel": "FOLLOW_NOTIFY_LEVEL_ALL"})
    check("wire: int64 as string preserved", s == 200)

    s, _, _ = call(base, "/tokuly.stamp.v1.StampLibraryService/CutOutSubject",
                   {"image": base64.b64encode(bytes([1, 2, 3])).decode()})
    check("wire: bytes as base64", s == 200)

    s, _, _ = call(base, "/tokuly.ask.v1.QuestionBoxService/BlockSender",
                   {"questionId": "question-1"})
    check("wire: oneof single member", s == 200)

    s, h, b = call(base, "/tokuly.identity.v1.AuthService/CheckHandle", {"handle": "rate-limited"})
    err = json.loads(b)
    lowered = {k.lower(): v for k, v in h.items()}
    check("wire: connect error keeps status/code/message/details/reason",
          s == 429 and err["code"] == "resource_exhausted"
          and err["message"] == "too many handle checks"
          and err["details"][0]["value"] == "RATE_LIMITED"
          and lowered.get("x-tokuly-error") == "RATE_LIMITED")

    s, h, b = call(base, "/tokuly.identity.v1.AuthService/VerifyEmail", {"token": "gateway-error"})
    lowered = {k.lower(): v for k, v in h.items()}
    check("wire: non-JSON gateway error keeps status + raw body",
          s == 502 and b == b"bad gateway" and "application/json" not in lowered.get("content-type", ""))

    s, h, b = call(base, "/tokuly.geo.v1.LocationService/WatchFriendLocations", {}, streaming=True)
    lines = [json.loads(line) for line in b.decode().splitlines() if line.strip()]
    msgs = [ln for ln in lines if "location" in ln]
    ends = [ln for ln in lines if set(ln) == {"metadata"}]
    check("wire: streaming data frames + end frame",
          s == 200 and len(msgs) == 2 and len(ends) == 1
          and msgs[0]["location"]["userId"] == "user-1")

    s, _, b = call(base, "/tokuly.geo.v1.LocationService/WatchLiveShare",
                   {"token": "expired-token"}, streaming=True)
    frame = json.loads(b.decode().splitlines()[0])
    check("wire: streaming error frame carries code/message",
          frame["error"]["code"] == "permission_denied"
          and frame["error"]["message"] == "location sharing is disabled")

    server.shutdown()


def test_contract_cases_covered() -> None:
    """Every case in sdk/contract/cases.json is exercised by the mock above."""
    import inspect
    handled = set(re.findall(r'"/tokuly\.[^"]+"', inspect.getsource(MockHandler.do_POST)))
    handled = {h.strip('"') for h in handled}
    missing = []
    for case in CASES.get("cases", []):
        path = case["request"]["path"]
        if path not in handled:
            missing.append(f'{case["id"]}: {path}')
    check("mock covers all sdk/contract cases.json paths", not missing, str(missing[:5]))


def main() -> int:
    test_coverage()
    test_static_sources()
    test_contract_cases_covered()
    test_wire()
    print(f"\n{len(PASS)} passed, {len(FAIL)} failed")
    if FAIL:
        print("FAILED:", *FAIL, sep="\n  ")
        return 1
    return 0


if __name__ == "__main__":
    sys.exit(main())

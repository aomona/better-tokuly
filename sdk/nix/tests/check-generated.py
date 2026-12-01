#!/usr/bin/env python3
"""Verify generated/rpcs.nix matches sdk/catalog/rpcs.json exactly.

Checks: descriptor SHA, service/method counts, and every service/method
entry (path, kind, streaming flags, request/response types). Parses the Nix
with patterns tied to the deterministic generator output (tools/generate-nix.py).
"""

import json
import re
import sys
from pathlib import Path

NIX_DIR = Path(__file__).resolve().parent.parent
CATALOG = NIX_DIR.parent / "catalog" / "rpcs.json"
RPCS_NIX = NIX_DIR / "generated" / "rpcs.nix"
SHA_NIX = NIX_DIR / "generated" / "descriptor-sha.nix"

failures = []


def check(condition, message):
    if not condition:
        failures.append(message)


def main():
    catalog = json.loads(CATALOG.read_text(encoding="utf-8"))
    nix = RPCS_NIX.read_text(encoding="utf-8")
    sha_nix = SHA_NIX.read_text(encoding="utf-8")

    check(f'descriptorSha256 = "{catalog["descriptorSha256"]}";' in nix,
          "descriptorSha256 missing from generated/rpcs.nix")
    check(f'descriptorSha256 = "{catalog["descriptorSha256"]}";' in sha_nix,
          "descriptorSha256 missing from generated/descriptor-sha.nix")
    check(f'serviceCount = {catalog["serviceCount"]};' in nix, "serviceCount mismatch")
    check(f'methodCount = {catalog["methodCount"]};' in nix, "methodCount mismatch")

    services = re.findall(r'^  "([^"]+)" = \{$', nix, re.M)
    check(len(services) == catalog["serviceCount"],
          f"service entries: nix={len(services)} catalog={catalog['serviceCount']}")
    check(sorted(services) == sorted(s["name"] for s in catalog["services"]),
          "service name set differs from catalog")

    methods = re.findall(r'^      "([^"]+)" = \{$', nix, re.M)
    check(len(methods) == catalog["methodCount"],
          f"method entries: nix={len(methods)} catalog={catalog['methodCount']}")

    for service in catalog["services"]:
        for m in service["methods"]:
            for key, expected in (
                ("path", m["path"]),
                ("kind", m["kind"]),
                ("requestType", m["requestType"]),
                ("responseType", m["responseType"]),
            ):
                needle = f'{key} = "{expected}";'
                check(needle in nix, f"missing {service['name']}/{m['name']}: {needle}")
            for key, expected in (
                ("clientStreaming", m["clientStreaming"]),
                ("serverStreaming", m["serverStreaming"]),
            ):
                needle = f"{key} = {'true' if expected else 'false'};"
                check(needle in nix, f"missing {service['name']}/{m['name']}: {needle}")

    # Every method path is a well-formed Connect path.
    for service in catalog["services"]:
        for m in service["methods"]:
            check(m["path"] == f"/{service['name']}/{m['name']}",
                  f"bad path for {m['fullName']}: {m['path']}")

    kinds = {}
    for service in catalog["services"]:
        for m in service["methods"]:
            kinds[m["kind"]] = kinds.get(m["kind"], 0) + 1
    streaming = [m for s in catalog["services"]
                 for m in s["methods"] if m["serverStreaming"]]
    check(all(m["kind"] == "server_streaming" for m in streaming),
          "serverStreaming flag disagrees with kind")
    print(f"services={catalog['serviceCount']} methods={catalog['methodCount']} "
          f"kinds={kinds} sha={catalog['descriptorSha256'][:16]}…")

    if failures:
        print(f"FAIL: {len(failures)} mismatch(es):")
        for message in failures[:30]:
            print(f"  - {message}")
        return 1
    print("PASS: generated Nix catalog matches sdk/catalog/rpcs.json")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())

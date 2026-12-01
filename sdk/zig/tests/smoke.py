#!/usr/bin/env python3
"""Offline smoke check for the Zig SDK. Standard library only.

Verifies, without a Zig toolchain or network access, that:
  * tools/generate.py output is fresh (regeneration is reproducible),
  * the generated constants match sdk/catalog/rpcs.json (service/method
    counts and descriptor SHA-256 are read from the catalog, never hard-coded),
  * every RPC has a corresponding wrapper in services.zig,
  * every service exposes an init() binder.

Usage:
  python3 tests/smoke.py          # from sdk/zig/
  python3 sdk/zig/tests/smoke.py  # from a repo checkout
"""

import os
import re
import subprocess
import sys
import tempfile

ZIG_DIR = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SDK_DIR = os.path.dirname(ZIG_DIR)

sys.path.insert(0, os.path.join(SDK_DIR, "catalog"))
sys.path.insert(0, ZIG_DIR)


def read(path):
    with open(path, "r", encoding="utf-8") as fh:
        return fh.read()


def camel_to_snake(name):
    out = re.sub(r"(?<!^)(?=[A-Z])", "_", name).lower()
    return re.sub(r"__+", "_", out)


def main():
    import json

    catalog_path = os.path.join(SDK_DIR, "catalog", "rpcs.json")
    with open(catalog_path, encoding="utf-8") as fh:
        catalog = json.load(fh)

    services = catalog["services"]
    methods = [m for s in services for m in s["methods"]]
    streaming = [m for m in methods if m["kind"] != "unary"]
    failures = []

    def check(condition, message):
        print(("ok" if condition else "FAIL") + " - " + message)
        if not condition:
            failures.append(message)

    # Expected counts come from the catalog itself (same pattern as the
    # TypeScript SDK in #1414): the next proto change must not break the SDKs.
    expected_services = int(catalog.get("serviceCount", len(services)))
    expected_methods = int(catalog.get("methodCount", len(methods)))
    expected_streaming = len(streaming)
    expected_sha = catalog.get("descriptorSha256", "")

    check(len(services) == expected_services, "catalog has %d services (got %d)" % (expected_services, len(services)))
    check(len(methods) == expected_methods, "catalog has %d methods (got %d)" % (expected_methods, len(methods)))
    check(
        len(streaming) == expected_streaming,
        "catalog has %d server-streaming RPCs (got %d)" % (expected_streaming, len(streaming)),
    )

    catalog_src = read(os.path.join(ZIG_DIR, "src", "generated", "catalog.zig"))
    check(expected_sha != "" and expected_sha in catalog_src, "descriptor SHA-256 embedded in catalog.zig")
    check("pub const service_count: usize = %d;" % expected_services in catalog_src, "service_count constant")
    check("pub const method_count: usize = %d;" % expected_methods in catalog_src, "method_count constant")
    check(
        "pub const streaming_method_count: usize = %d;" % expected_streaming in catalog_src,
        "streaming_method_count constant",
    )

    services_src = read(os.path.join(ZIG_DIR, "src", "generated", "services.zig"))
    missing = []
    for service in services:
        for method in service["methods"]:
            needle = "pub fn %s(" % camel_to_snake(method["camelName"])
            if needle not in services_src:
                missing.append("%s/%s" % (service["name"], method["name"]))
    check(not missing, "every RPC has a wrapper (%d missing)" % len(missing))
    for name in missing[:10]:
        print("    missing wrapper: " + name)

    inits = services_src.count("pub fn init(")
    check(inits == len(services), "every service has an init() binder (%d/%d)" % (inits, len(services)))

    # Reproducibility: snapshot the outputs, regenerate, and diff.
    import shutil

    with tempfile.TemporaryDirectory() as tmp:
        for name in ("catalog.zig", "services.zig"):
            shutil.copy(
                os.path.join(ZIG_DIR, "src", "generated", name),
                os.path.join(tmp, name),
            )
        gen = os.path.join(ZIG_DIR, "tools", "generate.py")
        proc = subprocess.run(
            [sys.executable, gen], capture_output=True, text=True, cwd=ZIG_DIR,
        )
        if proc.returncode != 0:
            check(False, "generate.py runs cleanly: " + proc.stderr.strip()[-500:])
        else:
            for name in ("catalog.zig", "services.zig"):
                before = read(os.path.join(tmp, name))
                after = read(os.path.join(ZIG_DIR, "src", "generated", name))
                check(
                    before == after,
                    "regeneration of %s is reproducible (byte-identical)" % name,
                )

    print()
    if failures:
        print("%d FAILURE(S)" % len(failures))
        return 1
    print("smoke: all checks passed (%d services, %d methods)" % (len(services), len(methods)))
    return 0


if __name__ == "__main__":
    sys.exit(main())

#!/usr/bin/env python3
"""Regenerate the Nix catalog from the compiler-validated RPC catalog.

Source of truth: sdk/catalog/rpcs.json (itself generated from the protobuf
FileDescriptorSet via sdk/ir/generate.py). This script never parses .proto
text; it only reshapes the validated catalog into Nix data.

Usage:
    python3 tools/generate-nix.py [--check]

--check exits non-zero when the committed generated files drift from the
catalog instead of rewriting them.
"""

import json
import sys
from pathlib import Path

HERE = Path(__file__).resolve().parent
NIX_DIR = HERE.parent
CATALOG = NIX_DIR.parent / "catalog" / "rpcs.json"
OUT_RPCS = NIX_DIR / "generated" / "rpcs.nix"
OUT_SHA = NIX_DIR / "generated" / "descriptor-sha.nix"


def nix_str(value):
    """Render a Nix double-quoted string literal with correct escaping."""
    if not isinstance(value, str):
        raise TypeError(f"expected str, got {type(value).__name__}")
    return (
        '"'
        + value.replace("\\", "\\\\").replace('"', '\\"').replace("${", "\\${")
        + '"'
    )


def nix_bool(value):
    return "true" if value else "false"


METHOD_KEYS = (
    "camelName",
    "fullName",
    "path",
    "kind",
    "clientStreaming",
    "serverStreaming",
    "requestType",
    "responseType",
    "deprecated",
)


def render_method(method):
    lines = []
    lines.append(f"      {nix_str(method['name'])} = {{")
    lines.append(f"        camelName = {nix_str(method['camelName'])};")
    lines.append(f"        fullName = {nix_str(method['fullName'])};")
    lines.append(f"        path = {nix_str(method['path'])};")
    lines.append(f"        kind = {nix_str(method['kind'])};")
    lines.append(f"        clientStreaming = {nix_bool(method['clientStreaming'])};")
    lines.append(f"        serverStreaming = {nix_bool(method['serverStreaming'])};")
    lines.append(f"        requestType = {nix_str(method['requestType'])};")
    lines.append(f"        responseType = {nix_str(method['responseType'])};")
    lines.append(f"        deprecated = {nix_bool(method.get('deprecated', False))};")
    lines.append("      };")
    return "\n".join(lines)


def render_service(service):
    lines = []
    lines.append(f"  {nix_str(service['name'])} = {{")
    lines.append(f"    domain = {nix_str(service['domain'])};")
    lines.append(f"    version = {nix_str(service['version'])};")
    lines.append("    methods = {")
    for method in sorted(service["methods"], key=lambda m: m["name"]):
        for key in ("name",) + METHOD_KEYS:
            if key not in method:
                raise ValueError(f"method entry missing key {key}: {method}")
        lines.append(render_method(method))
    lines.append("    };")
    lines.append("  };")
    return "\n".join(lines)


def render_rpcs(catalog):
    lines = []
    lines.append("# Generated from sdk/catalog/rpcs.json — DO NOT EDIT BY HAND.")
    lines.append("# Regenerate with: python3 tools/generate-nix.py")
    lines.append(f"# descriptorSha256: {catalog['descriptorSha256']}")
    lines.append("{")
    lines.append(f"  descriptorSha256 = {nix_str(catalog['descriptorSha256'])};")
    lines.append(f"  serviceCount = {catalog['serviceCount']};")
    lines.append(f"  methodCount = {catalog['methodCount']};")
    lines.append("  services = {")
    for service in sorted(catalog["services"], key=lambda s: s["name"]):
        lines.append(render_service(service))
    lines.append("  };")
    lines.append("}")
    return "\n".join(lines) + "\n"


def render_sha(catalog):
    return (
        "# Generated from sdk/catalog/rpcs.json — DO NOT EDIT BY HAND.\n"
        "# Regenerate with: python3 tools/generate-nix.py\n"
        "{\n"
        f"  descriptorSha256 = {nix_str(catalog['descriptorSha256'])};\n"
        f"  serviceCount = {catalog['serviceCount']};\n"
        f"  methodCount = {catalog['methodCount']};\n"
        "}\n"
    )


def main():
    check = "--check" in sys.argv
    with open(CATALOG, "r", encoding="utf-8") as handle:
        catalog = json.load(handle)
    actual = len(catalog["services"])
    methods = sum(len(s["methods"]) for s in catalog["services"])
    assert actual == catalog["serviceCount"], "catalog serviceCount mismatch"
    assert methods == catalog["methodCount"], "catalog methodCount mismatch"
    rpcs_text = render_rpcs(catalog)
    sha_text = render_sha(catalog)
    if check:
        ok = True
        for path, text in ((OUT_RPCS, rpcs_text), (OUT_SHA, sha_text)):
            current = path.read_text(encoding="utf-8") if path.exists() else None
            if current != text:
                print(f"drift: {path.relative_to(NIX_DIR)} is out of date", flush=True)
                ok = False
        if not ok:
            print("run: python3 tools/generate-nix.py", flush=True)
            return 1
        print(
            f"ok: {catalog['serviceCount']} services / "
            f"{catalog['methodCount']} methods match the catalog"
        )
        return 0
    OUT_RPCS.parent.mkdir(parents=True, exist_ok=True)
    OUT_RPCS.write_text(rpcs_text, encoding="utf-8")
    OUT_SHA.write_text(sha_text, encoding="utf-8")
    print(f"wrote {OUT_RPCS.relative_to(NIX_DIR)}")
    print(f"wrote {OUT_SHA.relative_to(NIX_DIR)}")
    print(
        f"services={catalog['serviceCount']} methods={catalog['methodCount']} "
        f"sha={catalog['descriptorSha256'][:16]}…"
    )
    return 0


if __name__ == "__main__":
    raise SystemExit(main())

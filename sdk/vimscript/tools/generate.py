#!/usr/bin/env python3
"""Generate Vim script catalog data from the compiler-validated RPC catalog.

Reads ``sdk/catalog/rpcs.json`` (itself generated from the protobuf
``FileDescriptorSet`` by ``sdk/ir/generate.py``) and writes
``sdk/vimscript/generated/catalog.vim``, a Vim script file that populates
the ``g:tokuly_catalog`` dictionary with every service and RPC.

Never parse ``.proto`` text here; the catalog is the source of truth.

Usage:
    python3 tools/generate.py [--check]

``--check`` exits non-zero when the generated file is out of date.
"""
from __future__ import annotations

import argparse
import json
import sys
from pathlib import Path

HERE = Path(__file__).resolve()
VIMSCRIPT_DIR = HERE.parents[1]
SDK_DIR = HERE.parents[2]
RPCS_JSON = SDK_DIR / "catalog" / "rpcs.json"
OUTPUT = VIMSCRIPT_DIR / "generated" / "catalog.vim"


def vim_single_quote(value: str) -> str:
    """Render a Vim single-quoted string literal ('' escapes ')."""
    return "'" + value.replace("'", "''") + "'"


def generate() -> str:
    document = json.loads(RPCS_JSON.read_text(encoding="utf-8"))
    lines = [
        '" GENERATED FILE - do not edit by hand.',
        '" Source: sdk/catalog/rpcs.json (from protobuf FileDescriptorSet).',
        '" Regenerate with: python3 tools/generate.py (run inside sdk/vimscript/).',
        '" descriptor-sha256: ' + document["descriptorSha256"],
        '" services: %d, methods: %d'
        % (document["serviceCount"], document["methodCount"]),
        "let g:tokuly_catalog = {}",
        "let g:tokuly_catalog_version = %d" % document["version"],
        "let g:tokuly_descriptor_sha256 = %s"
        % vim_single_quote(document["descriptorSha256"]),
        "let g:tokuly_service_count = %d" % document["serviceCount"],
        "let g:tokuly_method_count = %d" % document["methodCount"],
    ]
    for service in document["services"]:
        svc = service["name"]
        lines.append("let g:tokuly_catalog[%s] = {}" % vim_single_quote(svc))
        for method in service["methods"]:
            lines.append(
                "let g:tokuly_catalog[%s][%s] = %s"
                % (
                    vim_single_quote(svc),
                    vim_single_quote(method["name"]),
                    "{'path': %s, 'kind': %s, 'request': %s, 'response': %s}"
                    % (
                        vim_single_quote(method["path"]),
                        vim_single_quote(method["kind"]),
                        vim_single_quote(method["requestType"]),
                        vim_single_quote(method["responseType"]),
                    ),
                )
            )
    lines.append("")
    return "\n".join(lines) + "\n"


def main() -> int:
    parser = argparse.ArgumentParser()
    parser.add_argument("--check", action="store_true")
    args = parser.parse_args()
    text = generate()
    if args.check:
        current = OUTPUT.read_text(encoding="utf-8") if OUTPUT.exists() else ""
        if current != text:
            print("generated/catalog.vim is out of date; run python3 tools/generate.py")
            return 1
        print("generated/catalog.vim is up to date")
        return 0
    OUTPUT.write_text(text, encoding="utf-8")
    print("wrote %s" % OUTPUT)
    return 0


if __name__ == "__main__":
    sys.exit(main())

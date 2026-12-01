#!/usr/bin/env python3
"""Generate COBOL SDK artifacts from compiler-validated protobuf descriptors.

Reads (never regex-parses any .proto text):
  sdk/catalog/rpcs.json   - full service/RPC catalog (from FileDescriptorSet)
  sdk/ir/api.json         - language-neutral IR (descriptor hash, counts)

Writes (inside sdk/cobol/generated only):
  TOKULY-SERVICES.cpy     - RPC dispatch table + service constants (COBOL copybook)
  tokuly-catalog.json     - compact catalog consumed by bin/tokuly-cobol
  GENERATION.txt          - provenance record (sha, counts, command)

Usage:
  python3 sdk/cobol/tools/generate_cobol.py [--check]
"""

import argparse
import hashlib
import json
import os
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
SDK_COBOL = os.path.dirname(HERE)
SDK_DIR = os.path.dirname(SDK_COBOL)
CATALOG_PATH = os.path.join(SDK_DIR, "catalog", "rpcs.json")
IR_PATH = os.path.join(SDK_DIR, "ir", "api.json")
OUT_DIR = os.path.join(SDK_COBOL, "generated")


def load_inputs():
    with open(CATALOG_PATH, "r", encoding="utf-8") as fh:
        catalog = json.load(fh)
    with open(IR_PATH, "r", encoding="utf-8") as fh:
        ir = json.load(fh)
    return catalog, ir


def verify(catalog, ir):
    assert catalog["descriptorSha256"] == ir["descriptorSha256"], (
        "catalog sha %s != ir sha %s"
        % (catalog["descriptorSha256"], ir["descriptorSha256"])
    )
    services = catalog["services"]
    rpc_total = sum(len(s["methods"]) for s in services)
    assert catalog["serviceCount"] == len(services), "serviceCount drift"
    assert catalog["methodCount"] == rpc_total, "methodCount drift"
    return services, rpc_total


def cobol_escape(text):
    # COBOL string literal: double internal quotes.
    return text.replace('"', '""')


def render_copybook(services, sha, unary_count, stream_count):
    rpc_total = sum(len(s["methods"]) for s in services)
    svc_width = max(len(s["name"]) for s in services)
    mth_width = max(len(m["name"]) for s in services for m in s["methods"])
    path_width = max(len(m["path"]) for s in services for m in s["methods"])
    flat_width = svc_width + 1 + mth_width + 1 + path_width + 1 + 16

    lines = []
    lines.append("      *> ****************************************************")
    lines.append("      *> TOKULY-SERVICES.cpy -- GENERATED FILE. DO NOT EDIT.")
    lines.append("      *>")
    lines.append("      *> Generated from compiler-validated descriptors via")
    lines.append("      *>   sdk/catalog/rpcs.json (NOT from .proto text).")
    lines.append("      *> Generator : sdk/cobol/tools/generate_cobol.py")
    lines.append("      *> Descriptor: %s" % sha)
    lines.append("      *> Services  : %d" % len(services))
    lines.append("      *> RPCs      : %d (unary %d, server-streaming %d)"
                 % (rpc_total, unary_count, stream_count))
    lines.append("      *>")
    lines.append("      *> Full API coverage: every RPC of every service has")
    lines.append("      *> one table row. Use TOKULY-LOOKUP to resolve a")
    lines.append("      *> (service, method) pair to its Connect path/kind.")
    lines.append("      *> ****************************************************")
    lines.append("       01 TOKULY-SERVICE-COUNT    PIC 9(4) VALUE %d."
                 % len(services))
    lines.append("       01 TOKULY-RPC-COUNT        PIC 9(4) VALUE %d."
                 % rpc_total)
    lines.append("       01 TOKULY-UNARY-COUNT      PIC 9(4) VALUE %d."
                 % unary_count)
    lines.append("       01 TOKULY-STREAM-COUNT     PIC 9(4) VALUE %d."
                 % stream_count)
    lines.append("      *> Service name constants (numbered: COBOL words stay")
    lines.append("      *> short and portable across compilers).")
    for i, svc in enumerate(services, 1):
        lines.append("      *>   %s" % svc["name"])
        lines.append('       01 TOKULY-SVC-%03d           PIC X(%d) VALUE "%s".'
                     % (i, svc_width, cobol_escape(svc["name"])))
    lines.append("      *> Flat dispatch rows: SERVICE|METHOD|PATH|KIND")
    lines.append("       01 TOKULY-RPC-RAW.")
    for svc in services:
        for m in svc["methods"]:
            row = "%s|%s|%s|%-16s" % (
                svc["name"].ljust(svc_width),
                m["name"].ljust(mth_width),
                m["path"].ljust(path_width),
                m["kind"],
            )
            assert len(row) == flat_width, (len(row), flat_width)
            lines.append('          05 FILLER PIC X(%d) VALUE "%s".'
                         % (flat_width, cobol_escape(row)))
    lines.append("       01 TOKULY-RPC-TABLE REDEFINES TOKULY-RPC-RAW.")
    lines.append("          05 TOKULY-RPC-ENTRY OCCURS %d TIMES" % rpc_total)
    lines.append("             INDEXED BY TOKULY-RPC-IDX.")
    lines.append("             10 TOKULY-ROW-SERVICE  PIC X(%d)." % svc_width)
    lines.append("             10 FILLER              PIC X(1).")
    lines.append("             10 TOKULY-ROW-METHOD   PIC X(%d)." % mth_width)
    lines.append("             10 FILLER              PIC X(1).")
    lines.append("             10 TOKULY-ROW-PATH     PIC X(%d)." % path_width)
    lines.append("             10 FILLER              PIC X(1).")
    lines.append("             10 TOKULY-ROW-KIND     PIC X(16).")
    return "\n".join(lines) + "\n", flat_width, svc_width, mth_width, path_width


def render_compact_catalog(services, sha):
    out = {
        "generatedBy": "sdk/cobol/tools/generate_cobol.py",
        "descriptorSha256": sha,
        "serviceCount": len(services),
        "methodCount": sum(len(s["methods"]) for s in services),
        "services": [
            {
                "name": s["name"],
                "methods": [
                    {
                        "name": m["name"],
                        "path": m["path"],
                        "kind": m["kind"],
                        "requestType": m["requestType"],
                        "responseType": m["responseType"],
                    }
                    for m in s["methods"]
                ],
            }
            for s in services
        ],
    }
    return json.dumps(out, indent=1, ensure_ascii=False) + "\n"


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("--check", action="store_true",
                        help="verify generated files are up to date")
    args = parser.parse_args()

    catalog, ir = load_inputs()
    services, rpc_total = verify(catalog, ir)
    sha = catalog["descriptorSha256"]
    unary_count = sum(1 for s in services for m in s["methods"]
                      if m["kind"] == "unary")
    stream_count = rpc_total - unary_count

    copybook, flat_w, svc_w, mth_w, path_w = render_copybook(
        services, sha, unary_count, stream_count)
    compact = render_compact_catalog(services, sha)
    provenance = (
        "generator=sdk/cobol/tools/generate_cobol.py\n"
        "descriptorSha256=%s\n"
        "services=%d\n"
        "rpcs=%d\n"
        "unary=%d\n"
        "server_streaming=%d\n"
        "copybook_widths=flat=%d service=%d method=%d path=%d\n"
        "copybook_sha256=%s\n"
        "catalog_sha256=%s\n"
        % (sha, len(services), rpc_total, unary_count, stream_count,
           flat_w, svc_w, mth_w, path_w,
           hashlib.sha256(copybook.encode("utf-8")).hexdigest(),
           hashlib.sha256(compact.encode("utf-8")).hexdigest())
    )

    targets = {
        "TOKULY-SERVICES.cpy": copybook,
        "tokuly-catalog.json": compact,
        "GENERATION.txt": provenance,
    }
    if args.check:
        failed = False
        for name, content in targets.items():
            path = os.path.join(OUT_DIR, name)
            try:
                with open(path, "r", encoding="utf-8") as fh:
                    current = fh.read()
            except FileNotFoundError:
                current = None
            if current != content:
                print("DRIFT: generated/%s is stale (run generate_cobol.py)"
                      % name)
                failed = True
        if failed:
            return 1
        print("OK: generated files match catalog %s (%d services, %d RPCs)"
              % (sha[:12], len(services), rpc_total))
        return 0

    os.makedirs(OUT_DIR, exist_ok=True)
    for name, content in targets.items():
        with open(os.path.join(OUT_DIR, name), "w", encoding="utf-8",
                  newline="\n") as fh:
            fh.write(content)
    print("generated %d services / %d RPCs (unary %d, streaming %d) sha=%s"
          % (len(services), rpc_total, unary_count, stream_count, sha[:12]))
    return 0


if __name__ == "__main__":
    sys.exit(main())

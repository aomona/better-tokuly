#!/usr/bin/env python3
"""Offline smoke test for the Tokuly R SDK (no R runtime required).

Validates that the generated artifacts are consistent with the protobuf
FileDescriptorSet-derived sources (`sdk/ir/api.json`, `sdk/catalog/rpcs.json`)
and that the hand-written R package is structurally complete:

- registry covers every service / RPC with exact Connect paths,
- constructor and member names are valid, unique R identifiers,
- every RPC request/response type resolves in the bundled IR metadata,
- descriptor SHA matches across catalog, IR and the generated R file,
- package skeleton (DESCRIPTION/NAMESPACE/README/tests/example) is present.

Expected counts are read from the catalog itself, so this test never goes
stale when the API surface grows; it fails only on real drift.

Usage:
    python3 tools/smoke_test.py
"""

import json
import re
import sys
from pathlib import Path

HERE = Path(__file__).resolve().parent
SDK_R = HERE.parent
SDK = SDK_R.parent

failures = []


def check(cond, message):
    print(("ok  " if cond else "FAIL") + " - " + message)
    if not cond:
        failures.append(message)


def read_text(path):
    return Path(path).read_text(encoding="utf-8")


def main():
    catalog = json.loads((SDK / "catalog" / "rpcs.json").read_text())
    api = json.loads((SDK / "ir" / "api.json").read_text())
    ir = json.loads((SDK_R / "inst" / "tokuly" / "ir.json").read_text())
    gen = read_text(SDK_R / "R" / "generated_services.R")

    check(catalog["descriptorSha256"] == api["descriptorSha256"],
          "catalog and api.json share the descriptor hash")
    check(ir["sha"] == catalog["descriptorSha256"],
          "bundled inst/tokuly/ir.json matches the descriptor hash")
    m = re.search(r'TOKULY_DESCRIPTOR_SHA <- "([0-9a-f]{64})"', gen)
    check(bool(m) and m.group(1) == catalog["descriptorSha256"],
          "generated R registry carries the descriptor hash")

    expected_services = catalog["serviceCount"]
    expected_methods = catalog["methodCount"]
    check(expected_services == len(catalog["services"]),
          "catalog serviceCount matches its service list")
    check(expected_methods == sum(len(s["methods"]) for s in catalog["services"]),
          "catalog methodCount matches its method lists")
    expected_streaming = sum(
        1 for s in catalog["services"] for mth in s["methods"]
        if mth["kind"] != "unary")

    check(len(catalog["services"]) == expected_services,
          f"catalog has {expected_services} services")
    check(expected_methods > 0, "catalog is non-empty")

    paths = re.findall(r'path = "(/[A-Za-z0-9._]+/[A-Za-z0-9_]+)"', gen)
    check(len(paths) == expected_methods,
          f"generated registry has {expected_methods} paths ({len(paths)})")

    kinds = re.findall(r'kind = "(unary|server_streaming)"', gen)
    check(len(kinds) == expected_methods, "every RPC declares its kind")
    check(kinds.count("server_streaming") == expected_streaming,
          f"{expected_streaming} server-streaming RPCs "
          f"({kinds.count('server_streaming')})")

    ctors = re.findall(r'(\w+) <- function\(client\) tokuly_service\(', gen)
    check(len(ctors) == expected_services,
          f"{expected_services} service constructors ({len(ctors)})")
    check(len(set(ctors)) == expected_services, "constructor names are unique")
    check(all(re.match(r"^[a-z][a-z0-9_]*$", c) for c in ctors),
          "constructor names are valid R identifiers")

    members = re.findall(r'r_name = "([a-z][a-z0-9_]*)"', gen)
    check(len(members) == expected_methods, "every RPC has an R member name")
    for service in catalog["services"]:
        svc_block = f'"{service["name"]}" = list('
        check(svc_block in gen, f"service present: {service['name']}")
        for method in service["methods"]:
            check(f'"{method["name"]}" = list(' in gen,
                  f"rpc present: {method['fullName']}")
            check(method["path"] in paths, f"path present: {method['path']}")
            # Request/response types must resolve in the bundled IR metadata
            # (or be a natively handled well-known type).
            for t in (method["requestType"], method["responseType"]):
                ok = (t in ir["messages"] or t in ir["enums"] or
                      t.startswith("google.protobuf."))
                check(ok, f"type resolves: {t}")
                if not ok:
                    break
            else:
                continue
            break

    # Package skeleton.
    for rel in ["DESCRIPTION", "NAMESPACE", "LICENSE", "README.md",
                "R/client.R", "R/errors.R", "R/protojson.R", "R/transport.R",
                "R/streaming.R", "R/ir.R", "R/utils.R",
                "R/generated_services.R",
                "inst/tokuly/ir.json", "tools/generate.py",
                "tools/smoke_test.py",
                "tests/testthat.R",
                "tests/testthat/helper-contract.R",
                "tests/testthat/test-contract.R",
                "tests/testthat/test-protojson.R",
                "tests/testthat/test-streaming.R",
                "tests/testthat/test-coverage.R",
                "examples/basic.R"]:
        check((SDK_R / rel).exists(), f"file present: {rel}")

    desc = read_text(SDK_R / "DESCRIPTION")
    check("Package: tokuly" in desc, "DESCRIPTION names the package")
    readme = read_text(SDK_R / "README.md")
    for needle in ["Tier 2", "RProtoBuf", "x-tokuly-error",
                   "testthat", "generate.py"]:
        check(needle in readme, f"README mentions {needle}")

    print(f"\n{len(failures)} failures")
    return 1 if failures else 0


if __name__ == "__main__":
    sys.exit(main())

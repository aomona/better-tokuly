#!/usr/bin/env python3
"""Regenerate fish SDK service/method coverage from compiler-validated IR.

Source of truth: sdk/catalog/rpcs.json (generated from FileDescriptorSet by
sdk/ir/generate.py) — never .proto text. Reproducible: sorted output, no
timestamps, header records descriptor hash + counts.

Usage:
    python3 tools/generate.py [--check]

Outputs:
    generated/services.fish  service path constants + lookup tables
    generated/methods.fish   one thin wrapper per RPC
    generated/manifest.json  descriptor hash + counts
"""
import json
import re
import sys
from pathlib import Path

HERE = Path(__file__).resolve().parent
FISH_DIR = HERE.parent
REPO = FISH_DIR.parent.parent
CATALOG = REPO / "sdk" / "catalog" / "rpcs.json"


def kebab(name: str) -> str:
    out = re.sub(r"(?<=[a-z0-9])([A-Z])", r"-\1", name)
    out = re.sub(r"(?<=[A-Z])([A-Z][a-z])", r"-\1", out)
    return out.lower().replace("_", "-")


def service_kebab(service: str) -> str:
    # tokuly.identity.v1.AuthService -> identity-v1-auth-service
    parts = [kebab(p) for p in service.split(".")]
    if parts and parts[0] == "tokuly":
        parts = parts[1:]
    slug = "-".join(parts)
    return re.sub(r"-+", "-", slug)


def wrapper_name(service: str, method: str) -> str:
    # tokuly.identity.v1.AuthService + GetAuthCapabilities
    # -> tokuly-identity-v1-auth-service-get-auth-capabilities
    return f"tokuly-{service_kebab(service)}-{kebab(method)}"


def main() -> int:
    check = "--check" in sys.argv
    catalog = json.loads(CATALOG.read_text(encoding="utf-8"))
    services = sorted(catalog["services"], key=lambda s: s["name"])
    sha = catalog["descriptorSha256"]
    total = sum(len(s["methods"]) for s in services)
    unary = sum(1 for s in services for m in s["methods"] if m["kind"] == "unary")
    stream = total - unary

    header = (
        "# GENERATED — do not edit by hand.\n"
        f"# Source: sdk/catalog/rpcs.json (descriptor sha256 {sha}).\n"
        f"# Regenerate: python3 tools/generate.py (services={len(services)} methods={total}).\n"
    )

    # ---- services.fish: constants + kind/path lookup ----
    lines = [header]
    lines.append("# Service Connect paths. Usage: echo $TOKULY_SVC_<...> (see manifest for names).")
    lines.append("function __tokuly_service_path --argument-names service")
    lines.append("    switch $service")
    for svc in services:
        name = svc["name"]
        lines.append(f"        case {name}")
        lines.append(f"            echo '/{name}'")
    lines.append("        case '*'")
    lines.append("            return 1")
    lines.append("    end")
    lines.append("end")
    lines.append("")
    lines.append("function __tokuly_method_kind --argument-names service method")
    lines.append("    switch \"$service/$method\"")
    for svc in services:
        for m in sorted(svc["methods"], key=lambda x: x["name"]):
            lines.append(f"        case \"{svc['name']}/{m['name']}\"")
            lines.append(f"            echo {m['kind']}")
    lines.append("        case '*'")
    lines.append("            return 1")
    lines.append("    end")
    lines.append("end")
    lines.append("")
    lines.append("# Number of known RPCs (unary + server-streaming).")
    lines.append("function tokuly-service-count")
    lines.append(f"    echo {total}")
    lines.append("end")
    lines.append("")
    lines.append("function tokuly-list-services")
    for svc in services:
        lines.append(f"    echo {svc['name']}")
    lines.append("end")
    lines.append("")
    lines.append("function tokuly-list-methods --argument-names service")
    lines.append("    switch $service")
    for svc in services:
        methods = " ".join(m["name"] for m in sorted(svc["methods"], key=lambda x: x["name"]))
        lines.append(f"        case {svc['name']}")
        lines.append(f"            for m in {methods}; echo $m; end")
    lines.append("        case '*'")
    lines.append("            return 1")
    lines.append("    end")
    lines.append("end")
    services_fish = "\n".join(lines) + "\n"

    # ---- methods.fish: one wrapper per RPC ----
    mlines = [header]
    mlines.append("# Thin wrappers: tokuly-<service-kebab>-<method-kebab> [--body JSON] [flags...].")
    mlines.append("# Unary wrappers call tokuly-rpc; server-streaming wrappers call tokuly-rpc-stream.")
    mlines.append("# Full Service/Method names are embedded so users never hand-write them.")
    seen = set()
    for svc in services:
        for m in sorted(svc["methods"], key=lambda x: x["name"]):
            w = wrapper_name(svc["name"], m["name"])
            assert w not in seen, f"wrapper collision: {w}"
            seen.add(w)
            fn = "tokuly-rpc" if m["kind"] == "unary" else "tokuly-rpc-stream"
            mlines.append(f"function {w} --description '{svc['name']}/{m['name']} ({m['kind']})'")
            mlines.append(f"    {fn} {svc['name']} {m['name']} $argv")
            mlines.append("end")
    methods_fish = "\n".join(mlines) + "\n"

    manifest = {
        "generator": "sdk/fish/tools/generate.py",
        "source": "sdk/catalog/rpcs.json",
        "descriptorSha256": sha,
        "serviceCount": len(services),
        "methodCount": total,
        "unaryCount": unary,
        "serverStreamingCount": stream,
        "wrapperPrefix": "tokuly-",
        "transport": "Connect JSON over curl; protoJSON passed through opaquely (Tier 3)",
    }
    manifest_json = json.dumps(manifest, indent=2, sort_keys=True) + "\n"

    if check:
        ok = True
        for path, content in [
            (FISH_DIR / "generated" / "services.fish", services_fish),
            (FISH_DIR / "generated" / "methods.fish", methods_fish),
            (FISH_DIR / "generated" / "manifest.json", manifest_json),
        ]:
            if not path.exists() or path.read_text(encoding="utf-8") != content:
                print(f"drift: {path.relative_to(REPO)}", file=sys.stderr)
                ok = False
        return 0 if ok else 1

    (FISH_DIR / "generated" / "services.fish").write_text(services_fish, encoding="utf-8")
    (FISH_DIR / "generated" / "methods.fish").write_text(methods_fish, encoding="utf-8")
    (FISH_DIR / "generated" / "manifest.json").write_text(manifest_json, encoding="utf-8")
    print(f"services={len(services)} methods={total} (unary={unary} server_streaming={stream}) sha={sha[:12]}")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())

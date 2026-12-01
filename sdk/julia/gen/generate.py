#!/usr/bin/env python3
"""Regenerate the Julia SDK's service coverage from compiler-validated IR.

Reads (never regex-parses .proto text):
  sdk/catalog/rpcs.json   machine-readable service/RPC catalog
  sdk/ir/api.json          language-neutral descriptor IR

Writes:
  sdk/julia/src/Generated.jl     one submodule per service, one function per RPC
  sdk/julia/src/ir_compact.json  compact message/enum index for validation

Usage:
  python3 gen/generate.py
"""
import json
import re
import sys
from pathlib import Path

HERE = Path(__file__).resolve().parent
SDK = HERE.parent
CATALOG = SDK.parent / "catalog" / "rpcs.json"
API = SDK.parent / "ir" / "api.json"
OUT_JL = SDK / "src" / "Generated.jl"
OUT_INDEX = SDK / "src" / "ir_compact.json"

JULIA_KEYWORDS = {
    "baremodule", "begin", "break", "catch", "const", "continue", "do", "else",
    "elseif", "end", "export", "false", "finally", "for", "function", "global",
    "if", "import", "in", "isa", "let", "local", "macro", "module", "mutable",
    "new", "outer", "primitive", "quote", "return", "struct", "true", "try",
    "type", "using", "where", "while",
}


def snake(name: str) -> str:
    s = re.sub(r"(?<!^)(?=[A-Z])", "_", name).lower()
    s = re.sub(r"[^0-9a-z_]", "_", s)
    if re.match(r"^[0-9]", s):
        s = "_" + s
    return s


def jl_ident(name: str) -> str:
    if name in JULIA_KEYWORDS:
        return name + "_"
    return name


def main() -> None:
    catalog = json.loads(CATALOG.read_text())
    api = json.loads(API.read_text())

    assert catalog["descriptorSha256"] == api["descriptorSha256"], (
        "catalog and IR descriptor hashes disagree: "
        f"{catalog['descriptorSha256']} vs {api['descriptorSha256']}"
    )
    sha = catalog["descriptorSha256"]

    services = catalog["services"]
    total_rpcs = sum(len(s["methods"]) for s in services)
    streaming = [m for s in services for m in s["methods"] if m["kind"] != "unary"]
    print(f"services={len(services)} rpcs={total_rpcs} "
          f"streaming={len(streaming)} sha={sha[:12]}")

    # Service module names must be unique: they become Julia module names.
    # Two packages can share a short name (e.g. ClipService), so qualify
    # modules by domain + version: AdminV1_AnnouncementService.
    def modname(s: dict) -> str:
        dom = "".join(p.capitalize() for p in s["domain"].split("_"))
        ver = s["version"].capitalize()
        return f"{dom}{ver}_{s['name'].split('.')[-1]}"

    seen: dict[str, str] = {}
    modnames: dict[str, str] = {}
    for s in services:
        full = s["name"]
        mod = modname(s)
        modnames[full] = mod
        if mod in seen:
            raise SystemExit(
                f"duplicate service module name {mod}: "
                f"{seen[mod]} vs {full}")
        seen[mod] = full

    # --- compact validation index -------------------------------------
    messages = api["messages"]
    enums = api["enums"]
    index = {"descriptorSha256": sha, "messages": {}, "enums": {}}
    for full, m in messages.items():
        fields = [
            [f["jsonName"], f["kind"], f["cardinality"],
             f.get("typeName", ""), f.get("oneofIndex", -1)]
            for f in m.get("fields", [])
        ]
        entry = {"fields": fields}
        real_oneofs = [o for o in m.get("oneofs", []) if not o.startswith("_")]
        if real_oneofs:
            entry["oneofs"] = real_oneofs
        # oneof membership per field is positional: field order -> oneofIndex
        index["messages"][full] = entry
    for full, e in enums.items():
        index["enums"][full] = {v["name"]: v["number"] for v in e["values"]}
    OUT_INDEX.write_text(json.dumps(index, separators=(",", ":"),
                                    ensure_ascii=False))
    print(f"wrote {OUT_INDEX} ({OUT_INDEX.stat().st_size} bytes)")

    # --- Generated.jl ---------------------------------------------------
    lines: list[str] = []
    push = lines.append
    push("# GENERATED from sdk/catalog/rpcs.json + sdk/ir/api.json — DO NOT EDIT.")
    push(f"# descriptorSha256 = {sha}")
    push("# Regenerate with:  python3 gen/generate.py")
    push("")
    push("module Services")
    push("")
    push("using ..Tokuly: TokulyClient, unary_call, stream_call")
    push("")
    push("const SERVICE_NAMES = String[")
    for s in services:
        push(f'    "{s["name"]}",')
    push("]")
    push("")
    for s in services:
        full = s["name"]
        short = full.split(".")[-1]
        mod = modnames[full]
        push(f"module {mod} # {short} ({full})")
        push("using ...Tokuly: TokulyClient, unary_call, stream_call")
        push(f'const SERVICE_NAME = "{full}"')
        push("const METHODS = Dict{String,Dict{String,Any}}(")
        used: dict[str, str] = {}
        for m in s["methods"]:
            fname = jl_ident(snake(m["name"]))
            if fname in used:
                raise SystemExit(f"duplicate rpc function {fname} in {full}")
            used[fname] = m["name"]
            req = m["requestType"]
            res = m["responseType"]
            kind = m["kind"]
            push(f'    "{m["name"]}" => Dict{{String,Any}}('
                 f'"method"=>"{m["name"]}", "camelName"=>"{m["camelName"]}", '
                 f'"path"=>"{m["path"]}", "kind"=>"{kind}", '
                 f'"requestType"=>"{req}", "responseType"=>"{res}"),')
        push(")")
        push("")
        for m in s["methods"]:
            fname = jl_ident(snake(m["name"]))
            req = m["requestType"]
            res = m["responseType"]
            kind = m["kind"]
            push(f'"""\n    {fname}(client, body=Dict{{String,Any}}(); kwargs...)\n\n'
                 f'Call `{full}/{m["name"]}` ({kind}).\n'
                 f"Request type: `{req}`. Response type: `{res}`.\n"
                 f'Body is a protoJSON `AbstractDict` with lowerCamelCase keys.\n'
                 f'Server-streaming RPCs return a `TokulyStream` (iterate or `collect` it).\n""\"')
            if kind == "unary":
                push(f"function {fname}(client::TokulyClient, "
                     "body::AbstractDict=Dict{String,Any}(); kwargs...)")
                push(f'    return unary_call(client, SERVICE_NAME, "{m["name"]}", '
                     "body; kwargs...)")
                push("end")
            else:
                push(f"function {fname}(client::TokulyClient, "
                     "body::AbstractDict=Dict{String,Any}(); kwargs...)")
                push(f'    return stream_call(client, SERVICE_NAME, "{m["name"]}", '
                     "body; kwargs...)")
                push("end")
            push("")
        push(f"end # module {mod}")
        push("")

    push("end # module Services")

    text = "\n".join(lines)
    OUT_JL.write_text(text + "\n")
    print(f"wrote {OUT_JL} ({OUT_JL.stat().st_size} bytes, "
          f"{len(services)} services, {total_rpcs} rpcs)")


if __name__ == "__main__":
    sys.exit(main())

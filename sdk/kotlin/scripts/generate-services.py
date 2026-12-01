#!/usr/bin/env python3
"""Generate typed Kotlin service clients from the Tokuly RPC catalog.

Source of truth: sdk/catalog/rpcs.json + sdk/ir/api.json (both derived from the
compiler-validated FileDescriptorSet in sdk/ir/descriptors.bin). This script
never parses .proto text.

Java type mapping: message full names come from the IR; the protobuf Java outer
class per .proto file is discovered by scanning the protoc --java_out tree (one
public outer class per file, mirroring directory layout), so renames such as
video.proto -> VideoOuterClass are picked up automatically. Every generated
reference is verified against the actual generated sources.

Usage:
    python3 scripts/generate-services.py \
        --rpcs ../../catalog/rpcs.json \
        --api ../../ir/api.json \
        --proto-out <protoc java_out dir> \
        --out <kotlin source root>
    (defaults assume the script lives in sdk/kotlin/scripts/)
"""
from __future__ import annotations

import argparse
import json
import sys
from collections import Counter
from pathlib import Path

KOTLIN_KEYWORDS = {
    "as", "break", "class", "continue", "do", "else", "false", "for", "fun",
    "if", "in", "interface", "is", "null", "object", "package", "return",
    "super", "this", "throw", "true", "try", "typealias", "typeof", "val",
    "var", "when", "while",
}

HEADER = """// Generated from sdk/catalog/rpcs.json (descriptor sha256: {sha}).
// DO NOT EDIT: regenerate with `python3 scripts/generate-services.py`.
"""


def kotlin_name(name: str) -> str:
    return f"`{name}`" if name in KOTLIN_KEYWORDS else name


def outer_classes(proto_out: Path, files: dict) -> dict[str, str]:
    """Map proto file path -> Java outer class simple name."""
    mapping: dict[str, str] = {}
    for proto_file in files:
        if proto_file.startswith("google/protobuf/") or proto_file.startswith("buf/validate/"):
            continue
        directory = proto_out / Path(proto_file).parent
        candidates = sorted(p for p in directory.glob("*.java") if p.name.endswith(".java"))
        if not candidates:
            raise SystemExit(f"no generated .java for {proto_file} in {directory}")
        base = Path(proto_file).stem.lower()
        chosen = None
        if len(candidates) == 1:
            chosen = candidates[0]
        else:
            for candidate in candidates:
                if candidate.stem.lower() == base:
                    chosen = candidate
                    break
        if chosen is None:
            raise SystemExit(
                f"ambiguous outer class for {proto_file}: {[c.name for c in candidates]}"
            )
        mapping[proto_file] = chosen.stem
    return mapping


def java_ref(full_name: str, package: str, outer: str) -> tuple[str, str]:
    """Return (import, type reference) for a protobuf message full name."""
    prefix = package + "."
    if not full_name.startswith(prefix):
        raise SystemExit(f"message {full_name} outside package {package}")
    nested = full_name[len(prefix):]
    return f"{package}.{outer}", f"{outer}.{nested}"


def main() -> int:
    here = Path(__file__).resolve().parent
    default_root = here.parent
    parser = argparse.ArgumentParser()
    parser.add_argument("--rpcs", default=str(default_root / ".." / "catalog" / "rpcs.json"))
    parser.add_argument("--api", default=str(default_root / ".." / "ir" / "api.json"))
    parser.add_argument("--proto-out", default=str(default_root / "build" / "gen-proto"))
    parser.add_argument("--out", default=str(default_root / "build" / "gen-kotlin"))
    args = parser.parse_args()

    rpcs = json.loads(Path(args.rpcs).read_text())
    api = json.loads(Path(args.api).read_text())
    proto_out = Path(args.proto_out)
    out_root = Path(args.out)

    sha = rpcs.get("descriptorSha256") or api.get("descriptorSha256")
    if api.get("descriptorSha256") != rpcs.get("descriptorSha256"):
        raise SystemExit("descriptor hash mismatch between api.json and rpcs.json")
    files: dict = api["files"]
    messages: dict = api["messages"]
    file_package = {name: info["package"] for name, info in files.items()}
    outers = outer_classes(proto_out, files)

    # Resolve every request/response type first so generation fails loudly.
    resolved: dict[str, tuple[str, str]] = {}
    for service in rpcs["services"]:
        for method in service["methods"]:
            for full_name in (method["requestType"], method["responseType"]):
                if full_name in resolved:
                    continue
                info = messages.get(full_name)
                if info is None:
                    raise SystemExit(f"unknown message {full_name}")
                proto_file = info["file"]
                package = file_package[proto_file]
                outer = outers[proto_file]
                resolved[full_name] = java_ref(full_name, package, outer)

    # Verify each referenced outer class textually contains the nested type root.
    cache: dict[str, str] = {}
    for full_name, (import_, ref) in resolved.items():
        outer_simple = ref.split(".")[0]
        nested_root = ref.split(".")[1]
        outer_file = None
        for proto_file, outer in outers.items():
            if outer == outer_simple and file_package[proto_file] in import_:
                outer_file = proto_out / Path(proto_file).parent / f"{outer}.java"
                break
        if outer_file is None or not outer_file.exists():
            raise SystemExit(f"outer class source missing for {full_name}")
        text = cache.get(str(outer_file))
        if text is None:
            text = outer_file.read_text()
            cache[str(outer_file)] = text
        if f"class {nested_root}" not in text:
            raise SystemExit(f"{outer_file} has no nested class {nested_root} (for {full_name})")

    service_count = 0
    method_count = 0
    catalog_entries: list[str] = []
    service_accessors: list[tuple[str, str, str]] = []  # (prop, fqcn, serviceName)

    for service in rpcs["services"]:
        full_name = service["name"]  # e.g. tokuly.identity.v1.AuthService
        parts = full_name.split(".")
        simple = parts[-1]
        domain = service.get("domain") or parts[-3] if len(parts) >= 3 else parts[-2]
        version = service.get("version") or parts[-2]
        package = f"tokuly.sdk.{domain}.{version}"
        class_name = f"{simple}Client"
        directory = out_root / "tokuly" / "sdk" / domain / version
        directory.mkdir(parents=True, exist_ok=True)

        imports = {"tokuly.sdk.ConnectTransport"}
        has_streaming = any(m["kind"] == "server_streaming" for m in service["methods"])
        if has_streaming:
            imports.add("kotlinx.coroutines.flow.Flow")
        body_lines: list[str] = []
        body_lines.append(f"  public companion object {{")
        body_lines.append(f'    public const val SERVICE_NAME: String = "{full_name}"')
        body_lines.append(f"  }}")
        body_lines.append("")
        for method in service["methods"]:
            rpc = method["name"]
            fname = kotlin_name(method["camelName"])
            path = method["path"]
            req_import, req_ref = resolved[method["requestType"]]
            res_import, res_ref = resolved[method["responseType"]]
            imports.add(req_import)
            imports.add(res_import)
            if method["kind"] == "server_streaming":
                imports.add("tokuly.sdk.StreamEnd")
                body_lines.append(f"  /** Connect server-streaming RPC `{full_name}/{rpc}`. */")
                body_lines.append(f"  public fun {fname}(")
                body_lines.append(f"    request: {req_ref},")
                body_lines.append(f"    onEnd: ((StreamEnd) -> Unit)? = null,")
                body_lines.append(f"  ): Flow<{res_ref}> = transport.serverStream(")
                body_lines.append(f'    path = "{path}",')
                body_lines.append(f"    request = request,")
                body_lines.append(f"    responseDefault = {res_ref}.getDefaultInstance(),")
                body_lines.append(f"    onEnd = onEnd,")
                body_lines.append(f"  )")
            else:
                imports.add("tokuly.sdk.ConnectTransport")
                body_lines.append(f"  /** Connect unary RPC `{full_name}/{rpc}`. */")
                body_lines.append(f"  public suspend fun {fname}(")
                body_lines.append(f"    request: {req_ref},")
                body_lines.append(
                    f"    onHeaders: ((Map<String, List<String>>) -> Unit)? = null,"
                )
                body_lines.append(f"  ): {res_ref} = transport.unary(")
                body_lines.append(f'    path = "{path}",')
                body_lines.append(f"    request = request,")
                body_lines.append(f"    responseDefault = {res_ref}.getDefaultInstance(),")
                body_lines.append(f"    onHeaders = onHeaders,")
                body_lines.append(f"  )")
            body_lines.append("")

        import_block = "\n".join(f"import {i}" for i in sorted(imports))
        content = (
            HEADER.format(sha=sha)
            + f"package {package}\n\n{import_block}\n\n"
            + f"/** Typed client for `{full_name}`.\n"
            + f" *\n"
            + f" * All {len(service['methods'])} RPCs are covered; request/response types are\n"
            + f" * protobuf-generated classes. Obtain via `TokulyClient.service()` or the\n"
            + f" * generated extension property.\n"
            + f" */\n"
            + f"public class {class_name} public constructor(\n"
            + f"  public val transport: ConnectTransport,\n"
            + f") {{\n"
            + "\n".join(body_lines)
            + "}\n"
        )
        (directory / f"{class_name}.kt").write_text(content)
        service_count += 1
        method_count += len(service["methods"])

        method_entries = ",\n      ".join(
            "RpcInfo(\n"
            f'        name = "{m["name"]}",\n'
            f'        path = "{m["path"]}",\n'
            f'        kind = "{m["kind"]}",\n'
            f'        requestType = "{m["requestType"]}",\n'
            f'        responseType = "{m["responseType"]}"\n'
            "      )"
            for m in service["methods"]
        )
        catalog_entries.append(
            "    ServiceInfo(\n"
            f'      name = "{full_name}",\n'
            f"      methods = listOf(\n      {method_entries}\n      ),\n"
            "    )"
        )
        prop_base = simple[:-len("Service")] if simple.endswith("Service") else simple
        prop_base = prop_base[:1].lower() + prop_base[1:] if prop_base else "service"
        service_accessors.append((prop_base, f"{package}.{class_name}", full_name))

    # Disambiguate extension property names (e.g. two ClipServices).
    seen: dict[str, list[int]] = {}
    for i, (prop, _, _) in enumerate(service_accessors):
        seen.setdefault(prop, []).append(i)
    banned = {"config", "transport", "service", "close"} | KOTLIN_KEYWORDS
    final_names: list[str] = [""] * len(service_accessors)
    for prop, indices in seen.items():
        if len(indices) == 1 and prop not in banned:
            final_names[indices[0]] = prop
        else:
            for i in indices:
                _, _, full = service_accessors[i]
                p = full.split(".")
                stem = p[-1][:-len("Service")] if p[-1].endswith("Service") else p[-1]
                qualified = f"{p[-3]}{stem}"
                qualified = qualified[:1].lower() + qualified[1:]
                if qualified in banned:
                    qualified = f"{qualified}Client"
                final_names[i] = qualified
    if len(set(final_names)) != len(final_names):
        raise SystemExit(f"extension property collision after qualification: {final_names}")

    sdk_dir = out_root / "tokuly" / "sdk"
    sdk_dir.mkdir(parents=True, exist_ok=True)

    simple_counts = Counter(fqcn.split(".")[-1] for _, fqcn, _ in service_accessors)
    accessor_imports = sorted(
        {fqcn for _, fqcn, _ in service_accessors if simple_counts[fqcn.split(".")[-1]] == 1}
        | {"tokuly.sdk.TokulyClient"}
    )
    accessor_lines = [
        HEADER.format(sha=sha) + "package tokuly.sdk\n",
        "\n".join(f"import {i}" for i in accessor_imports),
        "",
        "/** Generated idiomatic accessors: `client.auth`, `client.geo`, ... */",
    ]
    for prop, fqcn, full in sorted(
        zip(final_names, [f for _, f, _ in service_accessors], [s for _, _, s in service_accessors])
    ):
        simple_client = fqcn.split(".")[-1]
        type_ref = simple_client if simple_counts[simple_client] == 1 else fqcn
        accessor_lines.append(f"/** Typed client for `{full}`. */")
        accessor_lines.append(
            f"public val TokulyClient.{kotlin_name(prop)}: {type_ref} "
            + f"get() = service({{ transport -> {type_ref}(transport) }})"
        )
        accessor_lines.append("")
    (sdk_dir / "TokulyServices.kt").write_text("\n".join(accessor_lines))

    catalog = (
        HEADER.format(sha=sha)
        + "package tokuly.sdk\n\n"
        + "/** One RPC entry of the generated API catalog. */\n"
        + "public data class RpcInfo(\n"
        + "  public val name: String,\n"
        + "  public val path: String,\n"
        + "  public val kind: String,\n"
        + "  public val requestType: String,\n"
        + "  public val responseType: String,\n"
        + ")\n\n"
        + "/** One service entry of the generated API catalog. */\n"
        + "public data class ServiceInfo(\n"
        + "  public val name: String,\n"
        + "  public val methods: List<RpcInfo>,\n"
        + ")\n\n"
        + "/** Full API surface generated from sdk/catalog/rpcs.json. */\n"
        + "public object ServiceCatalog {\n"
        + f'  public const val DESCRIPTOR_SHA256: String = "{sha}"\n'
        + f"  public const val SERVICE_COUNT: Int = {service_count}\n"
        + f"  public const val METHOD_COUNT: Int = {method_count}\n"
        + "  public val services: List<ServiceInfo> = listOf(\n"
        + ",\n".join(catalog_entries)
        + ",\n  )\n"
        + "  public fun findByPath(path: String): RpcInfo? =\n"
        + "    services.flatMap { it.methods }.firstOrNull { it.path == path }\n"
        + "}\n"
    )
    (sdk_dir / "ServiceCatalog.kt").write_text(catalog)

    registry_refs = []
    for proto_file in sorted(outers):
        package = file_package[proto_file]
        registry_refs.append(f"    {package}.{outers[proto_file]}.getDescriptor(),")
    registry = (
        HEADER.format(sha=sha)
        + "package tokuly.sdk\n\n"
        + "import com.google.protobuf.Descriptors\n\n"
        + "/** Every generated protobuf file descriptor (for protoJSON/Any resolution). */\n"
        + "public object ProtoRegistry {\n"
        + f'  public const val DESCRIPTOR_SHA256: String = "{sha}"\n'
        + "  public val allFiles: List<Descriptors.FileDescriptor> = listOf(\n"
        + "\n".join(registry_refs)
        + "\n  )\n"
        + "}\n"
    )
    (sdk_dir / "ProtoRegistry.kt").write_text(registry)

    print(f"services={service_count} methods={method_count} sha={sha}")
    if service_count != rpcs.get("serviceCount") or method_count != rpcs.get("methodCount"):
        raise SystemExit("generated counts disagree with catalog header")
    return 0


if __name__ == "__main__":
    sys.exit(main())

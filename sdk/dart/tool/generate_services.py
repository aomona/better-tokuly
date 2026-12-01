#!/usr/bin/env python3
"""Generate typed Dart service clients from compiler-validated descriptors.

Reads:
  sdk/catalog/rpcs.json  (service/RPC catalog from the FileDescriptorSet)
  sdk/ir/api.json        (message -> proto file map + descriptor SHA-256)

Writes (build-time artefacts, git-ignored — see sdk/dart/tool/generate.sh):
  sdk/dart/lib/src/generated/<domain>.g.dart  (one library per domain)
  sdk/dart/lib/src/generated/generated.dart    (barrel + descriptor registry)

The script uses only the standard library and never parses `.proto` text.
Deterministic output: services and imports are sorted; no timestamps.

Usage (from the repository root):
  sdk/dart/tool/generate.sh
  # or only this step:
  python3 sdk/dart/tool/generate_services.py
"""
from __future__ import annotations

import json
import re
import sys
from collections import Counter
from pathlib import Path

ROOT = Path(__file__).resolve().parents[3]
RPCS_JSON = ROOT / "sdk" / "catalog" / "rpcs.json"
API_JSON = ROOT / "sdk" / "ir" / "api.json"
OUT_DIR = ROOT / "sdk" / "dart" / "lib" / "src" / "generated"

# Lower segment of `package:tokuly/src/proto/...` where buf generate drops
# `*.pb.dart` (mirrors the module-relative proto path).
PROTO_PACKAGE_PREFIX = "package:tokuly/src/proto/"

DART_KEYWORDS = {
    "abstract", "as", "assert", "async", "await", "break", "case", "catch",
    "class", "const", "continue", "covariant", "default", "deferred", "do",
    "dynamic", "else", "enum", "export", "extends", "extension", "external",
    "factory", "false", "final", "finally", "for", "get", "hide", "if",
    "implements", "import", "in", "interface", "is", "late", "library",
    "mixin", "new", "null", "of", "on", "operator", "part", "required",
    "rethrow", "return", "set", "show", "static", "super", "switch", "sync",
    "this", "throw", "true", "try", "typedef", "var", "void", "while",
    "with", "yield",
}

# Member names already used by TokulyClient; generated getters avoid these.
CLIENT_RESERVED = {
    "services", "options", "transport", "close", "hashCode", "runtimeType",
    "noSuchMethod", "toString",
}


def lower_camel(name: str) -> str:
    if not name:
        return name
    return name[0].lower() + name[1:]


def upper_camel(name: str) -> str:
    if not name:
        return name
    return name[0].upper() + name[1:]


def sanitize_identifier(name: str) -> str:
    cleaned = re.sub(r"[^0-9A-Za-z_]", "_", name)
    if cleaned and cleaned[0].isdigit():
        cleaned = "_" + cleaned
    return cleaned or "_"


def proto_prefix(proto_path: str) -> str:
    """Unique, stable import prefix for a proto file.

    e.g. tokuly/identity/v1/identity.proto -> tokuly_identity_v1_identity_pb
    """
    stem = proto_path[:-len(".proto")] if proto_path.endswith(".proto") else proto_path
    return sanitize_identifier(stem.replace("/", "_").replace(".", "_")) + "_pb"


def _short_prefixes(needed_files: set[str]) -> dict[str, str]:
    """Compact per-file import prefixes.

    Proto basenames are unique across the API, so `<basename>_pb` is stable
    and unambiguous; on collision the generator falls back to the full
    path-derived prefix (and fails loudly if that still collides).
    """
    from collections import Counter as _Counter
    basenames = [p.split("/")[-1][:-len(".proto")] for p in needed_files]
    counts = _Counter(basenames)
    prefixes: dict[str, str] = {}
    for p in sorted(needed_files):
        base = sanitize_identifier(p.split("/")[-1][:-len(".proto")]) + "_pb"
        prefixes[p] = base if counts[base[:-3]] == 1 else proto_prefix(p)
    if len(set(prefixes.values())) != len(prefixes):
        raise ValueError(f"import prefix collision: {prefixes}")
    return prefixes


def emit_import(buf: list[str], uri: str, prefix: str) -> None:
    """Emits a dartfmt-stable import (single line when it fits in 80 cols)."""
    single = f"import '{uri}' as {prefix};"
    if len(single) <= 80:
        buf.append(single)
    else:
        buf.append(f"import '{uri}'")
        buf.append(f"    as {prefix};")


def emit_factory_entry(buf: list[str], full_name: str, expression: str) -> None:
    """Emits a dartfmt-stable `'key': value,` map entry."""
    single = f"  '{full_name}': {expression},"
    if len(single) <= 80:
        buf.append(single)
    else:
        buf.append(f"  '{full_name}': {expression.split('=>')[0]}=>")
        buf.append(f"      {expression.split('=>', 1)[1].strip()},")


def _emit_static_const(buf: list[str], type_name: str, name: str, value: str) -> None:
    """Emits a dartfmt-stable `static const` field."""
    single = f"  static const {type_name} {name} = {value};"
    if len(single) <= 80:
        buf.append(single)
    else:
        buf.append(f"  static const {type_name} {name} =")
        buf.append(f"      {value};")


def _emit_const(buf: list[str], name: str, value: str) -> None:
    """Emits a dartfmt-stable top-level `const` declaration header.

    [value] is the right-hand side constructor call without its closing
    `);` (emitted separately by the caller).
    """
    single = f"const {name} = {value}"
    if len(single) <= 80:
        buf.append(single)
    else:
        buf.append(f"const {name} =")
        buf.append(f"    {value}")


def _emit_signature(buf: list[str], kind: str, resp_t: str, dart_name: str) -> None:
    """Emits a dartfmt-stable `Future<T> name(` / `Stream<T> name(` header."""
    single = f"  {kind}<{resp_t}> {dart_name}("
    if len(single) <= 80:
        buf.append(single)
    else:
        buf.append(f"  {kind}<{resp_t}>")
        buf.append(f"      {dart_name}(")


def _emit_field(buf: list[str], field: str, value: str, indent: int = 2) -> None:
    """Emits a dartfmt-stable `name: value,` named argument or map entry.

    Mirrors dartfmt at 80 columns: single line when it fits, otherwise the
    head keeps its indent and the value moves one level (+4) deeper. Very
    long string literals may still overflow the value line; that matches
    dartfmt, which cannot split them either.
    """
    pad = " " * indent
    single = f"{pad}{field}: {value},"
    if len(single) <= 80:
        buf.append(single)
        return
    buf.append(f"{pad}{field}:")
    buf.append(f"{pad}    {value},")


def dart_type(full_name: str, msg_file: dict[str, str], prefixes: dict[str, str]) -> str:
    proto_path = msg_file[full_name]
    prefix = prefixes[proto_path]
    short = full_name.split(".")[-1]
    return f"{prefix}.{short}"


def main() -> int:
    rpcs_doc = json.loads(RPCS_JSON.read_text())
    api_doc = json.loads(API_JSON.read_text())

    sha_catalog = rpcs_doc.get("descriptorSha256")
    sha_ir = api_doc.get("descriptorSha256")
    if sha_catalog != sha_ir:
        print(f"error: descriptor drift: catalog={sha_catalog} ir={sha_ir}", file=sys.stderr)
        return 1

    msg_file = {name: m["file"] for name, m in api_doc["messages"].items()}
    services = sorted(rpcs_doc["services"], key=lambda s: s["name"])

    # Global client-class disambiguation (ClipService exists twice).
    short_counts = Counter(s["name"].split(".")[-1] for s in services)
    getter_counts: Counter[str] = Counter()
    planned_getters: dict[str, str] = {}
    for s in services:
        short = s["name"].split(".")[-1]
        base = lower_camel(short)
        if short_counts[short] > 1:
            # e.g. live.ClipService vs notes.ClipService.
            base = lower_camel(s.get("domain", "")) + short
        if base in CLIENT_RESERVED:
            base += "Service"
        planned_getters[s["name"]] = base
        getter_counts[base] += 1
    dupes = [g for g, c in getter_counts.items() if c > 1]
    if dupes:
        print(f"error: getter collisions remain: {dupes}", file=sys.stderr)
        return 1

    by_domain: dict[str, list[dict]] = {}
    for s in services:
        by_domain.setdefault(s.get("domain", "misc"), []).append(s)

    OUT_DIR.mkdir(parents=True, exist_ok=True)
    # Remove stale generated domain libraries (but keep hand-written files).
    for stale in OUT_DIR.glob("*.g.dart"):
        stale.unlink()

    total_methods = 0
    domain_files: list[str] = []
    for domain in sorted(by_domain):
        total_methods += _write_domain(domain, by_domain[domain], msg_file, planned_getters, short_counts)
        domain_files.append(domain)

    _write_barrel(domain_files, services, planned_getters, short_counts,
        sha_catalog, len(services), total_methods)

    print(f"generated {len(services)} services / {total_methods} methods "
          f"(descriptor {sha_catalog[:12]}) into {OUT_DIR}")
    return 0


def _write_domain(domain: str, services: list[dict], msg_file: dict[str, str],
                  planned_getters: dict[str, str], short_counts: Counter[str]) -> int:
    needed_files: set[str] = set()
    for s in services:
        for m in s["methods"]:
            for t in (m["requestType"], m["responseType"]):
                if t not in msg_file:
                    raise KeyError(f"message {t} missing from api.json")
                needed_files.add(msg_file[t])

    prefixes = _short_prefixes(needed_files)

    buf: list[str] = []
    buf.append("// GENERATED CODE - DO NOT EDIT.")
    buf.append("// Generated by sdk/dart/tool/generate_services.py from the")
    buf.append("// compiler-validated FileDescriptorSet (sdk/ir + sdk/catalog).")
    buf.append("// Regenerate: sdk/dart/tool/generate.sh")
    buf.append("library tokuly.src.generated." + sanitize_identifier(domain) + ";")
    buf.append("")
    buf.append("import '../descriptors.dart';")
    buf.append("import '../client.dart';")
    buf.append("import '../transport.dart';")
    buf.append("")
    for proto_path in sorted(needed_files):
        pb = proto_path[:-len(".proto")] + ".pb.dart" if proto_path.endswith(".proto") else proto_path + ".pb.dart"
        emit_import(buf, f"{PROTO_PACKAGE_PREFIX}{pb}", prefixes[proto_path])
    buf.append("")

    method_total = 0
    descriptor_names: list[str] = []
    accessors: list[tuple[str, str, str]] = []
    for s in services:
        method_total += len(s["methods"])
        desc_name, getter, client_class = _write_service(
            buf, s, msg_file, prefixes, planned_getters[s["name"]], short_counts)
        descriptor_names.append(desc_name)
        accessors.append((getter, client_class, s["name"]))

    ext = f"Tokuly{upper_camel(sanitize_identifier(domain))}Clients"
    buf.append(f"/// Typed service accessors for the `{domain}` domain.")
    buf.append(f"extension {ext} on TokulyClient {{")
    for index, (getter, client_class, full) in enumerate(accessors):
        getter_single = f"  {client_class} get {getter} => {client_class}(transport);"
        buf.append(f"  /// Typed client for `{full}`.")
        if len(getter_single) <= 80:
            buf.append(getter_single)
        else:
            buf.append(f"  {client_class} get {getter} =>")
            buf.append(f"      {client_class}(transport);")
        if index < len(accessors) - 1:
            buf.append("")
    buf.append("}")
    buf.append("")

    buf.append(f"/// Descriptors for every `{domain}` service (metadata only).")
    buf.append(f"const {sanitize_identifier(domain)}ServiceDescriptors = <TokulyServiceDescriptor>[")
    for name in descriptor_names:
        buf.append(f"  {name},")
    buf.append("];")
    buf.append("")

    path = OUT_DIR / f"{sanitize_identifier(domain)}.g.dart"
    path.write_text("\n".join(buf))
    return method_total


def _write_service(buf: list[str], service: dict, msg_file: dict[str, str],
                   prefixes: dict[str, str], getter: str, short_counts: Counter[str]) -> tuple[str, str, str]:
    full = service["name"]
    short = full.split(".")[-1]
    package = ".".join(full.split(".")[:-1])
    client_class = _client_class(service, short_counts)

    # Method-level dart names (guard keywords / intra-class collisions).
    seen: set[str] = set()
    dart_names: list[str] = []
    for m in service["methods"]:
        base = m.get("camelName") or lower_camel(m["name"])
        base = sanitize_identifier(base)
        if base in DART_KEYWORDS:
            base += "Call"
        candidate, i = base, 2
        while candidate in seen:
            candidate = f"{base}{i}"
            i += 1
        seen.add(candidate)
        dart_names.append(candidate)

    # Method descriptor consts.
    const_names: list[str] = []
    for i, m in enumerate(service["methods"]):
        const_name = f"_m{i}_{sanitize_identifier(short)}"
        const_names.append(const_name)
        kind = "TokulyMethodKind.serverStreaming" if m.get("serverStreaming") or m.get("kind") == "server_streaming" else "TokulyMethodKind.unary"
        _emit_const(buf, const_name, "TokulyMethodDescriptor(")
        for field, value in (
            ("name", f"'{m['name']}'"),
            ("dartName", f"'{dart_names[i]}'"),
            ("fullName", f"'{m['fullName']}'"),
            ("path", f"'{m['path']}'"),
            ("kind", kind),
            ("requestType", f"'{m['requestType']}'"),
            ("responseType", f"'{m['responseType']}'"),
        ):
            _emit_field(buf, field, value)
        if m.get("deprecated"):
            buf.append("  deprecated: true,")
        buf.append(");")
    buf.append("")

    desc_const = f"serviceDescriptor{client_class}"
    buf.append(f"/// Descriptor for `{full}`.")
    _emit_const(buf, desc_const, "TokulyServiceDescriptor(")
    for field, value in (
        ("name", f"'{full}'"),
        ("package", f"'{package}'"),
        ("domain", f"'{service.get('domain', '')}'"),
        ("version", f"'{service.get('version', '')}'"),
    ):
        _emit_field(buf, field, value)
    methods_single = f"  methods: <TokulyMethodDescriptor>[{', '.join(const_names)}],"
    if len(methods_single) <= 80:
        buf.append(methods_single)
    else:
        buf.append("  methods: <TokulyMethodDescriptor>[")
        for const_name in const_names:
            buf.append(f"    {const_name},")
        buf.append("  ],")
    buf.append(");")
    buf.append("")

    buf.append(f"/// Typed client for `{full}`.")
    buf.append(f"///")
    buf.append("/// Obtain via `TokulyClient.{0}`.".format(getter))
    buf.append(f"class {client_class} {{")
    buf.append("  final ConnectTransport _transport;")
    buf.append("")
    buf.append(f"  /// Creates a client bound to [transport].")
    buf.append(f"  const {client_class}(this._transport);")
    buf.append("")
    buf.append(f"  /// Descriptor for `{full}`.")
    _emit_static_const(buf,
        "TokulyServiceDescriptor", "descriptor", desc_const)
    buf.append("")
    for m, dart_name in zip(service["methods"], dart_names):
        req_t = dart_type(m["requestType"], msg_file, prefixes)
        resp_t = dart_type(m["responseType"], msg_file, prefixes)
        streaming = m.get("serverStreaming") or m.get("kind") == "server_streaming"
        if m.get("deprecated"):
            buf.append("  @Deprecated('Marked deprecated in the Tokuly API.')")
        if streaming:
            buf.append(f"  /// `{m['name']}` (server streaming).")
            _emit_signature(buf, "Stream", resp_t, dart_name)
            buf.append(f"    {req_t} request, {{")
            buf.append("    Map<String, String>? headers,")
            buf.append("  }) {")
            buf.append("    return _transport.serverStream(")
            _emit_field(buf, "path", f"'{m['path']}'", indent=6)
            buf.append("      request: request,")
            _emit_field(buf, "createResponse", f"{resp_t}.create", indent=6)
            _emit_field(buf, "fromBuffer", f"{resp_t}.fromBuffer", indent=6)
            buf.append("      headers: headers,")
            buf.append("    );")
            buf.append("  }")
        else:
            buf.append(f"  /// `{m['name']}` (unary).")
            _emit_signature(buf, "Future", resp_t, dart_name)
            buf.append(f"    {req_t} request, {{")
            buf.append("    Map<String, String>? headers,")
            buf.append("    Duration? timeout,")
            buf.append("  }) {")
            buf.append("    return _transport.unary(")
            _emit_field(buf, "path", f"'{m['path']}'", indent=6)
            buf.append("      request: request,")
            _emit_field(buf, "createResponse", f"{resp_t}.create", indent=6)
            _emit_field(buf, "fromBuffer", f"{resp_t}.fromBuffer", indent=6)
            buf.append("      headers: headers,")
            buf.append("      timeout: timeout,")
            buf.append("    );")
            buf.append("  }")
        buf.append("")
    if buf and buf[-1] == "":
        buf.pop()
    buf.append("}")
    buf.append("")
    return desc_const, getter, client_class


def _write_barrel(domains: list[str], services: list[dict],
                   planned_getters: dict[str, str], short_counts: Counter[str],
                   sha: str, service_count: int, method_count: int) -> None:
    buf: list[str] = []
    buf.append("// GENERATED CODE - DO NOT EDIT.")
    buf.append("// Generated by sdk/dart/tool/generate_services.py from the")
    buf.append("// compiler-validated FileDescriptorSet (sdk/ir + sdk/catalog).")
    buf.append(f"// descriptor-sha256: {sha}")
    buf.append(f"// services: {service_count}, rpcs: {method_count}")
    buf.append("library tokuly.src.generated.generated;")
    buf.append("")
    buf.append("import '../client.dart';")
    for domain in domains:
        buf.append(f"export '{sanitize_identifier(domain)}.g.dart';")
    buf.append("")
    buf.append("import '../descriptors.dart';")
    for domain in domains:
        buf.append(f"import '{sanitize_identifier(domain)}.g.dart' as {sanitize_identifier(domain)}_lib;")
    buf.append("")
    buf.append("/// Registry of every Tokuly service descriptor, in sorted order.")
    buf.append("const tokulyServiceDescriptors = <TokulyServiceDescriptor>[")
    for domain in domains:
        buf.append(f"  ...{sanitize_identifier(domain)}_lib.{sanitize_identifier(domain)}ServiceDescriptors,")
    buf.append("];")
    buf.append("")
    buf.append("/// Getter name of the typed client on [TokulyClient], keyed by")
    buf.append("/// fully-qualified service name.")
    buf.append("const tokulyServiceClientGetters = <String, String>{")
    for s in services:
        _emit_field(buf, f"'{s['name']}'", f"'{planned_getters[s['name']]}'")
    buf.append("};")
    buf.append("")
    buf.append("/// Typed client class name, keyed by fully-qualified service name.")
    buf.append("const tokulyServiceClientTypes = <String, String>{")
    for s in services:
        _emit_field(buf, f"'{s['name']}'", f"'{_client_class(s, short_counts)}'")
    buf.append("};")
    buf.append("")
    buf.append("/// Constructs the typed client for a service without network I/O.")
    buf.append("/// Keyed by fully-qualified service name; covers every service.")
    buf.append("final tokulyServiceClientFactories = <String, Object Function(TokulyClient)>{")
    for s in services:
        domain = sanitize_identifier(s.get("domain", "misc"))
        emit_factory_entry(
            buf,
            s["name"],
            f"(client) => {domain}_lib.{_client_class(s, short_counts)}(client.transport)",
        )
    buf.append("};")
    (OUT_DIR / "generated.dart").write_text("\n".join(buf) + "\n")


def _client_class(service: dict, short_counts: Counter[str]) -> str:
    short = service["name"].split(".")[-1]
    if short_counts[short] > 1:
        return upper_camel(service.get("domain", "")) + short + "Client"
    return short + "Client"


if __name__ == "__main__":
    sys.exit(main())

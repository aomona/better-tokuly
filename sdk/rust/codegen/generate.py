#!/usr/bin/env python3
"""Generate the Tokuly Rust SDK's protobuf types and typed service clients.

Source of truth: sdk/ir/descriptors.bin (the compiler-validated
FileDescriptorSet). Nothing is parsed from .proto text. Cross-checked
against sdk/ir/api.json and sdk/catalog/rpcs.json (same descriptor hash).

Outputs (all under sdk/rust/src/gen, committed):
  tokuly/<domain>/v1.rs  prost message/enum definitions, one file per package
  services.rs             typed per-service clients (one method per catalog RPC)
  catalog.rs              service/method metadata constants
  descriptors.bin         copy of the FileDescriptorSet for runtime protoJSON mapping
  mod files              module wiring

Reproducible: rerun `python3 codegen/generate.py` from sdk/rust.
Counts are derived from `sdk/catalog/rpcs.json` at generation time; no
service/RPC totals are hard-coded here.

Requires: pip package `protobuf` (pinned in codegen/requirements.txt).
"""

from __future__ import annotations

import hashlib
import json
import re
import shutil
import sys
from pathlib import Path

from google.protobuf import descriptor_pb2

RUST_DIR = Path(__file__).resolve().parents[1]
SDK_DIR = RUST_DIR.parent
FDS_PATH = SDK_DIR / "ir" / "descriptors.bin"
API_PATH = SDK_DIR / "ir" / "api.json"
CATALOG_PATH = SDK_DIR / "catalog" / "rpcs.json"
OUT_DIR = RUST_DIR / "src" / "gen"

SKIP_PREFIXES = ("google/protobuf/", "buf/validate/")

EXTERN_TYPES = {
    ".google.protobuf.Timestamp": "::prost_types::Timestamp",
    ".google.protobuf.Duration": "::prost_types::Duration",
    ".google.protobuf.FieldMask": "::prost_types::FieldMask",
}

RUST_KEYWORDS = {
    "as", "break", "const", "continue", "crate", "else", "enum", "extern",
    "false", "fn", "for", "if", "impl", "in", "let", "loop", "match", "mod",
    "move", "mut", "pub", "ref", "return", "self", "Self", "static", "struct",
    "super", "trait", "true", "type", "unsafe", "use", "where", "while",
    "async", "await", "dyn", "abstract", "become", "box", "do", "final",
    "macro", "override", "priv", "typeof", "unsized", "virtual", "yield",
    "try", "gen",
}
# Raw identifiers cannot be `self`, `Self`, `super` or `crate`; everything
# else keeps its exact proto name behind `r#`.
NO_RAW_IDENT = {"self", "Self", "super", "crate"}


def upper_camel(name: str) -> str:
    parts = [p for p in re.split(r"[^0-9A-Za-z]+", name) if p]
    out: list[str] = []
    for part in parts:
        if part[0].isdigit():
            out.append(part.upper() if len(part) <= 2 else part)
        else:
            out.append(part[0].upper() + part[1:].lower())
    return "".join(out) or "_"


def snake(name: str) -> str:
    s = re.sub(r"(?<=[a-z0-9])(?=[A-Z])|(?<=[A-Z])(?=[A-Z][a-z])", "_", name)
    s = re.sub(r"[^0-9A-Za-z]+", "_", s).strip("_").lower()
    return s or "_"


def method_snake(camel: str) -> str:
    return snake(camel)


def escape_ident(name: str) -> str:
    if name in NO_RAW_IDENT:
        return name + "_"
    if name in RUST_KEYWORDS:
        return "r#" + name
    if not name.isidentifier():
        return "r#" + re.sub(r"\W", "_", name)
    return name


def escape_type(name: str) -> str:
    if name in NO_RAW_IDENT or name in RUST_KEYWORDS:
        return "r#" + name if name not in NO_RAW_IDENT else name + "_"
    return name


SCALAR_ATTR = {
    descriptor_pb2.FieldDescriptorProto.TYPE_DOUBLE: "double",
    descriptor_pb2.FieldDescriptorProto.TYPE_FLOAT: "float",
    descriptor_pb2.FieldDescriptorProto.TYPE_INT64: "int64",
    descriptor_pb2.FieldDescriptorProto.TYPE_UINT64: "uint64",
    descriptor_pb2.FieldDescriptorProto.TYPE_INT32: "int32",
    descriptor_pb2.FieldDescriptorProto.TYPE_FIXED64: "fixed64",
    descriptor_pb2.FieldDescriptorProto.TYPE_FIXED32: "fixed32",
    descriptor_pb2.FieldDescriptorProto.TYPE_BOOL: "bool",
    descriptor_pb2.FieldDescriptorProto.TYPE_STRING: "string",
    descriptor_pb2.FieldDescriptorProto.TYPE_BYTES: "bytes",
    descriptor_pb2.FieldDescriptorProto.TYPE_UINT32: "uint32",
    descriptor_pb2.FieldDescriptorProto.TYPE_SFIXED32: "sfixed32",
    descriptor_pb2.FieldDescriptorProto.TYPE_SFIXED64: "sfixed64",
    descriptor_pb2.FieldDescriptorProto.TYPE_SINT32: "sint32",
    descriptor_pb2.FieldDescriptorProto.TYPE_SINT64: "sint64",
}

SCALAR_RUST = {
    descriptor_pb2.FieldDescriptorProto.TYPE_DOUBLE: "f64",
    descriptor_pb2.FieldDescriptorProto.TYPE_FLOAT: "f32",
    descriptor_pb2.FieldDescriptorProto.TYPE_INT64: "i64",
    descriptor_pb2.FieldDescriptorProto.TYPE_UINT64: "u64",
    descriptor_pb2.FieldDescriptorProto.TYPE_INT32: "i32",
    descriptor_pb2.FieldDescriptorProto.TYPE_FIXED64: "u64",
    descriptor_pb2.FieldDescriptorProto.TYPE_FIXED32: "u32",
    descriptor_pb2.FieldDescriptorProto.TYPE_BOOL: "bool",
    descriptor_pb2.FieldDescriptorProto.TYPE_STRING: "::prost::alloc::string::String",
    descriptor_pb2.FieldDescriptorProto.TYPE_BYTES: "::prost::alloc::vec::Vec<u8>",
    descriptor_pb2.FieldDescriptorProto.TYPE_UINT32: "u32",
    descriptor_pb2.FieldDescriptorProto.TYPE_SFIXED32: "i32",
    descriptor_pb2.FieldDescriptorProto.TYPE_SFIXED64: "i64",
    descriptor_pb2.FieldDescriptorProto.TYPE_SINT32: "i32",
    descriptor_pb2.FieldDescriptorProto.TYPE_SINT64: "i64",
}

MAP_KEY_ATTR = {
    descriptor_pb2.FieldDescriptorProto.TYPE_INT32: ("int32", "i32"),
    descriptor_pb2.FieldDescriptorProto.TYPE_INT64: ("int64", "i64"),
    descriptor_pb2.FieldDescriptorProto.TYPE_UINT32: ("uint32", "u32"),
    descriptor_pb2.FieldDescriptorProto.TYPE_UINT64: ("uint64", "u64"),
    descriptor_pb2.FieldDescriptorProto.TYPE_SINT32: ("sint32", "i32"),
    descriptor_pb2.FieldDescriptorProto.TYPE_SINT64: ("sint64", "i64"),
    descriptor_pb2.FieldDescriptorProto.TYPE_FIXED32: ("fixed32", "u32"),
    descriptor_pb2.FieldDescriptorProto.TYPE_FIXED64: ("fixed64", "u64"),
    descriptor_pb2.FieldDescriptorProto.TYPE_SFIXED32: ("sfixed32", "i32"),
    descriptor_pb2.FieldDescriptorProto.TYPE_SFIXED64: ("sfixed64", "i64"),
    descriptor_pb2.FieldDescriptorProto.TYPE_BOOL: ("bool", "bool"),
    descriptor_pb2.FieldDescriptorProto.TYPE_STRING: ("string", "::prost::alloc::string::String"),
}


class Symbol:
    def __init__(self, full: str, kind: str, rust_path: str, descriptor):
        self.full = full
        self.kind = kind  # "message" | "enum" | "map"
        self.rust_path = rust_path
        self.descriptor = descriptor


def main() -> int:
    raw = FDS_PATH.read_bytes()
    sha = hashlib.sha256(raw).hexdigest()
    fds = descriptor_pb2.FileDescriptorSet()
    fds.ParseFromString(raw)

    api = json.loads(API_PATH.read_text())
    catalog = json.loads(CATALOG_PATH.read_text())
    assert api["descriptorSha256"] == sha, "api.json hash drift"
    assert catalog["descriptorSha256"] == sha, "rpcs.json hash drift"

    kept = [f for f in fds.file
            if not f.name.startswith(SKIP_PREFIXES)]
    assert all(f.name.startswith("tokuly/") for f in kept), "unexpected file in set"

    # ---- symbol table -------------------------------------------------
    symbols: dict[str, Symbol] = {}

    def mod_path(package: str, nesting: list[str]) -> str:
        parts = ["crate", "gen"] + package.split(".") + [snake(n) for n in nesting]
        return "::".join(parts)

    def register(package: str, nesting: list[str], name: str, kind: str, desc) -> str:
        full = "." + ".".join([package, *nesting, name])
        path = mod_path(package, nesting) + "::" + escape_type(name)
        assert full not in symbols, f"duplicate symbol {full}"
        symbols[full] = Symbol(full, kind, path, desc)
        return path

    def walk_msg(fd, package: str, nesting: list[str], msg) -> None:
        kind = "map" if msg.options.map_entry else "message"
        if kind == "message":
            register(package, nesting, msg.name, kind, msg)
        else:
            full = "." + ".".join([package, *nesting, msg.name])
            symbols[full] = Symbol(full, "map", "", msg)
        for nested in msg.nested_type:
            walk_msg(fd, package, [*nesting, msg.name], nested)
        for enum in msg.enum_type:
            register(package, [*nesting, msg.name], enum.name, "enum", enum)

    for fd in kept:
        for msg in fd.message_type:
            walk_msg(fd, fd.package, [], msg)
        for enum in fd.enum_type:
            register(fd.package, [], enum.name, "enum", enum)

    # Every non-map, non-extern message/enum reference must resolve.
    def check_refs() -> None:
        for full, sym in symbols.items():
            if sym.kind != "message":
                continue
            for field in sym.descriptor.field:
                if field.type == descriptor_pb2.FieldDescriptorProto.TYPE_MESSAGE:
                    t = field.type_name
                    assert t in EXTERN_TYPES or t in symbols, f"dangling ref {t} in {full}"
                elif field.type == descriptor_pb2.FieldDescriptorProto.TYPE_ENUM:
                    assert field.type_name in symbols, f"dangling enum {field.type_name}"

    check_refs()

    # ---- recursion (by-value message edges) needs `boxed` ------------
    by_value: dict[str, set[str]] = {}
    for full, sym in symbols.items():
        if sym.kind != "message":
            continue
        deps: set[str] = set()
        for field in sym.descriptor.field:
            if (field.type == descriptor_pb2.FieldDescriptorProto.TYPE_MESSAGE
                    and field.label != descriptor_pb2.FieldDescriptorProto.LABEL_REPEATED
                    and field.type_name not in EXTERN_TYPES
                    and field.type_name in symbols
                    and symbols[field.type_name].kind == "message"):
                deps.add(field.type_name)
        by_value[full] = deps

    reaches: dict[tuple[str, str], bool] = {}

    def can_reach(src: str, dst: str, seen: set[str]) -> bool:
        if src == dst:
            return True
        key = (src, dst)
        if key in reaches:
            return reaches[key]
        seen.add(src)
        result = any(n not in seen and can_reach(n, dst, seen)
                     for n in by_value.get(src, ()))
        seen.discard(src)
        reaches[key] = result
        return result

    boxed: set[tuple[str, int]] = set()  # (message full name, field number)
    for full, deps in by_value.items():
        for field in symbols[full].descriptor.field:
            if (field.type == descriptor_pb2.FieldDescriptorProto.TYPE_MESSAGE
                    and field.label != descriptor_pb2.FieldDescriptorProto.LABEL_REPEATED
                    and field.type_name in deps
                    and can_reach(field.type_name, full, set())):
                boxed.add((full, field.number))

    # ---- emit messages ------------------------------------------------
    by_package: dict[str, list] = {}
    for fd in kept:
        by_package.setdefault(fd.package, []).append(fd)

    header = (f"// Code generated by sdk/rust/codegen/generate.py from\n"
              f"// sdk/ir/descriptors.bin (sha256 {sha}). DO NOT EDIT.\n\n")

    OUT_DIR.mkdir(parents=True, exist_ok=True)

    for package in sorted(by_package):
        lines: list[str] = [header]
        for fd in sorted(by_package[package], key=lambda f: f.name):
            lines.append(f"// From {fd.name}.")
            for msg in fd.message_type:
                if msg.options.map_entry:
                    continue
                emit_message(lines, symbols, package, [], msg, boxed)
            for enum in fd.enum_type:
                emit_enum(lines, enum, 0)
            lines.append("")
        # package -> path tokuly/<domain>/v1.rs ; file per package
        rel = package.split(".")
        assert rel[0] == "tokuly"
        out_file = OUT_DIR
        for part in rel[:-1]:
            out_file = out_file / part
        out_file.mkdir(parents=True, exist_ok=True)
        out_file = out_file / (rel[-1] + ".rs")
        out_file.write_text("\n".join(lines))

    write_mod_tree()
    write_services(symbols, catalog, sha)
    write_catalog(catalog, sha)
    shutil.copyfile(FDS_PATH, OUT_DIR / "descriptors.bin")

    total_msgs = sum(1 for s in symbols.values() if s.kind == "message")
    total_enums = sum(1 for s in symbols.values() if s.kind == "enum")
    print(f"packages={len(by_package)} messages={total_msgs} "
          f"enums={total_enums} boxed_fields={len(boxed)} sha={sha[:16]}")
    return 0


def emit_enum(lines: list[str], enum, indent: int) -> None:
    pad = "    " * indent
    name = escape_type(enum.name)
    lines.append(f"{pad}#[derive(Clone, Copy, Debug, PartialEq, Eq, Hash, PartialOrd, Ord, ::prost::Enumeration)]")
    lines.append(f"{pad}#[repr(i32)]")
    lines.append(f"{pad}pub enum {name} {{")
    seen: dict[str, str] = {}
    for value in enum.value:
        variant = upper_camel(value.name)
        if variant in ("Self",):
            variant += "_"
        assert variant not in seen, f"variant collision in {enum.name}: {value.name}"
        seen[variant] = value.name
        lines.append(f"{pad}    {variant} = {value.number},")
    lines.append(f"{pad}}}")
    lines.append(f"{pad}impl {name} {{")
    lines.append(f"{pad}    /// String value of the enum field.")
    lines.append(f"{pad}    pub fn as_str_name(&self) -> &'static str {{")
    lines.append(f"{pad}        match self {{")
    for value in enum.value:
        variant = upper_camel(value.name)
        if variant in ("Self",):
            variant += "_"
        lines.append(f"{pad}            {name}::{variant} => \"{value.name}\",")
    lines.append(f"{pad}        }}")
    lines.append(f"{pad}    }}")
    lines.append(f"{pad}    /// Creates an enum from its string value.")
    lines.append(f"{pad}    pub fn from_str_name(value: &str) -> ::core::option::Option<Self> {{")
    lines.append(f"{pad}        match value {{")
    for value in enum.value:
        variant = upper_camel(value.name)
        if variant in ("Self",):
            variant += "_"
        lines.append(f"{pad}            \"{value.name}\" => ::core::option::Option::Some({name}::{variant}),")
    lines.append(f"{pad}            _ => ::core::option::Option::None,")
    lines.append(f"{pad}        }}")
    lines.append(f"{pad}    }}")
    lines.append(f"{pad}}}")


def emit_message(lines: list[str], symbols: dict[str, Symbol], package: str,
                 nesting: list[str], msg, boxed: set[tuple[str, int]]) -> None:
    full = "." + ".".join([package, *nesting, msg.name])
    pad = "    " * len(nesting)
    name = escape_type(msg.name)
    lines.append(f"{pad}#[derive(Clone, PartialEq, ::prost::Message)]")
    lines.append(f"{pad}pub struct {name} {{")
    oneof_groups = group_oneofs(msg)
    for field in msg.field:
        if field_in_real_oneof(field, oneof_groups):
            continue
        attr, rtype, ident = field_rust(symbols, full, field, boxed, oneof_member=False)
        proto_note = f" // Proto field `{field.name}`." if ident != field.name else ""
        lines.append(f"{pad}    #[prost({attr})]{proto_note}")
        lines.append(f"{pad}    pub {ident}: {rtype},")
    # synthetic oneof index sink: prost needs the oneof field for proto3 optional? No:
    # proto3 optional fields are plain Option fields above. Nothing else needed.
    for group in oneof_groups:
        if group["synthetic"]:
            continue
        enum_name = upper_camel(group["decl"].name)
        lines.append(f"{pad}    #[prost(oneof = \"{snake(msg.name)}::{enum_name}\", tags = \"{group['tags']}\")]")
        lines.append(f"{pad}    pub {escape_ident(snake(group['decl'].name))}: "
                     f"::core::option::Option<{snake(msg.name)}::{enum_name}>,")
    lines.append(f"{pad}}}")

    needs_mod = bool(msg.nested_type and any(not n.options.map_entry for n in msg.nested_type)) \
        or bool(msg.enum_type) or any(not g["synthetic"] for g in oneof_groups)
    if needs_mod:
        lines.append(f"{pad}/// Nested types of [`{name}`].")
        lines.append(f"{pad}pub mod {snake(msg.name)} {{")
        for nested in msg.nested_type:
            if nested.options.map_entry:
                continue
            emit_message(lines, symbols, package, [*nesting, msg.name], nested, boxed)
        for enum in msg.enum_type:
            emit_enum(lines, enum, len(nesting) + 1)
        for group in oneof_groups:
            if group["synthetic"]:
                continue
            emit_oneof(lines, symbols, full, group, len(nesting) + 1, boxed)
        lines.append(f"{pad}}}")


def group_oneofs(msg):
    groups = []
    for index, decl in enumerate(msg.oneof_decl):
        members = [f for f in msg.field
                   if f.HasField("oneof_index") and f.oneof_index == index]
        synthetic = bool(members) and all(
            f.HasField("proto3_optional") and f.proto3_optional for f in members)
        tags = ", ".join(str(f.number) for f in members)
        groups.append({"decl": decl, "members": members,
                       "synthetic": synthetic, "tags": tags})
    return groups


def field_in_real_oneof(field, groups) -> bool:
    if not field.HasField("oneof_index"):
        return False
    return any(not g["synthetic"]
               and any(m.number == field.number for m in g["members"])
               for g in groups)


def field_rust(symbols, owner_full: str, field, boxed, oneof_member: bool):
    """Returns (prost attr, rust type, field ident)."""
    F = descriptor_pb2.FieldDescriptorProto
    ident = escape_ident(field.name)
    tag = str(field.number)
    repeated = field.label == F.LABEL_REPEATED
    optional_presence = field.HasField("proto3_optional") and field.proto3_optional
    is_boxed = (owner_full, field.number) in boxed

    if field.type == F.TYPE_MESSAGE:
        target = field.type_name
        if target in EXTERN_TYPES:
            path = EXTERN_TYPES[target]
        else:
            sym = symbols[target]
            if sym.kind == "map":
                return map_field_rust(symbols, field, sym.descriptor, tag, ident)
            assert sym.kind == "message", f"message field points at {target}"
            path = sym.rust_path
        if is_boxed:
            path = f"::prost::alloc::boxed::Box<{path}>"
        if repeated:
            return f"message, repeated, tag = \"{tag}\"", \
                f"::prost::alloc::vec::Vec<{path}>", ident
        if oneof_member:
            return f"message, tag = \"{tag}\"", path, ident
        return f"message, optional, tag = \"{tag}\"", \
            f"::core::option::Option<{path}>", ident

    if field.type == F.TYPE_ENUM:
        path = symbols[field.type_name].rust_path
        if repeated:
            return f"enumeration = \"{path}\", repeated, tag = \"{tag}\"", \
                "::prost::alloc::vec::Vec<i32>", ident
        if oneof_member:
            return f"enumeration = \"{path}\", tag = \"{tag}\"", "i32", ident
        if optional_presence:
            return f"enumeration = \"{path}\", optional, tag = \"{tag}\"", \
                "::core::option::Option<i32>", ident
        return f"enumeration = \"{path}\", tag = \"{tag}\"", "i32", ident

    if field.type == F.TYPE_GROUP:
        raise AssertionError("groups are not supported")

    scalar = SCALAR_ATTR[field.type]
    rust = SCALAR_RUST[field.type]
    if repeated:
        return f"{scalar}, repeated, tag = \"{tag}\"", \
            f"::prost::alloc::vec::Vec<{rust}>", ident
    if oneof_member:
        return f"{scalar}, tag = \"{tag}\"", rust, ident
    if optional_presence:
        return f"{scalar}, optional, tag = \"{tag}\"", \
            f"::core::option::Option<{rust}>", ident
    return f"{scalar}, tag = \"{tag}\"", rust, ident


def map_field_rust(symbols, field, entry, tag: str, ident: str):
    """Renders a `map<K, V>` field from its MapEntry descriptor."""
    F = descriptor_pb2.FieldDescriptorProto
    key_field = next(f for f in entry.field if f.number == 1)
    value_field = next(f for f in entry.field if f.number == 2)
    assert key_field.type in MAP_KEY_ATTR, f"unsupported map key {key_field.type}"
    key_attr, key_rust = MAP_KEY_ATTR[key_field.type]
    if value_field.type == F.TYPE_MESSAGE:
        value_attr = "message"
        if value_field.type_name in EXTERN_TYPES:
            value_rust = EXTERN_TYPES[value_field.type_name]
        else:
            value_rust = symbols[value_field.type_name].rust_path
    elif value_field.type == F.TYPE_ENUM:
        raise AssertionError(f"enum map values are not supported by prost: {entry.name}")
    else:
        value_attr = SCALAR_ATTR[value_field.type]
        value_rust = SCALAR_RUST[value_field.type]
    attr = f"map = \"{key_attr}, {value_attr}\", tag = \"{tag}\""
    return attr, f"::std::collections::HashMap<{key_rust}, {value_rust}>", ident


def emit_oneof(lines, symbols, owner_full: str, group, indent: int, boxed) -> None:
    pad = "    " * indent
    enum_name = upper_camel(group["decl"].name)
    lines.append(f"{pad}#[derive(Clone, PartialEq, ::prost::Oneof)]")
    lines.append(f"{pad}#[allow(clippy::large_enum_variant)]")
    lines.append(f"{pad}pub enum {enum_name} {{")
    for field in group["members"]:
        attr, rtype, _ = field_rust(symbols, owner_full, field, boxed, oneof_member=True)
        variant = upper_camel(field.name)
        if variant in ("Self",):
            variant += "_"
        lines.append(f"{pad}    #[prost({attr})]")
        lines.append(f"{pad}    {variant}({rtype}),")
    lines.append(f"{pad}}}")


def write_mod_tree() -> None:
    (OUT_DIR / "mod.rs").write_text(
        header_of() + "pub mod catalog;\n"
        "pub mod services;\n"
        "pub mod tokuly;\n")
    tokuly_dir = OUT_DIR / "tokuly"
    domains = sorted(p.stem for p in tokuly_dir.iterdir() if p.is_dir())
    with open(OUT_DIR / "tokuly.rs", "w") as fh:
        fh.write(header_of())
        for domain in domains:
            fh.write(f"pub mod {domain};\n")
    # One mod file per domain directory, declaring each version module found.
    for domain in domains:
        domain_dir = tokuly_dir / domain
        if not domain_dir.is_dir():
            continue
        versions = sorted(p.stem for p in domain_dir.iterdir() if p.suffix == ".rs")
        assert versions, f"no version modules under {domain_dir}"
        with open(tokuly_dir / (domain + ".rs"), "w") as fh:
            fh.write(header_of())
            for version in versions:
                fh.write(f"pub mod {version};\n")


def header_of() -> str:
    return ("// Code generated by sdk/rust/codegen/generate.py. DO NOT EDIT.\n\n")


def write_services(symbols: dict[str, Symbol], catalog, sha: str) -> None:
    camel = {(s["name"], m["name"]): m["camelName"]
             for s in catalog["services"] for m in s["methods"]}
    paths = {(s["name"], m["name"]): m["path"]
             for s in catalog["services"] for m in s["methods"]}
    kinds = {(s["name"], m["name"]): m["kind"]
             for s in catalog["services"] for m in s["methods"]}

    # Name collisions (e.g. two ClipServices in different domains) are
    # resolved by qualifying with the domain: LiveClipService/NotesClipService.
    from collections import Counter as _Counter
    short_counts = _Counter(s["name"].split(".")[-1] for s in catalog["services"])
    struct_name: dict[str, str] = {}
    accessor: dict[str, str] = {}
    for service in catalog["services"]:
        short = service["name"].split(".")[-1]
        domain = upper_camel(service["name"].split(".")[1])
        struct_name[service["name"]] = short if short_counts[short] == 1 else f"{domain}{short}"
    assert len(set(struct_name.values())) == len(struct_name), "client struct collision"
    for service in catalog["services"]:
        accessor[service["name"]] = snake(struct_name[service["name"]])
    assert len(set(accessor.values())) == len(accessor), "accessor collision"

    lines = [header_of()
             + "//! Typed per-service clients generated from the RPC catalog.\n"
             + "//!\n"
             + "//! Every service exposes one async method per RPC. Unary RPCs\n"
             + "//! return the decoded response; server-streaming RPCs return a\n"
             + "//! [`crate::ResponseStream`] of decoded responses.\n",
             "use futures_core::Stream;",
             ""]
    total = 0
    for service in catalog["services"]:
        full_service = service["name"]
        short = struct_name[service["name"]]
        client = f"{short}Client"
        lines.append(f"/// Typed client for `{full_service}`.")
        lines.append("#[derive(Debug, Clone, Copy)]")
        lines.append(f"pub struct {client}<'a> {{")
        lines.append("    inner: &'a crate::TokulyClient,")
        lines.append("}")
        lines.append(f"impl<'a> {client}<'a> {{")
        lines.append("    pub(crate) fn new(inner: &'a crate::TokulyClient) -> Self { Self { inner } }")
        seen_methods: set[str] = set()
        for method in service["methods"]:
            name = method["name"]
            key = (full_service, name)
            rust_method = method_snake(camel[key])
            assert rust_method not in seen_methods, f"dup method {key}"
            seen_methods.add(rust_method)
            req = symbols["." + method["requestType"]]
            res = symbols["." + method["responseType"]]
            assert req.kind == "message" and res.kind == "message"
            doc_path = paths[key]
            lines.append(f"    /// Calls `{doc_path}`.")
            if kinds[key] == "unary":
                lines.append(f"    pub async fn {rust_method}(")
                lines.append(f"        &self,")
                lines.append(f"        request: {req.rust_path},")
                lines.append(f"    ) -> ::core::result::Result<{res.rust_path}, crate::TokulyError> {{")
                lines.append(f"        self.inner")
                lines.append(f"            .call_unary(\"{full_service}\", \"{name}\", "
                             f"\"{method['requestType']}\", \"{method['responseType']}\", &request)")
                lines.append("            .await")
                lines.append("    }")
            else:
                lines.append(f"    pub async fn {rust_method}(")
                lines.append(f"        &self,")
                lines.append(f"        request: {req.rust_path},")
                lines.append("    ) -> ::core::result::Result<")
                lines.append(f"        crate::ResponseStream<{res.rust_path}>,")
                lines.append("        crate::TokulyError,")
                lines.append("    > {")
                lines.append(f"        self.inner")
                lines.append(f"            .call_streaming(\"{full_service}\", \"{name}\", "
                             f"\"{method['requestType']}\", \"{method['responseType']}\", &request)")
                lines.append("            .await")
                lines.append("    }")
            total += 1
        lines.append("}")
        lines.append("")

    lines.append("impl crate::TokulyClient {")
    for service in catalog["services"]:
        full_service = service["name"]
        short = struct_name[service["name"]]
        lines.append(f"    /// Returns the typed client for `{full_service}`.")
        lines.append(f"    pub fn {accessor[full_service]}(&self) -> {short}Client<'_> {{")
        lines.append(f"        {short}Client::new(self)")
        lines.append("    }")
    lines.append("}")
    lines.append("")
    lines.append("/// Compile-time assertions keep generation honest.")
    lines.append("#[allow(dead_code)]")
    lines.append("fn _assert_stream_is_object_safe(")
    lines.append("    s: &dyn Stream<Item = ::core::result::Result<(), crate::TokulyError>>,")
    lines.append(") {")
    lines.append("    let _ = s;")
    lines.append("}")

    (OUT_DIR / "services.rs").write_text("\n".join(lines))
    # Counts come from the catalog itself: the generated clients must cover
    # every catalog entry, and the catalog's own totals must be consistent.
    assert total == catalog["methodCount"], f"method count {total}"
    assert total == sum(len(s["methods"]) for s in catalog["services"])
    assert len(catalog["services"]) == catalog["serviceCount"]


def write_catalog(catalog, sha: str) -> None:
    lines = [header_of()
             + "//! RPC catalog metadata generated from `sdk/catalog/rpcs.json`.\n",
             f"/// Descriptor SHA-256 shared with `sdk/ir` and `sdk/catalog`.",
             f"pub const DESCRIPTOR_SHA256: &str = \"{sha}\";",
             "/// Number of services in the catalog.",
             f"pub const SERVICE_COUNT: usize = {catalog['serviceCount']};",
             "/// Number of RPCs in the catalog.",
             f"pub const METHOD_COUNT: usize = {catalog['methodCount']};",
             "",
             "/// Metadata for a single RPC.",
             "#[derive(Debug, Clone, Copy, PartialEq, Eq)]",
             "pub struct RpcInfo {",
             "    /// Fully-qualified service name.",
             "    pub service: &'static str,",
             "    /// RPC name.",
             "    pub method: &'static str,",
             "    /// Connect path (`/service/Method`).",
             "    pub path: &'static str,",
             "    /// `true` for server-streaming RPCs.",
             "    pub server_streaming: bool,",
             "    /// Fully-qualified request message name.",
             "    pub request: &'static str,",
             "    /// Fully-qualified response message name.",
             "    pub response: &'static str,",
             "}",
             "",
             "/// Every RPC in the Tokuly API surface.",
             "pub const RPCS: &[RpcInfo] = &[",
             ]
    for service in catalog["services"]:
        for method in service["methods"]:
            streaming = "true" if method["kind"] == "server_streaming" else "false"
            lines.append(
                f"    RpcInfo {{ service: \"{service['name']}\", "
                f"method: \"{method['name']}\", path: \"{method['path']}\", "
                f"server_streaming: {streaming}, "
                f"request: \"{method['requestType']}\", "
                f"response: \"{method['responseType']}\" }},")
    lines.append("];")
    lines.append("")
    lines.append("/// Fully-qualified names of every service.")
    lines.append("pub const SERVICES: &[&str] = &[")
    for service in catalog["services"]:
        lines.append(f"    \"{service['name']}\",")
    lines.append("];")
    (OUT_DIR / "catalog.rs").write_text("\n".join(lines))


if __name__ == "__main__":
    sys.exit(main())

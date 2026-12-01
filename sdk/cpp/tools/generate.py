#!/usr/bin/env python3
"""Tokuly C++ SDK code generator.

Reads the compiler-validated intermediate representation produced from the
protobuf FileDescriptorSet — sdk/ir/api.json (messages, enums, services) and
sdk/catalog/rpcs.json (RPC index) — and emits typed C++ headers under
include/tokuly/generated/:

  include/tokuly/generated/types_<proto>.hpp     one per .proto file
  include/tokuly/generated/services_<proto>.hpp  one per .proto file
  include/tokuly/generated/types.hpp             umbrella of all types_*.hpp
  include/tokuly/generated/services.hpp          umbrella of all services_*.hpp
  include/tokuly/generated/catalog.hpp           service/method descriptor table

Nothing is parsed from .proto text: descriptors.bin -> api.json is the only
source of truth. Generated files are NOT committed: the Makefile and
CMakeLists.txt run this script as part of the build, so a fresh checkout
always reflects the current sdk/ir + sdk/catalog. (include/tokuly/tokuly.hpp
is a hand-written static umbrella and is left untouched.)

Usage: python3 tools/generate.py   (run from sdk/cpp/)
"""
import json
import os
import re
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
CPP_ROOT = os.path.dirname(HERE)
SDK_ROOT = os.path.dirname(CPP_ROOT)
API_JSON = os.path.join(SDK_ROOT, "ir", "api.json")
RPCS_JSON = os.path.join(SDK_ROOT, "catalog", "rpcs.json")
OUT_DIR = os.path.join(CPP_ROOT, "include", "tokuly", "generated")

GENERATOR_VERSION = "cpp-generate/1"

CPP_KEYWORDS = {
    "alignas", "alignof", "and", "and_eq", "asm", "auto", "bitand", "bitor",
    "bool", "break", "case", "catch", "char", "char8_t", "char16_t",
    "char32_t", "class", "compl", "concept", "const", "consteval",
    "constexpr", "const_cast", "continue", "co_await", "co_return",
    "co_yield", "decltype", "default", "delete", "do", "double",
    "dynamic_cast", "else", "enum", "explicit", "export", "extern",
    "false", "float", "for", "friend", "goto", "if", "inline", "int",
    "long", "mutable", "namespace", "new", "noexcept", "not", "not_eq",
    "nullptr", "operator", "or", "or_eq", "private", "protected", "public",
    "register", "reinterpret_cast", "requires", "return", "short", "signed",
    "sizeof", "static", "static_assert", "static_cast", "struct", "switch",
    "template", "this", "thread_local", "throw", "true", "try", "typedef",
    "typeid", "typename", "union", "unsigned", "using", "virtual", "void",
    "volatile", "wchar_t", "while", "xor", "xor_eq",
}

SCALAR_CPP = {
    "int32": "int32_t",
    "uint32": "uint32_t",
    "int64": "int64_t",
    "uint64": "uint64_t",
    "bool": "bool",
    "double": "double",
    "string": "std::string",
    "bytes": "::tokuly::Bytes",
}

WELL_KNOWN = {
    "google.protobuf.Timestamp": "::tokuly::Timestamp",
}


def sanitize(name):
    return name + "_" if name in CPP_KEYWORDS else name


def camel(name):
    parts = name.split("_")
    return parts[0] + "".join(p[:1].upper() + p[1:] for p in parts[1:]) if name else name


def pascal(name):
    return "".join(p[:1].upper() + p[1:] for p in name.split("_")) if name else name


def namespaces(package):
    return package.split(".")


def ns_open(package):
    return "".join("namespace %s {\n" % p for p in namespaces(package))


def ns_close(package):
    return "".join("}  // namespace %s\n" % p for p in reversed(namespaces(package)))


def cpp_ref(full_name, messages, enums):
    """Fully qualified C++ type for a message/enum fullName (nested aware)."""
    info = messages.get(full_name, enums.get(full_name))
    if info is None:
        return None
    package = info["package"] if "package" in info else full_name.rsplit(".", 1)[0]
    # Walk up: parent is the longest proper prefix that is a known message/enum.
    chain = [info["name"]]
    rest = full_name[: -len(info["name"]) - 1]
    while True:
        parent = messages.get(rest, enums.get(rest))
        if parent is None:
            break
        chain.append(parent["name"])
        rest = rest[: -len(parent["name"]) - 1]
    scope = "::".join(namespaces(package)) + "::" + "::".join(reversed(chain))
    return "::" + scope


def load():
    with open(API_JSON, encoding="utf-8") as f:
        api = json.load(f)
    with open(RPCS_JSON, encoding="utf-8") as f:
        catalog = json.load(f)
    return api, catalog


def field_cpp_type(field, messages, enums, for_member=True):
    """Returns (cpp_type, needs_wrapper) for a field element position."""
    kind = field["kind"]
    if kind in SCALAR_CPP:
        return SCALAR_CPP[kind], False
    if kind == "enum":
        ref = cpp_ref(field["typeName"], messages, enums)
        assert ref, "unknown enum %s" % field["typeName"]
        return ref, False
    if kind == "message":
        tname = field["typeName"]
        if tname in WELL_KNOWN:
            return WELL_KNOWN[tname], False
        if tname in messages and messages[tname].get("mapEntry"):
            return None, False  # handled by map logic
        ref = cpp_ref(tname, messages, enums)
        assert ref, "unknown message %s" % tname
        return ref, True
    raise AssertionError("unsupported field kind %s" % kind)


def map_key_value(field, messages, enums):
    entry = messages[field["typeName"]]
    key_f = next(f for f in entry["fields"] if f["name"] == "key")
    val_f = next(f for f in entry["fields"] if f["name"] == "value")
    key_cpp, _ = field_cpp_type(key_f, messages, enums)
    val_cpp, val_wrap = field_cpp_type(val_f, messages, enums)
    if val_wrap:
        val_cpp = "std::unique_ptr<%s>" % val_cpp
    return key_cpp, val_cpp


def emit_enum_def(enum, out):
    out.append("enum class %s : int32_t {\n" % enum["name"])
    seen_numbers = set()
    for v in enum["values"]:
        if v["number"] in seen_numbers:
            continue  # alias: keep the canonical first name
        seen_numbers.add(v["number"])
        out.append("  %s = %d,\n" % (v["name"], v["number"]))
    out.append("};\n\n")


def emit_enum_serde(package, enum, out):
    fq = "::" + "::".join(namespaces(package)) + "::" + enum["name"]
    out.append("inline ::tokuly::Json toJsonValue(%s value) {\n" % fq)
    out.append("  switch (value) {\n")
    seen = set()
    for v in enum["values"]:
        if v["number"] in seen:
            continue
        seen.add(v["number"])
        out.append('    case %s::%s: return ::tokuly::Json("%s");\n' % (fq, v["name"], v["name"]))
    out.append("    default: break;\n  }\n")
    out.append("  return ::tokuly::Json(static_cast<int64_t>(value));\n}\n")
    out.append("inline void fromJsonValue(const ::tokuly::Json& json, %s& out) {\n" % fq)
    out.append("  if (json.is_string()) {\n")
    out.append("    const std::string& name = json.as_string();\n")
    seen = set()
    for v in enum["values"]:
        if v["number"] in seen:
            continue
        seen.add(v["number"])
        out.append('    if (name == "%s") { out = %s::%s; return; }\n' % (v["name"], fq, v["name"]))
    out.append('    throw ::tokuly::JsonError("unknown enum name: " + name);\n  }\n')
    out.append("  if (!json.is_number()) throw ::tokuly::JsonError(\"expected enum\");\n")
    out.append("  out = static_cast<%s>(json.as_int());\n}\n\n" % fq)


def classify_oneofs(message):
    """Groups fields by oneof. Returns (synthetic_optional_fields, real_oneofs).

    real_oneofs: list of (oneof_name, [fields]). A oneof whose name starts
    with '_' and holds a single proto3-optional field is synthetic and maps
    to std::optional instead.
    """
    by_index = {}
    for f in message["fields"]:
        if "oneofIndex" in f:
            by_index.setdefault(f["oneofIndex"], []).append(f)
    synthetic = set()
    real = []
    for i, name in enumerate(message.get("oneofs", [])):
        fields = by_index.get(i, [])
        if name.startswith("_") and len(fields) == 1:
            synthetic.add(fields[0]["name"])
        else:
            real.append((name, fields))
    return synthetic, real


def member_decl(field, messages, enums, synthetic):
    fname = sanitize(field["name"])
    is_map = field["kind"] == "message" and field.get("mapEntry") and \
        field["typeName"] in messages and messages[field["typeName"]].get("mapEntry")
    if field["cardinality"] == "repeated" and not is_map:
        cpp, wrap = field_cpp_type(field, messages, enums)
        if wrap:
            return "std::vector<std::unique_ptr<%s>> %s;\n" % (cpp, fname)
        return "std::vector<%s> %s;\n" % (cpp, fname)
    if is_map:
        key_cpp, val_cpp = map_key_value(field, messages, enums)
        return "std::map<%s, %s> %s;\n" % (key_cpp, val_cpp, fname)
    if "oneofIndex" in field and field["name"] not in synthetic:
        return None  # emitted inside the variant
    cpp, wrap = field_cpp_type(field, messages, enums)
    if wrap:
        return "std::unique_ptr<%s> %s;\n" % (cpp, fname)
    if field.get("proto3Optional") or field["name"] in synthetic:
        return "std::optional<%s> %s;\n" % (cpp, fname)
    if cpp == "::tokuly::Bytes":
        return "::tokuly::Bytes %s;\n" % fname
    # Value-initialize so absent JSON keys decode to proto3 zero values.
    return "%s %s{};\n" % (cpp, fname)


def emit_to_json(message, fq, messages, enums, synthetic, real_oneofs, out):
    out.append("inline ::tokuly::Json toJsonValue(const %s& value) {\n" % fq)
    if not message["fields"] and not real_oneofs:
        out.append("  (void)value;\n")
    out.append("  ::tokuly::Json obj = ::tokuly::Json::object();\n")
    for f in message["fields"]:
        fname = sanitize(f["name"])
        key = f["jsonName"]
        is_map = f["kind"] == "message" and f.get("mapEntry") and \
            f["typeName"] in messages and messages[f["typeName"]].get("mapEntry")
        if f["cardinality"] == "repeated" and not is_map:
            out.append('  if (!value.%s.empty()) obj["%s"] = toJsonValue(value.%s);\n'
                       % (fname, key, fname))
            continue
        if is_map:
            out.append('  if (!value.%s.empty()) obj["%s"] = toJsonValue(value.%s);\n'
                       % (fname, key, fname))
            continue
        if "oneofIndex" in f and f["name"] not in synthetic:
            continue  # handled in the oneof block
        cpp, wrap = field_cpp_type(f, messages, enums)
        if wrap:
            out.append('  if (value.%s) obj["%s"] = toJsonValue(*value.%s);\n'
                       % (fname, key, fname))
        elif f.get("proto3Optional") or f["name"] in synthetic:
            out.append('  if (value.%s) obj["%s"] = toJsonValue(*value.%s);\n'
                       % (fname, key, fname))
        else:
            # Implicit-presence fields serialize in canonical protoJSON form:
            # zero/empty values are omitted (an absent key and an explicit
            # default decode to the same message).
            kind = f["kind"]
            if kind in ("int32", "uint32", "int64", "uint64", "bool", "double"):
                out.append('  if (value.%s != 0) obj["%s"] = toJsonValue(value.%s);\n'
                           % (fname, key, fname))
            elif kind in ("string",):
                out.append('  if (!value.%s.empty()) obj["%s"] = toJsonValue(value.%s);\n'
                           % (fname, key, fname))
            elif kind == "bytes":
                out.append('  if (!value.%s.data.empty()) obj["%s"] = toJsonValue(value.%s);\n'
                           % (fname, key, fname))
            elif kind == "enum":
                out.append('  if (static_cast<int32_t>(value.%s) != 0) obj["%s"] = toJsonValue(value.%s);\n'
                           % (fname, key, fname))
            elif cpp in ("::tokuly::Timestamp",):
                out.append('  if (value.%s.seconds != 0 || value.%s.nanos != 0) '
                           'obj["%s"] = toJsonValue(value.%s);\n' % (fname, fname, key, fname))
            else:
                out.append('  obj["%s"] = toJsonValue(value.%s);\n' % (key, fname))
    for oneof_name, fields in real_oneofs:
        member = sanitize(oneof_name)
        case_enum = pascal(oneof_name) + "Case"
        for f in fields:
            fname = sanitize(f["name"])
            wrapper = "%s::Oneof_%s_%s" % (fq, oneof_name, f["name"])
            out.append('  if (auto* alt = std::get_if<%s>(&value.%s)) {\n' % (wrapper, member))
            _, wrap = field_cpp_type(f, messages, enums)
            if wrap:
                out.append('    if (alt->value) obj["%s"] = toJsonValue(*alt->value);\n'
                           % f["jsonName"])
            else:
                out.append('    obj["%s"] = toJsonValue(alt->value);\n' % f["jsonName"])
            out.append("  }\n")
    out.append("  return obj;\n}\n")


def emit_from_json(message, fq, messages, enums, synthetic, real_oneofs, out):
    out.append("inline void fromJsonValue(const ::tokuly::Json& json, %s& out) {\n" % fq)
    out.append("  if (!json.is_object()) throw ::tokuly::JsonError(\"expected object\");\n")
    if not message["fields"] and not real_oneofs:
        out.append("  (void)out;\n}\n")
        return
    for f in message["fields"]:
        fname = sanitize(f["name"])
        key = f["jsonName"]
        if "oneofIndex" in f and f["name"] not in synthetic:
            continue
        out.append('  if (json.contains("%s")) fromJsonValue(json["%s"], out.%s);\n'
                   % (key, key, fname))
    for oneof_name, fields in real_oneofs:
        member = sanitize(oneof_name)
        for f in fields:
            fname = sanitize(f["name"])
            wrapper = "%s::Oneof_%s_%s" % (fq, oneof_name, f["name"])
            cpp, wrap = field_cpp_type(f, messages, enums)
            out.append('  if (json.contains("%s")) {\n' % f["jsonName"])
            if wrap:
                out.append('    auto tmp = std::make_unique<%s>();\n' % cpp)
                out.append('    fromJsonValue(json["%s"], *tmp);\n' % f["jsonName"])
                out.append('    out.%s = %s{std::move(tmp)};\n' % (member, wrapper))
            else:
                out.append('    %s alt;\n' % wrapper)
                out.append('    fromJsonValue(json["%s"], alt.value);\n' % f["jsonName"])
                out.append('    out.%s = std::move(alt);\n' % member)
            out.append("  }\n")
    out.append("}\n")


def emit_struct(message, messages, enums, children, out):
    name = message["name"]
    out.append("struct %s {\n" % name)
    # Nested types (in practice only map entries, which are never referenced
    # by name from field declarations) are defined before the members.
    for child in children.get(message["fullName"], []):
        if child[0] == "message":
            emit_struct(child[1], messages, enums, children, out)
        else:
            emit_enum_def(child[1], out)
    synthetic, real_oneofs = classify_oneofs(message)
    for f in message["fields"]:
        decl = member_decl(f, messages, enums, synthetic)
        if decl is not None:
            out.append("  " + decl)
    for oneof_name, fields in real_oneofs:
        case_enum = pascal(oneof_name) + "Case"
        for f in fields:
            cpp, wrap = field_cpp_type(f, messages, enums)
            member_type = "std::unique_ptr<%s>" % cpp if wrap else cpp
            out.append("  struct Oneof_%s_%s { %s value; };\n" % (oneof_name, f["name"], member_type))
        out.append("  enum class %s { kNone = 0" % case_enum)
        for f in fields:
            out.append(", k%s" % pascal(f["name"]))
        out.append(" };\n")
        variants = ["std::monostate"] + ["Oneof_%s_%s" % (oneof_name, f["name"]) for f in fields]
        out.append("  std::variant<%s> %s;\n" % (", ".join(variants), sanitize(oneof_name)))
        out.append("  %s %s_case() const {\n" % (case_enum, sanitize(oneof_name)))
        for i, f in enumerate(fields):
            wrapper = "Oneof_%s_%s" % (oneof_name, f["name"])
            out.append("    if (std::holds_alternative<%s>(%s)) return %s::k%s;\n"
                       % (wrapper, sanitize(oneof_name), case_enum, pascal(f["name"])))
        out.append("    return %s::kNone;\n  }\n" % case_enum)
    out.append("};\n\n")


def all_structs_recursive(message, children):
    """Yields message infos: the message itself, then nested descendants."""
    yield message
    for kind, child in children.get(message["fullName"], []):
        if kind == "message":
            yield from all_structs_recursive(child, children)


def emit_file_types(proto_file, file_messages, file_enums, messages, enums, file_of,
                    children, top_level):
    base = os.path.basename(proto_file).replace(".proto", "")
    lines = []
    lines.append("// GENERATED — do not edit. Regenerate with: python3 tools/generate.py\n")
    lines.append("// Source: sdk/ir/api.json (%s), generator %s\n" % (proto_file, GENERATOR_VERSION))
    lines.append("#pragma once\n\n")
    lines.append("#include <cstdint>\n#include <map>\n#include <memory>\n#include <optional>\n")
    lines.append("#include <string>\n#include <variant>\n#include <vector>\n\n")
    lines.append('#include "tokuly/error.hpp"\n#include "tokuly/json.hpp"\n')
    lines.append('#include "tokuly/types.hpp"\n')
    deps = set()
    for m in file_messages:
        for f in m["fields"]:
            for ref in ref_types(f, messages):
                dep_file = file_of.get(ref)
                if dep_file and dep_file != proto_file:
                    deps.add(os.path.basename(dep_file).replace(".proto", ""))
    for dep in sorted(deps):
        lines.append('#include "tokuly/generated/types_%s.hpp"\n' % dep)
    lines.append("\n")
    # Group top-level definitions by package. Types in this file may share a
    # file but declare different packages, so group first.
    by_package = {}
    for m in file_messages:
        if not top_level.get(m["fullName"], True):
            continue  # emitted nested inside its parent
        by_package.setdefault(package_of(m["fullName"], messages), []).append(("message", m))
    for e in file_enums:
        if not top_level.get(e["fullName"], True):
            continue
        by_package.setdefault(package_of(e["fullName"], messages), []).append(("enum", e))
    for package in sorted(by_package):
        lines.append(ns_open(package))
        # Forward declarations first: every member position tolerates an
        # incomplete (but declared) struct, so definition order is free and
        # even cyclic references compile.
        for kind, item in sorted(by_package[package], key=lambda kv: kv[1]["name"]):
            if kind == "message":
                lines.append("struct %s;\n" % item["name"])
        # Pull the generic helpers into this scope: without this, the
        # declarations below would hide the tokuly:: overloads for
        # unqualified lookup from inside this namespace.
        lines.append("using ::tokuly::toJsonValue;\nusing ::tokuly::fromJsonValue;\n")
        for kind, item in sorted(by_package[package], key=lambda kv: (kv[0] != "enum", kv[1]["name"])):
            if kind == "enum":
                emit_enum_def(item, lines)
            else:
                emit_struct(item, messages, enums, children, lines)
        # Serde overloads live in the message's own (innermost) namespace so
        # that dependent calls from the generic container helpers in
        # tokuly/types.hpp resolve through argument-dependent lookup even
        # when the overload is declared after the helper template. Forward
        # declarations precede definitions so same-file ordering is free.
        serde_enums = []
        serde_structs = []
        for kind, item in sorted(by_package[package], key=lambda kv: (kv[0] != "enum", kv[1]["name"])):
            if kind == "enum":
                fq = "::" + "::".join(namespaces(package)) + "::" + item["name"]
                serde_enums.append((item, fq))
        for kind, item in sorted(by_package[package], key=lambda kv: (kv[0] != "enum", kv[1]["name"])):
            if kind != "message":
                continue
            for struct_info in all_structs_recursive(item, children):
                fq = cpp_ref(struct_info["fullName"], messages, enums)
                serde_structs.append((struct_info, fq))
        for item, fq in serde_enums:
            lines.append("inline ::tokuly::Json toJsonValue(%s value);\n" % fq)
            lines.append("inline void fromJsonValue(const ::tokuly::Json& json, %s& out);\n" % fq)
        for struct_info, fq in serde_structs:
            lines.append("inline ::tokuly::Json toJsonValue(const %s& value);\n" % fq)
            lines.append("inline void fromJsonValue(const ::tokuly::Json& json, %s& out);\n" % fq)
            lines.append("inline bool operator==(const %s& a, const %s& b);\n" % (fq, fq))
            lines.append("inline bool operator!=(const %s& a, const %s& b);\n" % (fq, fq))
        lines.append("\n")
        for item, fq in serde_enums:
            emit_enum_serde(package, item, lines)
        for struct_info, fq in serde_structs:
            synthetic, real = classify_oneofs(struct_info)
            emit_to_json(struct_info, fq, messages, enums, synthetic, real, lines)
            emit_from_json(struct_info, fq, messages, enums, synthetic, real, lines)
            lines.append(
                "inline bool operator==(const %s& a, const %s& b) {\n"
                "  return toJsonValue(a) == toJsonValue(b);\n}\n"
                "inline bool operator!=(const %s& a, const %s& b) { return !(a == b); }\n\n"
                % (fq, fq, fq, fq))
        lines.append(ns_close(package))
        lines.append("\n")
    return base, "".join(lines)


def ref_types(field, messages):
    refs = []
    if field["kind"] in ("message", "enum") and field.get("typeName"):
        tname = field["typeName"]
        if tname in WELL_KNOWN:
            return refs
        target = messages.get(tname)
        if target is not None and target.get("mapEntry"):
            for ef in target["fields"]:
                if ef["kind"] in ("message", "enum") and ef.get("typeName") not in WELL_KNOWN:
                    refs.append(ef["typeName"])
        else:
            refs.append(tname)
    return refs


def package_of(full_name, messages):
    info = messages.get(full_name)
    if info is not None and "package" in info:
        return info["package"]
    # enums carry their package too; fall back to stripping the last 2 parts
    return full_name.rsplit(".", 1)[0]


def emit_services(proto_file, file_services, messages, enums, file_of):
    base = os.path.basename(proto_file).replace(".proto", "")
    lines = []
    lines.append("// GENERATED — do not edit. Regenerate with: python3 tools/generate.py\n")
    lines.append("// Source: sdk/ir/api.json (%s), generator %s\n" % (proto_file, GENERATOR_VERSION))
    lines.append("#pragma once\n\n")
    lines.append("#include <functional>\n#include <string>\n#include <vector>\n\n")
    lines.append('#include "tokuly/client.hpp"\n')
    deps = set()
    for svc in file_services:
        for m in svc["methods"]:
            for tname in (m["requestType"], m["responseType"]):
                dep_file = file_of.get(tname)
                if dep_file:
                    deps.add(os.path.basename(dep_file).replace(".proto", ""))
    for dep in sorted(deps):
        lines.append('#include "tokuly/generated/types_%s.hpp"\n' % dep)
    lines.append("\n")
    for svc in file_services:
        package = svc["package"]
        lines.append(ns_open(package))
        lines.append("// %s — %d RPCs.\n" % (svc["fullName"], len(svc["methods"])))
        lines.append("class %sClient {\n public:\n" % svc["name"])
        lines.append("  explicit %sClient(::tokuly::Client& client) : client_(client) {}\n\n" % svc["name"])
        lines.append('  static const char* service_name() { return "%s"; }\n\n' % svc["fullName"])
        for m in svc["methods"]:
            req = cpp_ref(m["requestType"], messages, enums)
            resp = cpp_ref(m["responseType"], messages, enums)
            method = sanitize(m["camelName"])
            if m["kind"] == "unary":
                lines.append("  %s %s(const %s& request) {\n" % (resp, method, req))
                lines.append('    return client_.call<%s, %s>("%s", request);\n  }\n'
                             % (req, resp, m["path"]))
            else:
                lines.append("  template <typename Callback>\n")
                lines.append("  void %s(const %s& request, Callback&& on_message) {\n" % (method, req))
                lines.append('    client_.call_streaming<%s, %s>("%s", request,\n' % (req, resp, m["path"]))
                lines.append('        std::forward<Callback>(on_message));\n  }\n')
                lines.append("  std::vector<%s> %s_all(const %s& request) {\n" % (resp, method, req))
                lines.append('    return client_.call_streaming_collect<%s, %s>("%s", request);\n  }\n'
                             % (req, resp, m["path"]))
        lines.append("\n private:\n  ::tokuly::Client& client_;\n};\n\n")
        lines.append(ns_close(package))
        lines.append("\n")
    return base, "".join(lines)


def emit_catalog(api, catalog):
    sha = api["descriptorSha256"]
    assert catalog["descriptorSha256"] == sha, "catalog/IR descriptor mismatch"
    services = catalog["services"]
    method_total = sum(len(s["methods"]) for s in services)
    assert method_total == catalog["methodCount"] == api["summary"]["rpcCount"], "RPC count drift"
    lines = []
    lines.append("// GENERATED — do not edit. Regenerate with: python3 tools/generate.py\n")
    lines.append("// descriptorSha256: %s, generator %s\n" % (sha, GENERATOR_VERSION))
    lines.append("#pragma once\n\n#include <cstddef>\n#include <string>\n\n")
    lines.append('#include "tokuly/rpc.hpp"\n\nnamespace tokuly {\nnamespace generated {\n\n')
    lines.append('inline const char* kDescriptorSha256 = "%s";\n' % sha)
    lines.append("inline const size_t kServiceCount = %d;\n" % len(services))
    lines.append("inline const size_t kMethodCount = %d;\n\n" % method_total)
    lines.append("inline const RpcInfo kRpcs[] = {\n")
    method_lists = {}
    for svc in services:
        entries = []
        for m in svc["methods"]:
            entries.append(m)
            lines.append('    {"%s", "%s", "%s", "%s", %s, "%s", "%s"},\n'
                         % (svc["name"], m["name"], m["camelName"], m["path"],
                            "true" if m["kind"] != "unary" else "false",
                            m["requestType"], m["responseType"]))
        method_lists[svc["name"]] = entries
    lines.append("};\n\n")
    lines.append("inline const ServiceInfo kServices[] = {\n")
    offset = 0
    for svc in services:
        count = len(svc["methods"])
        lines.append('    {"%s", kRpcs + %d, %d},\n' % (svc["name"], offset, count))
        offset += count
    lines.append("};\n\n")
    lines.append("inline const RpcInfo* find_rpc(const std::string& service, const std::string& method) {\n")
    lines.append("  for (const auto& rpc : kRpcs) {\n")
    lines.append("    if (service == rpc.service && method == rpc.method) return &rpc;\n  }\n")
    lines.append("  return nullptr;\n}\n\n")
    lines.append("}  // namespace generated\n}  // namespace tokuly\n")
    return "".join(lines)


def main():
    api, catalog = load()
    messages = api["messages"]
    enums = api["enums"]
    known = set(messages) | set(enums)

    def package_for(full):
        # Strip nested type names (longest known prefix walk); what remains
        # after removing the top-level type name is the proto package.
        node = full
        while node in known:
            node = node.rsplit(".", 1)[0]
        return node

    # Attach packages to messages/enums from the nesting structure.
    for full, m in list(messages.items()) + list(enums.items()):
        if "package" not in m:
            m["package"] = package_for(full)
    file_of = {}
    for full, m in messages.items():
        file_of[full] = m["file"]
    for full, e in enums.items():
        file_of[full] = e["file"]

    by_file_messages = {}
    for full, m in messages.items():
        if m.get("mapEntry"):
            by_file_messages.setdefault(m["file"], []).append(m)
        else:
            by_file_messages.setdefault(m["file"], []).append(m)
    by_file_enums = {}
    for full, e in enums.items():
        by_file_enums.setdefault(e["file"], []).append(e)

    # Nesting: parent fullName -> [(kind, info)] for messages/enums whose
    # parent is another message (in practice: map entries). Nested types are
    # defined inside their parent struct.
    children = {}
    top_level = {}
    for full in list(messages) + list(enums):
        node = full.rsplit(".", 1)[0]
        parent = None
        while node:
            if node in messages:
                parent = node
                break
            if node in enums or "." not in node:
                break
            node = node.rsplit(".", 1)[0]
        if parent is not None:
            kind = "message" if full in messages else "enum"
            children.setdefault(parent, []).append((kind, messages.get(full, enums.get(full))))
            top_level[full] = False
        else:
            top_level[full] = True
    services = api["services"]
    by_file_services = {}
    for full, svc in services.items():
        by_file_services.setdefault(svc["file"], []).append(svc)

    os.makedirs(OUT_DIR, exist_ok=True)
    type_headers = []
    service_headers = []
    warnings = []
    for proto_file in sorted(set(list(by_file_messages) + list(by_file_enums))):
        file_messages = sorted(by_file_messages.get(proto_file, []), key=lambda m: m["fullName"])
        file_enums = sorted(by_file_enums.get(proto_file, []), key=lambda e: e["fullName"])
        base, text = emit_file_types(proto_file, file_messages, file_enums, messages, enums, file_of,
                                      children, top_level)
        path = os.path.join(OUT_DIR, "types_%s.hpp" % base)
        with open(path, "w", encoding="utf-8") as f:
            f.write(text)
        type_headers.append("types_%s.hpp" % base)
    for proto_file in sorted(by_file_services):
        file_services = sorted(by_file_services[proto_file], key=lambda s: s["fullName"])
        base, text = emit_services(proto_file, file_services, messages, enums, file_of)
        path = os.path.join(OUT_DIR, "services_%s.hpp" % base)
        with open(path, "w", encoding="utf-8") as f:
            f.write(text)
        service_headers.append("services_%s.hpp" % base)

    with open(os.path.join(OUT_DIR, "catalog.hpp"), "w", encoding="utf-8") as f:
        f.write(emit_catalog(api, catalog))

    with open(os.path.join(OUT_DIR, "types.hpp"), "w", encoding="utf-8") as f:
        f.write("// GENERATED umbrella — do not edit.\n#pragma once\n\n")
        for h in type_headers:
            f.write('#include "tokuly/generated/%s"\n' % h)
    with open(os.path.join(OUT_DIR, "services.hpp"), "w", encoding="utf-8") as f:
        f.write("// GENERATED umbrella — do not edit.\n#pragma once\n\n")
        f.write('#include "tokuly/client.hpp"\n')
        for h in service_headers:
            f.write('#include "tokuly/generated/%s"\n' % h)

    n_types = len(messages) + len(enums)
    n_services = len(services)
    n_methods = sum(len(s["methods"]) for s in services.values())
    streaming = sum(1 for r in api["rpcs"] if r["kind"] != "unary")
    print("generated: %d types (%d messages incl. map entries, %d enums), %d services, %d methods (%d streaming)"
          % (n_types, len(messages), len(enums), n_services, n_methods, streaming))
    print("descriptor: %s" % api["descriptorSha256"])
    for w in warnings:
        print("warning: " + w, file=sys.stderr)


if __name__ == "__main__":
    main()

#!/usr/bin/env python3
"""Tokuly Java SDK code generator.

Source of truth: the compiler-validated ``sdk/ir/descriptors.bin``
(FileDescriptorSet). This script never parses ``.proto`` text.

Steps:
  1. Load ``descriptors.bin`` and cross-check service/RPC counts against
     ``sdk/ir/api.json`` and ``sdk/catalog/rpcs.json`` (fails on drift).
  2. Check that every RPC path used by ``sdk/contract/cases.json`` exists
     in the descriptors (fails on drift).
  3. Run ``protoc --java_out`` for the Tokuly protos (+ the vendored
     ``buf/validate`` dependency) into ``src/main/java``.
  4. Emit one typed client class per service into
     ``dev.tokuly.sdk.client.*``.
  5. Emit ``dev.tokuly.sdk.ServiceRegistry`` referencing every
     request/response message type, so ``javac`` itself proves that the
     whole API surface resolves to real generated protobuf types.

The generated sources are NOT committed: ``mvn package`` and ``build.sh``
run this script first (see the SDK README). ``--check`` performs only the
drift checks (steps 1-2) and writes nothing, for fast CI gating without a
protoc installation.

Usage:
  python3 tools/generate.py [--protoc protoc] [--wkt-include DIR]
  python3 tools/generate.py --check
"""

from __future__ import annotations

import argparse
import json
import os
import subprocess
import sys
from dataclasses import dataclass, field

REPO_ROOT_HINT = os.path.abspath(os.path.join(os.path.dirname(__file__), "..", "..", ".."))

try:
    from google.protobuf import descriptor_pb2
except ImportError as exc:  # pragma: no cover
    raise SystemExit("generate.py needs the Python 'protobuf' package: pip install protobuf") from exc

JAVA_KEYWORDS = {
    "abstract", "assert", "boolean", "break", "byte", "case", "catch", "char",
    "class", "const", "continue", "default", "do", "double", "else", "enum",
    "extends", "final", "finally", "float", "for", "goto", "if", "implements",
    "import", "instanceof", "int", "interface", "long", "native", "new",
    "package", "private", "protected", "public", "return", "short", "static",
    "strictfp", "super", "switch", "synchronized", "this", "throw", "throws",
    "transient", "try", "void", "volatile", "while", "true", "false", "null",
    "var", "record", "sealed", "permits", "yield",
}

OBJECT_METHODS = {
    "wait", "notify", "notifyall", "equals", "hashcode", "tostring",
    "getclass", "clone", "finalize",
}


def default_outer_class_name(proto_file_name: str) -> str:
    """Replicates protoc's default java_outer_classname derivation."""
    base = os.path.basename(proto_file_name)
    if base.endswith(".proto"):
        base = base[: -len(".proto")]
    out: list[str] = []
    cap_next = True
    for ch in base:
        if ch == "_":
            cap_next = True
            continue
        out.append(ch.upper() if cap_next else ch)
        cap_next = False
    return "".join(out)


@dataclass
class MessageJavaType:
    full_name: str
    java_type: str


@dataclass
class RpcDef:
    name: str
    camel_name: str
    path: str
    kind: str
    client_streaming: bool
    server_streaming: bool
    request_type: str
    response_type: str
    deprecated: bool


@dataclass
class ServiceDef:
    full_name: str
    package: str
    domain: str
    version: str
    deprecated: bool
    methods: list[RpcDef] = field(default_factory=list)


def load_descriptor_set(path: str) -> descriptor_pb2.FileDescriptorSet:
    with open(path, "rb") as fh:
        raw = fh.read()
    fds = descriptor_pb2.FileDescriptorSet()
    fds.ParseFromString(raw)
    return fds


def build_maps(fds: descriptor_pb2.FileDescriptorSet):
    """Returns (message_java_types, services)."""
    message_types: dict[str, str] = {}

    def walk(prefix: str, messages, nesting: list[str], java_pkg: str,
             outer: str, multiple_files: bool) -> None:
        for msg in messages:
            full = prefix + "." + msg.name if prefix else msg.name
            path = nesting + [msg.name]
            if multiple_files:
                java_type = java_pkg + "." + ".".join(path)
            else:
                java_type = java_pkg + "." + outer + "." + ".".join(path)
            message_types[full] = java_type
            walk(full, msg.nested_type, path, java_pkg, outer, multiple_files)

    services: dict[str, ServiceDef] = {}
    for f in fds.file:
        if not f.name.startswith("tokuly/"):
            continue  # skip google/* and buf/validate inputs
        pkg = f.package
        java_pkg = pkg
        if f.options.HasField("java_package"):
            java_pkg = f.options.java_package
        if f.options.HasField("java_outer_classname"):
            outer = f.options.java_outer_classname
        else:
            outer = default_outer_class_name(f.name)
            # protoc appends "OuterClass" when the default outer name
            # collides with a top-level message/enum/service name.
            top_level = ([m.name for m in f.message_type]
                         + [e.name for e in f.enum_type]
                         + [s.name for s in f.service])
            if outer in top_level:
                outer += "OuterClass"
        mf = f.options.java_multiple_files
        walk(pkg, f.message_type, [], java_pkg, outer, mf)
        parts = pkg.split(".")
        domain = parts[1] if len(parts) > 1 else ""
        version = parts[2] if len(parts) > 2 else ""
        for svc in f.service:
            full = pkg + "." + svc.name if pkg else svc.name
            sdef = ServiceDef(full_name=full, package=pkg, domain=domain,
                              version=version,
                              deprecated=svc.options.deprecated)
            for m in svc.method:
                if m.client_streaming:
                    kind = "client_streaming"
                elif m.server_streaming:
                    kind = "server_streaming"
                else:
                    kind = "unary"
                camel = m.name[:1].lower() + m.name[1:] if m.name else m.name
                sdef.methods.append(RpcDef(
                    name=m.name,
                    camel_name=camel,
                    path="/" + full + "/" + m.name,
                    kind=kind,
                    client_streaming=m.client_streaming,
                    server_streaming=m.server_streaming,
                    request_type=m.input_type.lstrip("."),
                    response_type=m.output_type.lstrip("."),
                    deprecated=m.options.deprecated,
                ))
            services[full] = sdef
    return message_types, services


def check_catalog_counts(services: dict[str, ServiceDef],
                         api_json: str, rpcs_json: str) -> tuple[int, int]:
    with open(api_json, encoding="utf-8") as fh:
        api = json.load(fh)
    with open(rpcs_json, encoding="utf-8") as fh:
        catalog = json.load(fh)
    api_services = api["services"]
    api_rpcs = api["rpcs"]
    n_api_services = len(api_services)
    n_api_rpcs = len(api_rpcs)
    n_cat_services = catalog.get("serviceCount", len(catalog["services"]))
    n_cat_methods = catalog.get("methodCount", sum(len(s["methods"]) for s in catalog["services"]))
    n_services = len(services)
    n_rpcs = sum(len(s.methods) for s in services.values())
    print(f"descriptors.bin : {n_services} services / {n_rpcs} rpcs")
    print(f"api.json        : {n_api_services} services / {n_api_rpcs} rpcs")
    print(f"rpcs.json       : {n_cat_services} services / {n_cat_methods} methods")
    if not (n_services == n_api_services == n_cat_services):
        raise SystemExit("service count drift between IR sources")
    if not (n_rpcs == n_api_rpcs == n_cat_methods):
        raise SystemExit("rpc count drift between IR sources")
    return n_services, n_rpcs


def check_contract_cases(services: dict[str, ServiceDef], repo_root: str) -> int:
    """Every RPC path used by sdk/contract/cases.json must exist in the IR."""
    cases_path = os.path.join(repo_root, "sdk", "contract", "cases.json")
    with open(cases_path, encoding="utf-8") as fh:
        document = json.load(fh)
    known = {m.path for s in services.values() for m in s.methods}
    missing = []
    for case in document.get("cases", []):
        path = (case.get("request") or {}).get("path")
        if path and path not in known:
            missing.append(f'{case.get("id")}: {path}')
    if missing:
        raise SystemExit("contract cases reference unknown RPC paths:\n  "
                         + "\n  ".join(missing))
    return len(document.get("cases", []))


def java_method_name(camel: str, used: set[str]) -> str:
    name = camel
    if name in JAVA_KEYWORDS or name.lower() in OBJECT_METHODS:
        name += "_"
    base = name
    i = 2
    while name in used:
        name = f"{base}{i}"
        i += 1
    used.add(name)
    return name


def client_package(service: ServiceDef) -> str:
    return "dev.tokuly.sdk.client." + service.package.replace("tokuly.", "", 1)


def emit_service_client(service: ServiceDef, message_types: dict[str, str],
                        out_root: str) -> str:
    pkg = client_package(service)
    cls = service.full_name.split(".")[-1] + "Client"
    out_dir = os.path.join(out_root, *pkg.split("."))
    os.makedirs(out_dir, exist_ok=True)
    used: set[str] = set()
    lines: list[str] = []
    lines.append(f"package {pkg};")
    lines.append("")
    lines.append("import dev.tokuly.sdk.TokulyApiException;")
    lines.append("import dev.tokuly.sdk.TokulyClient;")
    lines.append("import dev.tokuly.sdk.TokulyStream;")
    lines.append("import java.util.concurrent.CompletableFuture;")
    lines.append("")
    lines.append("/**")
    lines.append(f" * Generated typed client for {{@code {service.full_name}}}.")
    lines.append(" *")
    lines.append(" * <p>DO NOT EDIT: generated by {@code tools/generate.py} from")
    lines.append(" * the compiler-validated {@code sdk/ir/descriptors.bin}.")
    lines.append(" */")
    lines.append(f"public final class {cls} {{")
    lines.append(f'    public static final String SERVICE_NAME = "{service.full_name}";')
    lines.append("    private final TokulyClient client;")
    lines.append("")
    lines.append(f"    public {cls}(TokulyClient client) {{")
    lines.append("        if (client == null) { throw new NullPointerException(\"client\"); }")
    lines.append("        this.client = client;")
    lines.append("    }")
    for m in service.methods:
        try:
            req_t = message_types[m.request_type]
            res_t = message_types[m.response_type]
        except KeyError as exc:
            raise SystemExit(f"unknown message type referenced by {m.path}: {exc}") from exc
        java_name = java_method_name(m.camel_name, used)
        if m.deprecated:
            lines.append("    @Deprecated")
        lines.append(f"    /** Connect {{@code POST {m.path}}} ({m.kind}). */")
        if m.server_streaming:
            lines.append(f"    public TokulyStream<{res_t}> {java_name}({req_t} request) {{")
            lines.append(f'        return client.serverStreaming("{m.path}", request, {res_t}.parser());')
            lines.append("    }")
        else:
            lines.append(f"    public {res_t} {java_name}({req_t} request) throws TokulyApiException {{")
            lines.append(f'        return client.unary("{m.path}", request, {res_t}.parser());')
            lines.append("    }")
            lines.append(f"    public CompletableFuture<{res_t}> {java_name}Async({req_t} request) {{")
            lines.append(f'        return client.unaryAsync("{m.path}", request, {res_t}.parser());')
            lines.append("    }")
    lines.append("}")
    lines.append("")
    path = os.path.join(out_dir, cls + ".java")
    with open(path, "w", encoding="utf-8") as fh:
        fh.write("\n".join(lines))
    return path


def emit_registry(services: dict[str, ServiceDef], message_types: dict[str, str],
                  out_root: str) -> str:
    pkg = "dev.tokuly.sdk"
    out_dir = os.path.join(out_root, *pkg.split("."))
    os.makedirs(out_dir, exist_ok=True)
    entries: list[str] = []
    for full in sorted(services):
        for m in services[full].methods:
            req_t = message_types[m.request_type]
            res_t = message_types[m.response_type]
            kind = "SERVER_STREAMING" if m.server_streaming else "UNARY"
            entries.append(
                f'        REGISTRY.put("{m.path}", new MethodDescriptor('
                f'"{full}", "{m.name}", "{m.path}", MethodKind.{kind}, '
                f"{req_t}.getDefaultInstance(), {res_t}.getDefaultInstance()));")
    body = "\n".join(entries)
    src = """package __PKG__;

import com.google.protobuf.Message;
import java.util.ArrayList;
import java.util.Collections;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

/**
 * Generated registry of every Tokuly RPC covered by this SDK.
 *
 * <p>DO NOT EDIT: generated by {@code tools/generate.py} from the
 * compiler-validated {@code sdk/ir/descriptors.bin}. Referencing every
 * request/response default instance lets {@code javac} prove that the full
 * API surface resolves to real generated protobuf types.
 */
public final class ServiceRegistry {
    public enum MethodKind { UNARY, SERVER_STREAMING }

    public static final class MethodDescriptor {
        public final String service;
        public final String method;
        public final String path;
        public final MethodKind kind;
        public final Message requestPrototype;
        public final Message responsePrototype;

        MethodDescriptor(String service, String method, String path, MethodKind kind,
                Message requestPrototype, Message responsePrototype) {
            this.service = service;
            this.method = method;
            this.path = path;
            this.kind = kind;
            this.requestPrototype = requestPrototype;
            this.responsePrototype = responsePrototype;
        }
    }

    private static final Map<String, MethodDescriptor> REGISTRY = new LinkedHashMap<>();

    static {
__BODY__
    }

    private ServiceRegistry() {}

    public static Map<String, MethodDescriptor> all() {
        return Collections.unmodifiableMap(REGISTRY);
    }

    public static MethodDescriptor find(String path) {
        return REGISTRY.get(path);
    }

    public static List<MethodDescriptor> forService(String service) {
        List<MethodDescriptor> out = new ArrayList<>();
        for (MethodDescriptor md : REGISTRY.values()) {
            if (md.service.equals(service)) {
                out.add(md);
            }
        }
        return out;
    }
}
"""
    path = os.path.join(out_dir, "ServiceRegistry.java")
    with open(path, "w", encoding="utf-8") as fh:
        fh.write(src.replace("__PKG__", pkg).replace("__BODY__", body))
    return path


def check_protoc_version(protoc: str) -> None:
    """protoc 29+ is required: the protos use features older releases reject."""
    try:
        out = subprocess.run([protoc, "--version"], check=True,
                             capture_output=True, text=True).stdout.strip()
    except (OSError, subprocess.CalledProcessError) as exc:
        raise SystemExit(f"cannot run protoc ({protoc!r}): {exc}") from exc
    major = None
    for token in out.replace(".", " ").split():
        if token.isdigit():
            major = int(token)
            break
    if major is None or major < 29:
        raise SystemExit(f"protoc 29+ is required, found: {out!r}")
    print(f"protoc: {out}")


def run_protoc(args: argparse.Namespace, sdk_dir: str) -> None:
    check_protoc_version(args.protoc)
    proto_dir = os.path.join(args.repo_root, "proto")
    thirdparty = os.path.join(sdk_dir, "tools", "thirdparty")
    inputs: list[str] = []
    for base, _dirs, files in os.walk(proto_dir):
        for fn in sorted(files):
            if fn.endswith(".proto"):
                inputs.append(os.path.relpath(os.path.join(base, fn), proto_dir))
    inputs.append("buf/validate/validate.proto")
    cmd = [args.protoc,
           "-I", proto_dir,
           "-I", args.wkt_include,
           "-I", thirdparty,
           "--java_out=" + os.path.join(sdk_dir, "src", "main", "java")] + sorted(inputs)
    print("running:", " ".join(cmd[:8]), f"... ({len(inputs)} files)")
    subprocess.run(cmd, check=True)


def main() -> None:
    ap = argparse.ArgumentParser()
    ap.add_argument("--repo-root", default=REPO_ROOT_HINT)
    ap.add_argument("--protoc", default="protoc")
    ap.add_argument("--wkt-include", default=None,
                    help="directory containing google/protobuf/*.proto (default: <protoc-dir>/../include)")
    ap.add_argument("--skip-protoc", action="store_true",
                    help="only emit service clients/registry from descriptors.bin")
    ap.add_argument("--check", action="store_true",
                    help="only run the IR/catalog/contract drift checks; write nothing")
    args = ap.parse_args()

    sdk_dir = os.path.abspath(os.path.join(os.path.dirname(__file__), ".."))
    descriptors = os.path.join(args.repo_root, "sdk", "ir", "descriptors.bin")
    api_json = os.path.join(args.repo_root, "sdk", "ir", "api.json")
    rpcs_json = os.path.join(args.repo_root, "sdk", "catalog", "rpcs.json")

    if args.wkt_include is None:
        prot = args.protoc
        if os.path.isfile(prot):
            args.wkt_include = os.path.join(os.path.dirname(prot), "..", "include")
        else:
            args.wkt_include = "/usr/include"

    fds = load_descriptor_set(descriptors)
    message_types, services = build_maps(fds)
    n_services, n_rpcs = check_catalog_counts(services, api_json, rpcs_json)
    n_cases = check_contract_cases(services, args.repo_root)
    n_streaming = sum(1 for s in services.values() for m in s.methods if m.server_streaming)
    print(f"coverage: {n_services} services / {n_rpcs} rpcs "
          f"({n_streaming} server-streaming); contract cases: {n_cases}")

    if args.check:
        print("drift checks passed; nothing written")
        return

    if not args.skip_protoc:
        run_protoc(args, sdk_dir)

    out_root = os.path.join(sdk_dir, "src", "main", "java")
    count = 0
    for full in sorted(services):
        emit_service_client(services[full], message_types, out_root)
        count += 1
    reg = emit_registry(services, message_types, out_root)
    print(f"emitted {count} service clients + {reg}")
    print(f"coverage: {n_services} services / {n_rpcs} rpcs "
          f"({sum(1 for s in services.values() for m in s.methods if m.server_streaming)} server-streaming)")


if __name__ == "__main__":
    main()

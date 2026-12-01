#!/usr/bin/env python3
"""Generate the language-neutral SDK IR from buf's FileDescriptorSet.

This script intentionally does not parse .proto source text or depend on a
Python protobuf runtime. `buf` emits both the binary descriptor set and its
protoJSON rendering; the protoJSON is transformed with only the standard
library.
"""
from __future__ import annotations

import hashlib
import json
import shutil
import subprocess
import tempfile
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
IR_DIR = ROOT / "sdk" / "ir"
CATALOG_DIR = ROOT / "sdk" / "catalog"
DESCRIPTOR = IR_DIR / "descriptors.bin"
API_JSON = IR_DIR / "api.json"
RPCS_JSON = CATALOG_DIR / "rpcs.json"


def lower_camel(name: str) -> str:
    head, *tail = name.split("_")
    return head + "".join(part[:1].upper() + part[1:] for part in tail)


def buf() -> str:
    return shutil.which("buf") or "buf"


def rebuild_descriptors() -> tuple[dict, bytes]:
    IR_DIR.mkdir(parents=True, exist_ok=True)
    subprocess.run(
        [
            buf(),
            "build",
            "--as-file-descriptor-set",
            "--exclude-source-info",
            "-o",
            str(DESCRIPTOR),
            ".",
        ],
        cwd=ROOT,
        check=True,
    )
    with tempfile.NamedTemporaryFile(suffix=".json") as output:
        subprocess.run(
            [
                buf(),
                "build",
                "--as-file-descriptor-set",
                "--exclude-source-info",
                "-o",
                f"{output.name}#format=json",
                ".",
            ],
            cwd=ROOT,
            check=True,
        )
        return json.loads(output.read().decode()), DESCRIPTOR.read_bytes()


def load_descriptors() -> tuple[dict, bytes]:
    # Always rebuild: proto, IR and catalog must never drift silently.
    return rebuild_descriptors()


def scalar_suffix(value: str, prefix: str) -> str:
    return value.removeprefix(prefix).lower()


def field_json(field: dict, map_entries: set[str]) -> dict:
    type_name = field.get("typeName", "").lstrip(".") or None
    entry = {
        "name": field["name"],
        "jsonName": field.get("jsonName") or lower_camel(field["name"]),
        "number": field["number"],
        "cardinality": scalar_suffix(field["label"], "LABEL_"),
        "kind": scalar_suffix(field["type"], "TYPE_"),
        "proto3Optional": bool(field.get("proto3Optional", False)),
    }
    if type_name:
        entry["typeName"] = type_name
        entry["mapEntry"] = type_name in map_entries
    if "oneofIndex" in field:
        entry["oneofIndex"] = field["oneofIndex"]
    if field.get("defaultValue"):
        entry["defaultValue"] = field["defaultValue"]
    return entry


def enum_json(enum: dict, full_name: str, file_name: str) -> dict:
    return {
        "name": enum["name"],
        "fullName": full_name,
        "file": file_name,
        "values": [
            {"name": value["name"], "number": value["number"]}
            for value in enum.get("value", [])
        ],
    }


def walk_message(message: dict, prefix: str, file_name: str, messages: dict, enums: dict, map_entries: set[str]):
    full_name = f"{prefix}.{message['name']}" if prefix else message["name"]
    nested_names = []
    nested_enum_names = []
    for nested in message.get("nestedType", []):
        nested_full = f"{full_name}.{nested['name']}"
        nested_names.append(nested_full)
    for enum in message.get("enumType", []):
        enum_full = f"{full_name}.{enum['name']}"
        nested_enum_names.append(enum_full)
    messages[full_name] = {
        "name": message["name"],
        "fullName": full_name,
        "file": file_name,
        "fields": [field_json(field, map_entries) for field in message.get("field", [])],
        "oneofs": [oneof["name"] for oneof in message.get("oneofDecl", [])],
        "nestedTypes": nested_names,
        "nestedEnums": nested_enum_names,
        "mapEntry": bool(message.get("options", {}).get("mapEntry", False)),
    }
    for enum in message.get("enumType", []):
        enum_full = f"{full_name}.{enum['name']}"
        enums[enum_full] = enum_json(enum, enum_full, file_name)
    for nested in message.get("nestedType", []):
        walk_message(nested, full_name, file_name, messages, enums, map_entries)


def camel_rpc(name: str) -> str:
    return name[:1].lower() + name[1:]


def tokuly_files(document: dict) -> list[dict]:
    return [file for file in document.get("file", []) if file.get("name", "").startswith("tokuly/")]


def mark_nested(message: dict, full: str, map_entries: set[str]) -> None:
    for nested in message.get("nestedType", []):
        nested_full = f"{full}.{nested['name']}"
        if nested.get("options", {}).get("mapEntry", False):
            map_entries.add(nested_full)
        mark_nested(nested, nested_full, map_entries)


def main() -> None:
    document, raw = load_descriptors()
    files = {}
    messages = {}
    enums = {}
    services = {}
    rpcs = []
    map_entries: set[str] = set()
    source_files = tokuly_files(document)

    # First pass indexes real map-entry types so fields can be marked accurately.
    for file in source_files:
        for message in file.get("messageType", []):
            full = f"{file['package']}.{message['name']}"
            mark_nested(message, full, map_entries)

    for file in source_files:
        files[file["name"]] = {
            "name": file["name"],
            "package": file.get("package", ""),
            "dependencies": list(file.get("dependency", [])),
            "messageCount": len(file.get("messageType", [])),
            "serviceCount": len(file.get("service", [])),
        }
        for enum in file.get("enumType", []):
            full_name = f"{file['package']}.{enum['name']}"
            enums[full_name] = enum_json(enum, full_name, file["name"])
        for message in file.get("messageType", []):
            walk_message(message, file["package"], file["name"], messages, enums, map_entries)
        for service in file.get("service", []):
            service_name = f"{file['package']}.{service['name']}"
            parts = file.get("package", "").split(".")
            domain = parts[1] if len(parts) > 1 else ""
            version = parts[2] if len(parts) > 2 else ""
            method_entries = []
            for method in service.get("method", []):
                client_streaming = bool(method.get("clientStreaming", False))
                server_streaming = bool(method.get("serverStreaming", False))
                if client_streaming and server_streaming:
                    kind = "bidi_streaming"
                elif client_streaming:
                    kind = "client_streaming"
                elif server_streaming:
                    kind = "server_streaming"
                else:
                    kind = "unary"
                entry = {
                    "name": method["name"],
                    "camelName": camel_rpc(method["name"]),
                    "fullName": f"{service_name}/{method['name']}",
                    "path": f"/{service_name}/{method['name']}",
                    "kind": kind,
                    "clientStreaming": client_streaming,
                    "serverStreaming": server_streaming,
                    "requestType": method["inputType"].lstrip("."),
                    "responseType": method["outputType"].lstrip("."),
                    "deprecated": bool(method.get("options", {}).get("deprecated", False)),
                }
                method_entries.append(entry)
                rpcs.append({
                    **entry,
                    "service": service_name,
                    "domain": domain,
                    "version": version,
                })
            services[service_name] = {
                "name": service["name"],
                "fullName": service_name,
                "file": file["name"],
                "package": file.get("package", ""),
                "domain": domain,
                "version": version,
                "deprecated": bool(service.get("options", {}).get("deprecated", False)),
                "methods": method_entries,
            }

    rpcs.sort(key=lambda item: item["fullName"])
    api = {
        "schemaVersion": 1,
        "generator": "sdk/ir/generate.py",
        "descriptorSha256": hashlib.sha256(raw).hexdigest(),
        "summary": {
            "fileCount": len(files),
            "messageCount": len(messages),
            "enumCount": len(enums),
            "serviceCount": len(services),
            "rpcCount": len(rpcs),
            "nonUnaryRpcCount": sum(1 for rpc in rpcs if rpc["kind"] != "unary"),
        },
        "files": files,
        "messages": messages,
        "enums": enums,
        "services": services,
        "rpcs": rpcs,
    }
    catalog = {
        "version": 2,
        "descriptorSha256": api["descriptorSha256"],
        "serviceCount": len(services),
        "methodCount": len(rpcs),
        "services": [
            {
                "name": service["fullName"],
                "domain": service["domain"],
                "version": service["version"],
                "methods": service["methods"],
            }
            for service in sorted(services.values(), key=lambda item: item["fullName"])
        ],
    }
    CATALOG_DIR.mkdir(parents=True, exist_ok=True)
    API_JSON.write_text(json.dumps(api, ensure_ascii=False, indent=2) + "\n")
    RPCS_JSON.write_text(json.dumps(catalog, ensure_ascii=False, indent=2) + "\n")
    print(
        f"wrote {API_JSON} and {RPCS_JSON}: "
        f"{len(services)} services, {len(rpcs)} RPCs, {len(messages)} messages"
    )


if __name__ == "__main__":
    main()

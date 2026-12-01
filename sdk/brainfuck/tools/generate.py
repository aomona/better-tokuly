#!/usr/bin/env python3
"""Regenerate the Brainfuck SDK's API surface from the descriptor catalog.

Source of truth chain (never ``.proto`` text, never regex)::

    proto/tokuly -> sdk/ir/descriptors.bin (buf FileDescriptorSet)
      -> sdk/ir/api.json -> sdk/catalog/rpcs.json -> THIS script

Outputs (all committed, all reproducible)::

    generated/manifest.json  snapshot: descriptor SHA, counts, generator argv
    generated/clients.py     123 service classes x 1154 RPC methods (host bridge)
    generated/services.b     full RPC table as a valid Brainfuck program
    src/tokuly.b             SDK core: Brainfuck envelope-emitter program
    src/empty_body.b         Brainfuck program emitting the empty JSON body {}
    examples/hello.b         minimal Brainfuck request-envelope program

Usage::

    python3 tools/generate.py [--check]

``--check`` regenerates into memory and fails on drift (CI-style).
"""

from __future__ import annotations

import argparse
import json
import os
import re
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
SDK_ROOT = os.path.dirname(HERE)
REPO_ROOT = os.path.dirname(os.path.dirname(SDK_ROOT))
CATALOG_PATH = os.path.join(REPO_ROOT, "sdk", "catalog", "rpcs.json")
VERSION = "0.1.0"


def emit_brainfuck(text: str) -> str:
    """Naive but obviously-correct string emitter: one cell per char.

    Each character gets a fresh tape cell set with ``+`` repeats and printed
    with ``.``. Output is pure Brainfuck (plus newlines between chars for
    readability; newlines are comments to the interpreter).
    """
    data = text.encode("utf-8")
    chunks = []
    for byte in data:
        chunks.append("+" * byte + ".>")
    return "\n".join(chunks) + "\n"


def to_snake(camel: str) -> str:
    return re.sub(r"(?<!^)(?=[A-Z])", "_", camel).lower()


def load_catalog() -> dict:
    with open(CATALOG_PATH, encoding="utf-8") as handle:
        return json.load(handle)


def iter_methods(catalog: dict):
    for service in catalog["services"]:
        for method in service["methods"]:
            yield service, method


def gen_manifest(catalog: dict) -> str:
    manifest = {
        "sdk": "brainfuck",
        "sdk_version": VERSION,
        "tier": 3,
        "generator": "sdk/brainfuck/tools/generate.py",
        "source": "sdk/catalog/rpcs.json",
        "catalog_version": catalog.get("version"),
        "descriptor_sha256": catalog.get("descriptorSha256"),
        "service_count": catalog.get("serviceCount"),
        "method_count": catalog.get("methodCount"),
        "streaming": {
            "server_streaming": [
                f"{s['name']}/{m['name']}"
                for s in catalog["services"]
                for m in s["methods"]
                if m["kind"] == "server_streaming"
            ]
        },
    }
    return json.dumps(manifest, indent=2, ensure_ascii=False) + "\n"


def gen_clients(catalog: dict) -> str:
    lines = [
        '"""Generated Tokuly host-bridge clients (Tier 3 transport binding).',
        "",
        "DO NOT EDIT. Regenerate with:",
        "",
        "    python3 tools/generate.py",
        "",
        f"Source: sdk/catalog/rpcs.json (descriptor sha256 "
        f"{catalog.get('descriptorSha256')}).",
        f"Covers {catalog.get('serviceCount')} services / "
        f"{catalog.get('methodCount')} RPCs.",
        '"""',
        "",
        "from __future__ import annotations",
        "",
        "from typing import Iterator",
        "",
        "try:  # direct use with sdk/brainfuck on sys.path",
        "    from host.client import TokulyClient",
        "except ImportError:  # imported as part of a larger package",
        "    from ..host.client import TokulyClient  # type: ignore[no-redef]",
        "",
        "",
    ]
    used: dict[str, int] = {}
    class_names: list[str] = []
    total = 0
    for service in catalog["services"]:
        short = service["name"].split(".")[-1]
        base = re.sub(r"[^0-9A-Za-z_]", "_", short) or "Service"
        if not base[0].isalpha() and base[0] != "_":
            base = "_" + base
        name = base
        if name in used:
            used[name] += 1
            suffix = service["name"].replace(".", "_")
            name = re.sub(r"[^0-9A-Za-z_]", "_", suffix)
        used[name] = 1
        class_names.append(name)
        lines.append(f"class {name}:")
        lines.append(f'    """Host client for ``{service["name"]}``."""')
        lines.append("")
        lines.append(f'    SERVICE = "{service["name"]}"')
        lines.append("")
        lines.append("    def __init__(self, client: TokulyClient) -> None:")
        lines.append("        self._client = client")
        lines.append("")
        for method in service["methods"]:
            total += 1
            py_name = to_snake(method.get("camelName") or method["name"])
            rpc = method["name"]
            kind = method["kind"]
            path = method.get("path", f"/{service['name']}/{rpc}")
            if kind == "server_streaming":
                lines.append(f"    def {py_name}(self, body: dict | None = None) -> Iterator[dict]:")
                lines.append(f'        """Server-streaming RPC ``{path}`` (incremental)."""')
                lines.append(f'        return self._client.stream(self.SERVICE, "{rpc}", body or {{}})')
            else:
                lines.append(f"    def {py_name}(self, body: dict | None = None) -> dict:")
                lines.append(f'        """Unary RPC ``{path}``."""')
                lines.append(f'        return self._client.call(self.SERVICE, "{rpc}", body or {{}})')
            lines.append("")
    lines.append("SERVICES = {")
    for service, class_name in zip(
        [s["name"] for s in catalog["services"]], class_names
    ):
        lines.append(f'    "{service}": {class_name},')
    lines.append("}")
    lines.append("")
    lines.append(f'METHOD_COUNT = {total}')
    lines.append("")
    return "\n".join(lines)


def _bracket_safe(text: str) -> str:
    if "[" in text or "]" in text:
        raise ValueError("catalog text contains brackets; cannot embed in skip-loop")
    return text


def gen_services_b(catalog: dict) -> str:
    prose = [
        "[ Tokuly Brainfuck SDK -- generated service catalog.",
        f"  Descriptor sha256: {catalog.get('descriptorSha256')}.",
        f"  Services: {catalog.get('serviceCount')}, RPCs: {catalog.get('methodCount')}.",
        "  Each RPC line below is '<service>/<method> <kind>'.",
        "  The catalog rides inside a skip loop, so running this file",
        "  only prints the summary line emitted after the loop.",
        "  Regenerate with: python3 tools/generate.py",
        "",
    ]
    for service, method in iter_methods(catalog):
        prose.append(f"  RPC {service['name']}/{method['name']} {method['kind']}")
    prose.append("]")
    inner_lines = prose[1:-1]
    body = prose[0] + "\n" + _bracket_safe("\n".join(inner_lines) + "\n") + prose[-1]
    summary = (
        f"tokuly brainfuck sdk catalog sha={catalog.get('descriptorSha256')} "
        f"services={catalog.get('serviceCount')} "
        f"methods={catalog.get('methodCount')}\n"
    )
    return body + emit_brainfuck(summary)


def _core_prose(kind: str, description: str) -> str:
    inner = (
        " Tokuly Brainfuck SDK core -- " + kind + ".\n"
        "  This is a genuine Brainfuck program: the code after the closing\n"
        "  bracket emits the request envelope below, byte by byte, using one\n"
        "  tape cell per character. The bundled interpreter in\n"
        "  interpreter/bf.py executes it; host/bridge.py feeds its stdout\n"
        "  to TokulyClient as the Connect protoJSON request body.\n"
        "  " + description + "\n"
        "  Regenerate with: python3 tools/generate.py\n"
    )
    return "[" + _bracket_safe(inner) + "]\n"


def gen_sources() -> dict[str, str]:
    envelope = "tokuly.identity.v1.AuthService/GetAuthCapabilities\n{}\n"
    return {
        "src/tokuly.b": (
            _core_prose(
                "envelope emitter",
                "Envelope: service/method line, then the protoJSON body.",
            )
            + emit_brainfuck(envelope)
        ),
        "src/empty_body.b": (
            _core_prose(
                "empty body builder",
                "Stdout is exactly the empty protoJSON object.",
            )
            + emit_brainfuck("{}\n")
        ),
        "examples/hello.b": (
            _core_prose(
                "hello example",
                "Minimal example: prints a unary request envelope for\n"
                "  GetAuthCapabilities, the smallest Tokuly RPC.",
            )
            + emit_brainfuck(envelope)
        ),
    }


def build_all() -> dict[str, str]:
    catalog = load_catalog()
    outputs = {
        "generated/manifest.json": gen_manifest(catalog),
        "generated/clients.py": gen_clients(catalog),
        "generated/services.b": gen_services_b(catalog),
    }
    outputs.update(gen_sources())
    return outputs


def write_all(outputs: dict[str, str]) -> None:
    for relative, content in outputs.items():
        path = os.path.join(SDK_ROOT, relative)
        os.makedirs(os.path.dirname(path), exist_ok=True)
        with open(path, "w", encoding="utf-8", newline="\n") as handle:
            handle.write(content)
        print(f"wrote {relative} ({len(content)} bytes)")


def main(argv: list[str] | None = None) -> int:
    parser = argparse.ArgumentParser(description="Regenerate the Brainfuck SDK surface.")
    parser.add_argument("--check", action="store_true", help="fail on drift instead of writing")
    args = parser.parse_args(argv)
    outputs = build_all()
    if args.check:
        failures = []
        for relative, content in outputs.items():
            path = os.path.join(SDK_ROOT, relative)
            try:
                with open(path, encoding="utf-8") as handle:
                    if handle.read() != content:
                        failures.append(relative)
            except FileNotFoundError:
                failures.append(relative + " (missing)")
        if failures:
            print("drift detected in: " + ", ".join(failures), file=sys.stderr)
            return 1
        print("no drift: generated files match sdk/catalog/rpcs.json")
        return 0
    write_all(outputs)
    return 0


if __name__ == "__main__":
    raise SystemExit(main())

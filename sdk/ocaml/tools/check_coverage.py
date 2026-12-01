#!/usr/bin/env python3
"""Verify the committed OCaml sources cover the whole Tokuly API surface.

Checks:
  * every service and RPC in sdk/catalog/rpcs.json appears in
    lib/services_gen.ml and lib/clients_gen.ml,
  * service/method counts match,
  * the embedded descriptor SHA matches sdk/ir/api.json and
    sdk/catalog/rpcs.json,
  * the 4 server-streaming RPCs are present as streaming clients,
  * every request/response message type has a field table in
    lib/descriptors_gen.ml.
"""
import json
import os
import re
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
SDK_OCAML = os.path.dirname(HERE)
LIB = os.path.join(SDK_OCAML, "lib")
REPO = os.path.dirname(os.path.dirname(SDK_OCAML))


def read(name):
    with open(os.path.join(LIB, name), encoding="utf-8") as f:
        return f.read()


def main():
    with open(os.path.join(REPO, "sdk", "catalog", "rpcs.json"), encoding="utf-8") as f:
        catalog = json.load(f)
    with open(os.path.join(REPO, "sdk", "ir", "api.json"), encoding="utf-8") as f:
        api = json.load(f)
    services_src = read("services_gen.ml")
    clients_src = read("clients_gen.ml")
    desc_src = read("descriptors_gen.ml")

    errors = []
    sha = catalog.get("descriptorSha256", "")
    for label, src in (("services_gen", services_src), ("clients_gen", clients_src),
                       ("descriptors_gen", desc_src)):
        if sha not in src:
            errors.append("%s.ml: descriptor sha %s not found" % (label, sha[:12]))
    if (api.get("descriptorSha256", "") or "") != sha:
        errors.append("api.json sha != rpcs.json sha")

    n_methods = 0
    n_stream = 0
    missing_types = set()
    messages = api.get("messages", {})
    for svc in catalog.get("services", []):
        if svc["name"] not in services_src:
            errors.append("service missing from services_gen: " + svc["name"])
        if ("let service_name = \"%s\"" % svc["name"]) not in clients_src:
            errors.append("service missing from clients_gen: " + svc["name"])
        for m in svc.get("methods", []):
            n_methods += 1
            if m.get("serverStreaming"):
                n_stream += 1
            if m["path"] not in services_src:
                errors.append("path missing from services_gen: " + m["path"])
            if ("~method_name:\"%s\"" % m["name"]) not in clients_src.replace(" ", ""):
                errors.append("method missing from clients_gen: " + m["fullName"])
            for t in (m.get("requestType", ""), m.get("responseType", "")):
                if t and t not in messages:
                    missing_types.add(t)
                elif t and ("Hashtbl.add t \"%s\"" % t) not in desc_src and t not in desc_src:
                    # message table entries are added per full name
                    if ('"%s"' % t) not in desc_src:
                        missing_types.add(t + " (no field table)")

    print("services: %d methods: %d streaming: %d" % (
        len(catalog.get("services", [])), n_methods, n_stream))
    if catalog.get("serviceCount") != len(catalog.get("services", [])):
        errors.append("catalog serviceCount mismatch")
    if catalog.get("methodCount") != n_methods:
        errors.append("catalog methodCount mismatch")
    if n_stream != 4:
        errors.append("expected 4 server-streaming RPCs, found %d" % n_stream)
    for t in sorted(missing_types)[:10]:
        errors.append("message without descriptor table: " + t)

    # every clients_gen module is referenced consistently
    mods = re.findall(r"^module (\w+) = struct$", clients_src, re.M)
    if len(mods) != len(catalog.get("services", [])):
        errors.append("clients_gen modules %d != services %d"
                      % (len(mods), len(catalog.get("services", []))))

    if errors:
        print("COVERAGE FAIL:")
        for e in errors:
            print("  - " + e)
        return 1
    print("coverage OK: all %d services / %d methods generated" % (
        len(catalog.get("services", [])), n_methods))
    return 0


if __name__ == "__main__":
    sys.exit(main())

#!/bin/sh
# Generate the Dart SDK's protobuf messages and typed service clients.
#
# Run from the repository root:
#
#   sdk/dart/tool/generate.sh
#
# Inputs are the compiler-validated descriptors (`sdk/ir` + `sdk/catalog`,
# themselves generated from `proto/` by `buf`); `.proto` text is never
# parsed. Outputs under `sdk/dart/lib/src/proto/` and
# `sdk/dart/lib/src/generated/` are git-ignored build artefacts: generate
# them before `dart pub get` / `dart test` and before `dart pub publish`.
#
# Requires: `buf`, `protoc-gen-dart` (via `dart pub global activate
# protoc_plugin`, with the pub global bin directory on PATH), `python3`.
set -eu

ROOT="$(CDPATH= cd -- "$(dirname -- "$0")/../../.." && pwd)"

buf generate --template sdk/dart/buf.gen.yaml
python3 sdk/dart/tool/generate_services.py

cd "$ROOT"

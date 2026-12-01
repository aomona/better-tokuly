#!/usr/bin/env bash
# Generate all C# sources for the Tokuly .NET SDK.
#
# Reads the compiler-validated catalog (sdk/catalog/rpcs.json, descriptor hash
# from sdk/ir/api.json) and the protobuf schema (proto/tokuly/**). Never parses
# .proto text by hand: messages come from protoc's built-in C# generator and
# service clients from sdk/catalog/rpcs.json.
#
# The output (src/Tokuly.Sdk/Generated/) is produced at build time and must not
# be committed (see sdk/csharp/.gitignore and README.md "Generated code").
# CI runs this script before building and fails if generated files are tracked.
#
# Requires python3 and protoc on PATH (see README.md "Requirements").
#
# Usage:
#   bash sdk/csharp/tools/generate.sh
set -euo pipefail

CSHARP_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"

python3 "$CSHARP_DIR/generate-services.py"
bash "$CSHARP_DIR/generate-messages.sh"

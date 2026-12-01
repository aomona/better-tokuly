#!/usr/bin/env bash
# Generate the protobuf message types for the Tokuly .NET SDK.
#
# The output (src/Tokuly.Sdk/Generated/Messages/) is produced at build time
# and must not be committed (see sdk/csharp/.gitignore). Run via
# sdk/csharp/tools/generate.sh so messages and service clients stay in sync.
#
# Uses the protobuf compiler's built-in C# generator (protoc --csharp_out);
# no .proto text is parsed by hand. Requires protoc >= 3.21 on PATH
# (any recent 3.x/4.x/5.x/6.x release works; the runtime package version in
# src/Tokuly.Sdk/Tokuly.Sdk.csproj should match the compiler's major line).
# CI installs a pinned protoc (see .github/workflows/sdk-csharp.yml, job sdk-csharp).
#
# Usage:
#   bash sdk/csharp/tools/generate-messages.sh
set -euo pipefail

CSHARP_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
REPO_ROOT="$(cd "$CSHARP_DIR/../.." && pwd)"
OUT="$CSHARP_DIR/src/Tokuly.Sdk/Generated/Messages"

if ! command -v protoc >/dev/null 2>&1; then
  echo "error: protoc is not on PATH (https://github.com/protocolbuffers/protobuf/releases)" >&2
  exit 1
fi

# Well-known types ship with protoc itself.
WKT_INCLUDE="$(dirname "$(command -v protoc)")/../include"
if [ ! -f "$WKT_INCLUDE/google/protobuf/timestamp.proto" ]; then
  # Fall back to the WKT copy vendored next to this script if present.
  WKT_INCLUDE="$CSHARP_DIR/tools/third_party/wkt"
fi

# buf/validate/validate.proto (Apache-2.0, bufbuild/protovalidate) is vendored
# under tools/third_party so regeneration works offline. Upstream:
# https://github.com/bufbuild/protovalidate/blob/main/proto/protovalidate/buf/validate/validate.proto
VALIDATE_INCLUDE="sdk/csharp/tools/third_party"

PROTOS="$(cd "$REPO_ROOT" && find proto -name '*.proto' | sort)"
cd "$REPO_ROOT"
# protoc does not create its output directory.
mkdir -p "$OUT"
# shellcheck disable=SC2086
protoc \
  -I proto \
  -I "$WKT_INCLUDE" \
  -I "$VALIDATE_INCLUDE" \
  --csharp_out="$OUT" \
  --csharp_opt=file_extension=.g.cs \
  $PROTOS \
  buf/validate/validate.proto

echo "generated $(ls "$OUT"/*.g.cs | wc -l) files in $OUT"

#!/usr/bin/env bash
# Tier-1 upgrade path: generate static SwiftProtobuf message types.
#
# The SDK ships with complete RPC coverage over dynamic protoJSON messages
# (see Scripts/generate_services.py, which IS run in CI). This script layers
# fully typed `swift-protobuf` message structs on top, so request/response
# payloads become compile-time checked Swift types backed by the same
# compiler-validated FileDescriptorSet.
#
# Prerequisites (run on a machine with the Swift toolchain):
#   brew install swift-protobuf bufbuild/buf/buf   # or apt-get equivalents
#
# Usage:
#   bash Scripts/generate-protos.sh
#
# Output: Sources/Tokuly/Generated/Messages/ — committed, never hand-edited.
set -euo pipefail

SWIFT_SDK_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
REPO_ROOT="$(cd "${SWIFT_SDK_DIR}/../.." && pwd)"
OUT_DIR="${SWIFT_SDK_DIR}/Sources/Tokuly/Generated/Messages"

mkdir -p "${OUT_DIR}"

buf generate \
  --config '{"version":"v1","plugins":[{"plugin":"swift","out":"'"${OUT_DIR}"'","opt":["Visibility=Public","FileNaming=PathToUnderscores"]}]}' \
  --template /dev/null \
  "${REPO_ROOT}/proto" 2>/dev/null || {
  echo "note: direct buf generate above is best-effort; canonical invocation:"
  echo "  cd sdk/typescript && buf generate --template buf.gen.yaml ../.."
  echo "then adapt buf.gen.yaml's plugin from protoc-gen-es to protoc-gen-swift"
  echo "with --out ${OUT_DIR}."
  exit 1
}

echo "generated messages in ${OUT_DIR}"

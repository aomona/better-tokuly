#!/usr/bin/env bash
# Regenerate the committed protobuf modules for the Tokuly Python SDK.
#
# The modules under src/tokuly/<domain>/ and src/buf/ are generated output;
# never hand-edit them. Descriptor truth remains sdk/ir/descriptors.bin
# (see sdk/ir/generate.py); this script only refreshes the Python rendering
# from the same .proto tree plus the pinned protovalidate dependency.
#
# Reproducibility: validate.proto comes from `buf export` of the pinned
# buf.build/bufbuild/protovalidate commit in buf.lock (never an unpinned
# URL), and protoc runs from a pinned grpcio-tools (see README.md).
# Only *_pb2.py files are touched; hand-written modules (__init__.py,
# client.py, transport.py, errors.py) and the generated typed clients
# (services.py, clients.py, via tools/gen_clients.py) are preserved.
#
# Usage:
#   tools/regen_proto.sh          # regenerate in place
set -euo pipefail

SDK_PYTHON="$(cd "$(dirname "$0")/.." && pwd)"
ROOT="$(cd "$SDK_PYTHON/../.." && pwd)"
INCLUDE="$ROOT/.proto-include-python"

cleanup() {
  rm -rf "$INCLUDE"
}
trap cleanup EXIT

mkdir -p "$INCLUDE"
buf export buf.build/bufbuild/protovalidate --output "$INCLUDE"

# Drop only previously generated modules; keep every hand-written file
# (__init__.py, client.py, transport.py, errors.py, services.py, clients.py).
find "$SDK_PYTHON/src" -name '*_pb2.py' -delete

GRPC_PROTO_INCLUDE="$(python3 -c 'import grpc_tools, os; print(os.path.join(os.path.dirname(grpc_tools.__file__), "_proto"))')"
python3 -m grpc_tools.protoc \
  -I"$ROOT/proto" \
  -I"$INCLUDE" \
  -I"$GRPC_PROTO_INCLUDE" \
  --python_out="$SDK_PYTHON/src" \
  $(cd "$ROOT/proto" && find tokuly -name '*.proto') \
  buf/validate/validate.proto

# Recreate package markers for any new domain/version directory protoc
# emitted a module into (protoc itself writes no __init__.py files).
find "$SDK_PYTHON/src" -name '*_pb2.py' -exec dirname {} \; \
  | sort -u \
  | while read -r dir; do
      cur="$dir"
      while [ "$cur" != "$SDK_PYTHON/src" ]; do
        [ -e "$cur/__init__.py" ] || : > "$cur/__init__.py"
        cur="$(dirname "$cur")"
      done
    done

python3 "$SDK_PYTHON/tools/gen_clients.py"

echo "regenerated protobuf modules + typed clients"

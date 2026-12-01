#!/usr/bin/env bash
# Generates protobuf-Java message classes from the compiler-validated
# FileDescriptorSet (sdk/ir/descriptors.bin), never from .proto text parsing.
#
# Uses a pinned protoc version, downloaded to sdk/kotlin/.toolchain on demand.
# Reproducible: the same protoc version + the same descriptors.bin always
# produce the same output (verified by compiling + running the test suite).
set -euo pipefail

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
SDK_DIR="$(dirname "$SCRIPT_DIR")"
REPO_ROOT="$(dirname "$(dirname "$SDK_DIR")")"

PROTOC_VERSION="${PROTOC_VERSION:-29.3}"
TOOLCHAIN_DIR="${TOOLCHAIN_DIR:-$SDK_DIR/.toolchain}"
PROTOC_BIN="$TOOLCHAIN_DIR/protoc-$PROTOC_VERSION/bin/protoc"
OUT_DIR="${PROTO_OUT:-$SDK_DIR/build/gen-proto}"

mkdir -p "$TOOLCHAIN_DIR"

if [ ! -x "$PROTOC_BIN" ]; then
  echo "Downloading protoc $PROTOC_VERSION ..." >&2
  case "$(uname -m)" in
    x86_64) PROTOC_ARCH="x86_64" ;;
    aarch64|arm64) PROTOC_ARCH="aarch_64" ;;
    *) echo "unsupported arch: $(uname -m)" >&2; exit 1 ;;
  esac
  TMP_ZIP="$TOOLCHAIN_DIR/protoc-$PROTOC_VERSION.zip"
  curl -sSL --retry 5 --retry-all-errors \
    -o "$TMP_ZIP" \
    "https://github.com/protocolbuffers/protobuf/releases/download/v${PROTOC_VERSION}/protoc-${PROTOC_VERSION}-linux-${PROTOC_ARCH}.zip"
  rm -rf "$TOOLCHAIN_DIR/protoc-$PROTOC_VERSION"
  mkdir -p "$TOOLCHAIN_DIR/protoc-$PROTOC_VERSION"
  unzip -q -o "$TMP_ZIP" -d "$TOOLCHAIN_DIR/protoc-$PROTOC_VERSION"
  rm -f "$TMP_ZIP"
fi

DESCRIPTORS="$REPO_ROOT/sdk/ir/descriptors.bin"
if [ ! -f "$DESCRIPTORS" ]; then
  echo "missing $DESCRIPTORS (run python3 sdk/ir/generate.py from the repo root)" >&2
  exit 1
fi

FILES="buf/validate/validate.proto $(python3 - "$REPO_ROOT/sdk/ir/api.json" <<'EOF'
import json, sys
api = json.load(open(sys.argv[1]))
names = [k for k in api["files"].keys() if not k.startswith("google/protobuf/")]
print(" ".join(names))
EOF
)"

rm -rf "$OUT_DIR"
mkdir -p "$OUT_DIR"
# shellcheck disable=SC2086
"$PROTOC_BIN" --descriptor_set_in="$DESCRIPTORS" --java_out="$OUT_DIR" $FILES

COUNT="$(find "$OUT_DIR" -name '*.java' | wc -l)"
SHA="$(python3 -c "import json; print(json.load(open('$REPO_ROOT/sdk/ir/api.json'))['descriptorSha256'])")"
echo "protoc $PROTOC_VERSION -> $COUNT java files (descriptor sha256 $SHA)"

#!/usr/bin/env bash
# Canonical reproducible build + test for the Tokuly Kotlin SDK.
#
# Uses only pinned toolchains, all fetched on demand and cached under
# sdk/kotlin/.toolchain and sdk/kotlin/.deps:
#   protoc 29.3 -> protobuf-Java from sdk/ir/descriptors.bin (never .proto parsing)
#   Kotlin 2.1.20 -> SDK + tests
#   JUnit 5 console launcher -> contract/unit tests against the in-process mock
#
# Usage:
#   bash scripts/build.sh            # full build + tests
#   SKIP_TESTS=1 bash scripts/build.sh  # compile only
set -euo pipefail

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
SDK_DIR="$(dirname "$SCRIPT_DIR")"
cd "$SDK_DIR"

KOTLIN_VERSION="${KOTLIN_VERSION:-2.1.20}"
TOOLCHAIN_DIR="${TOOLCHAIN_DIR:-$SDK_DIR/.toolchain}"
KOTLINC_BIN="$TOOLCHAIN_DIR/kotlin-$KOTLIN_VERSION/bin/kotlinc"

# 1. Dependencies (Maven Central, pinned).
bash "$SCRIPT_DIR/fetch-deps.sh"

# 2. Protobuf message classes from the validated descriptor set.
PROTO_OUT="$SDK_DIR/build/gen-proto" bash "$SCRIPT_DIR/generate-proto.sh"

# 3. Typed service clients from sdk/catalog/rpcs.json (deterministic).
#    Generated into build/gen-kotlin (gitignored); never committed.
python3 "$SCRIPT_DIR/generate-services.py" \
  --proto-out "$SDK_DIR/build/gen-proto" \
  --out "$SDK_DIR/build/gen-kotlin"

# 4. Kotlin compiler (pinned).
if [ ! -x "$KOTLINC_BIN" ]; then
  echo "Downloading Kotlin compiler $KOTLIN_VERSION ..." >&2
  case "$(uname -m)" in
    x86_64) KOTLIN_ARCH="" ;;
    aarch64|arm64) KOTLIN_ARCH="" ;;
    *) echo "unsupported arch: $(uname -m)" >&2; exit 1 ;;
  esac
  mkdir -p "$TOOLCHAIN_DIR"
  TMP_ZIP="$TOOLCHAIN_DIR/kotlin-compiler-$KOTLIN_VERSION.zip"
  curl -sSL --retry 5 --retry-all-errors \
    -o "$TMP_ZIP" \
    "https://github.com/JetBrains/kotlin/releases/download/v${KOTLIN_VERSION}/kotlin-compiler-${KOTLIN_VERSION}.zip"
  rm -rf "$TOOLCHAIN_DIR/kotlin-$KOTLIN_VERSION"
  mkdir -p "$TOOLCHAIN_DIR/kotlin-$KOTLIN_VERSION"
  unzip -q -o "$TMP_ZIP" -d "$TOOLCHAIN_DIR/kotlin-$KOTLIN_VERSION"
  # The zip already contains a kotlinc/ top directory.
  if [ ! -x "$KOTLINC_BIN" ] && [ -x "$TOOLCHAIN_DIR/kotlin-$KOTLIN_VERSION/kotlinc/bin/kotlinc" ]; then
    KOTLINC_BIN="$TOOLCHAIN_DIR/kotlin-$KOTLIN_VERSION/kotlinc/bin/kotlinc"
  fi
  rm -f "$TMP_ZIP"
fi
echo "kotlinc: $("$KOTLINC_BIN" -version 2>&1 | tail -1)"

DEPS_DIR="${DEPS_DIR:-$SDK_DIR/.deps}"
KOTLIN_STDLIB_VERSION="${KOTLIN_STDLIB_VERSION:-2.1.20}"
CP_DEPS="$DEPS_DIR/protobuf-java-4.29.3.jar:$DEPS_DIR/protobuf-java-util-4.29.3.jar"
CP_DEPS="$CP_DEPS:$DEPS_DIR/gson-2.11.0.jar:$DEPS_DIR/guava-33.3.1-jre.jar"
CP_DEPS="$CP_DEPS:$DEPS_DIR/kotlinx-coroutines-core-jvm-1.10.1.jar:$DEPS_DIR/kotlin-stdlib-$KOTLIN_STDLIB_VERSION.jar"

# 5. Compile generated protobuf Java.
mkdir -p build/classes-proto
find build/gen-proto -name '*.java' > build/proto-sources.txt
javac -nowarn -cp "$DEPS_DIR/protobuf-java-4.29.3.jar" \
  -d build/classes-proto @build/proto-sources.txt

# 6. Compile the SDK (hand-written sources plus generated service clients).
mkdir -p build/classes-main
find src/main/kotlin build/gen-kotlin -name '*.kt' > build/main-sources.txt
"$KOTLINC_BIN" -nowarn -cp "$CP_DEPS:build/classes-proto" \
  -d build/classes-main @build/main-sources.txt

# 7. Compile tests + example.
mkdir -p build/classes-test build/classes-example
find src/test/kotlin -name '*.kt' > build/test-sources.txt
"$KOTLINC_BIN" -nowarn \
  -cp "$CP_DEPS:build/classes-proto:build/classes-main:$DEPS_DIR/junit-platform-console-standalone-1.11.0.jar" \
  -d build/classes-test @build/test-sources.txt
"$KOTLINC_BIN" -nowarn \
  -cp "$CP_DEPS:build/classes-proto:build/classes-main" \
  -d build/classes-example examples/Quickstart.kt

if [ "${SKIP_TESTS:-0}" = "1" ]; then
  echo "SKIP_TESTS=1: compiled only."
  exit 0
fi

# 8. Run the full suite (in-process mock; no credentials needed).
CP_TEST="build/classes-test:build/classes-main:build/classes-proto:$CP_DEPS"
CP_TEST="$CP_TEST:$DEPS_DIR/junit-platform-console-standalone-1.11.0.jar"
java -Xmx2g -cp "$CP_TEST" org.junit.platform.console.ConsoleLauncher \
  execute --scan-class-path=build/classes-test --details=tree

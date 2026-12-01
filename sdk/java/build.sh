#!/usr/bin/env bash
# Build, test, and smoke-run the Tokuly Java SDK with only javac/java.
#
# Generated sources (protoc message types, per-service clients,
# ServiceRegistry) are NOT committed: this script regenerates them from the
# compiler-validated sdk/ir/descriptors.bin via tools/generate.py, then
# compiles, tests, and runs the example. Dependency jars are downloaded from
# Maven Central into build/deps (skipped when already present).
set -euo pipefail

SDK_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
DEPS="$SDK_DIR/build/deps"
TOOLS_DIR="$SDK_DIR/build/tools"
CLASSES="$SDK_DIR/build/classes"
TEST_CLASSES="$SDK_DIR/build/test-classes"
EXAMPLE_CLASSES="$SDK_DIR/build/example-classes"

PROTOBUF_VERSION="${PROTOBUF_VERSION:-4.29.3}"
GSON_VERSION="${GSON_VERSION:-2.11.0}"
GUAVA_VERSION="${GUAVA_VERSION:-32.0.1-jre}"
JUNIT_VERSION="${JUNIT_VERSION:-4.13.2}"
HAMCREST_VERSION="${HAMCREST_VERSION:-1.3}"
# Pinned protoc used when none is installed (tools/generate.py needs 29+).
PROTOC_VERSION="${PROTOC_VERSION:-29.3}"
PROTOC_SHA256="${PROTOC_SHA256:-3e866620c5be27664f3d2fa2d656b5f3e09b5152b42f1bedbf427b333e90021a}"
PROTOC_URL="${PROTOC_URL:-https://github.com/protocolbuffers/protobuf/releases/download/v${PROTOC_VERSION}/protoc-${PROTOC_VERSION}-linux-x86_64.zip}"
MVN_BASES=(
  "${MAVEN_REPO_BASE:-https://repo1.maven.org/maven2}"
  "https://repo.maven.apache.org/maven2"
)

mkdir -p "$DEPS" "$TOOLS_DIR" "$CLASSES" "$TEST_CLASSES" "$EXAMPLE_CLASSES"

# Locate a protoc 29+ binary, downloading the pinned release when needed.
find_protoc() {
  if [[ -n "${PROTOC:-}" && -x "$PROTOC" ]]; then
    echo "$PROTOC"
    return 0
  fi
  if command -v protoc >/dev/null 2>&1; then
    echo "protoc"
    return 0
  fi
  local zip="$TOOLS_DIR/protoc-${PROTOC_VERSION}.zip"
  local dir="$TOOLS_DIR/protoc-${PROTOC_VERSION}"
  if [[ ! -x "$dir/bin/protoc" ]]; then
    echo "==> downloading protoc $PROTOC_VERSION (pinned, sha256-checked)" >&2
    rm -f "$zip"
    curl -fsSL --retry 3 -o "$zip" "$PROTOC_URL"
    echo "$PROTOC_SHA256  $zip" | sha256sum -c - >&2
    rm -rf "$dir"
    mkdir -p "$dir"
    unzip -q -o "$zip" -d "$dir"
  fi
  echo "$dir/bin/protoc"
}

PROTOC_BIN="$(find_protoc)"
WKT_INCLUDE_ARGS=()
if [[ "$PROTOC_BIN" == "$TOOLS_DIR/"* ]]; then
  # Bootstrapped release: well-known types ship in its sibling include dir.
  WKT_INCLUDE_ARGS=(--wkt-include "$(dirname "$PROTOC_BIN")/../include")
fi

echo "==> regenerating sources (tools/generate.py)"
python3 "$SDK_DIR/tools/generate.py" \
  --protoc "$PROTOC_BIN" \
  "${WKT_INCLUDE_ARGS[@]}"

fetch() { # group artifact version -> jar path
  local group="$1" artifact="$2" version="$3"
  local path="${group//.//}/$artifact/$version/$artifact-$version.jar"
  local dest="$DEPS/$artifact-$version.jar"
  if [[ -f "$dest" ]]; then return 0; fi
  for base in "${MVN_BASES[@]}"; do
    for attempt in 1 2 3 4; do
      if curl -fsSL --retry 2 -o "$dest.tmp" "$base/$path" 2>/dev/null \
        && (file "$dest.tmp" | grep -q -E "Java archive|Zip archive"); then
        mv "$dest.tmp" "$dest"
        echo "fetched $artifact-$version.jar"
        return 0
      fi
      sleep 5
    done
  done
  echo "ERROR: could not download $artifact-$version.jar" >&2
  return 1
}

fetch com.google.protobuf protobuf-java "$PROTOBUF_VERSION"
fetch com.google.protobuf protobuf-java-util "$PROTOBUF_VERSION"
fetch com.google.code.gson gson "$GSON_VERSION"
# Runtime of protobuf-java-util (JsonFormat); see pom.xml for the same set.
fetch com.google.guava guava "$GUAVA_VERSION"
fetch com.google.guava failureaccess 1.0.1
fetch com.google.guava listenablefuture 9999.0-empty-to-avoid-conflict-with-guava
fetch com.google.code.findbugs jsr305 3.0.2
fetch com.google.j2objc j2objc-annotations 2.8
fetch com.google.errorprone error_prone_annotations 2.18.0
fetch junit junit "$JUNIT_VERSION"
fetch org.hamcrest hamcrest-core "$HAMCREST_VERSION"

CP="$DEPS/protobuf-java-$PROTOBUF_VERSION.jar:$DEPS/protobuf-java-util-$PROTOBUF_VERSION.jar"
CP="$CP:$DEPS/gson-$GSON_VERSION.jar:$DEPS/guava-$GUAVA_VERSION.jar"
CP="$CP:$DEPS/failureaccess-1.0.1.jar:$DEPS/listenablefuture-9999.0-empty-to-avoid-conflict-with-guava.jar"
CP="$CP:$DEPS/jsr305-3.0.2.jar:$DEPS/j2objc-annotations-2.8.jar:$DEPS/error_prone_annotations-2.18.0.jar"
TEST_CP="$CP:$DEPS/junit-$JUNIT_VERSION.jar:$DEPS/hamcrest-core-$HAMCREST_VERSION.jar"

echo "==> compiling main sources ($(find "$SDK_DIR/src/main/java" -name '*.java' | wc -l) files)"
# shellcheck disable=SC2046
javac -nowarn -encoding UTF-8 -cp "$CP" -d "$CLASSES" \
  $(find "$SDK_DIR/src/main/java" -name '*.java')

echo "==> compiling tests"
# shellcheck disable=SC2046
javac -nowarn -encoding UTF-8 -cp "$CP:$CLASSES:$TEST_CP" -d "$TEST_CLASSES" \
  $(find "$SDK_DIR/src/test/java" -name '*.java')

echo "==> running tests"
java -cp "$TEST_CLASSES:$CLASSES:$TEST_CP" \
  org.junit.runner.JUnitCore dev.tokuly.sdk.ContractTest

echo "==> compiling example"
# shellcheck disable=SC2046
javac -nowarn -encoding UTF-8 -cp "$CP:$CLASSES" -d "$EXAMPLE_CLASSES" \
  $(find "$SDK_DIR/examples" -name '*.java')

echo "==> running example (offline smoke)"
java -cp "$EXAMPLE_CLASSES:$CLASSES:$CP" Example

echo "ALL DONE"

#!/usr/bin/env bash
# Downloads pinned JVM dependencies from Maven Central into sdk/kotlin/.deps.
# Re-run any time; existing files are reused.
set -euo pipefail

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
SDK_DIR="$(dirname "$SCRIPT_DIR")"
DEPS_DIR="${DEPS_DIR:-$SDK_DIR/.deps}"
mkdir -p "$DEPS_DIR"

MAVEN="${MAVEN_BASE:-https://repo1.maven.org/maven2}"

fetch() {
  local path="$1"
  local dest="$DEPS_DIR/$(basename "$path")"
  if [ -f "$dest" ] && [ "$(stat -c%s "$dest")" -gt 10000 ]; then
    echo "reuse $(basename "$path")"
    return 0
  fi
  local attempt=1
  while [ "$attempt" -le 8 ]; do
    if curl -sSL --max-time 120 -o "$dest" "$MAVEN/$path" \
      && [ "$(stat -c%s "$dest")" -gt 10000 ]; then
      echo "fetched $(basename "$path") ($(stat -c%s "$dest") bytes)"
      return 0
    fi
    echo "retry $path (attempt $attempt)" >&2
    sleep $((attempt * 5))
    attempt=$((attempt + 1))
  done
  echo "FAILED to fetch $path" >&2
  return 1
}

fetch "com/google/protobuf/protobuf-java/4.29.3/protobuf-java-4.29.3.jar"
fetch "com/google/protobuf/protobuf-java-util/4.29.3/protobuf-java-util-4.29.3.jar"
fetch "com/google/code/gson/gson/2.11.0/gson-2.11.0.jar"
fetch "com/google/guava/guava/33.3.1-jre/guava-33.3.1-jre.jar"
fetch "org/jetbrains/kotlin/kotlin-stdlib/2.1.20/kotlin-stdlib-2.1.20.jar"
fetch "org/jetbrains/kotlinx/kotlinx-coroutines-core-jvm/1.10.1/kotlinx-coroutines-core-jvm-1.10.1.jar"
fetch "org/junit/platform/junit-platform-console-standalone/1.11.0/junit-platform-console-standalone-1.11.0.jar"

echo "deps ready in $DEPS_DIR"

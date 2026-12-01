#!/usr/bin/env bash
# Runs the C++ contract suite against the local mock server.
# No network access and no Tokuly credentials are required.
set -euo pipefail
cd "$(dirname "$0")/.."

PORT_FILE="$(mktemp)"
python3 tests/mock_server.py --port 0 >"$PORT_FILE" 2>&1 &
MOCK_PID=$!
cleanup() {
  kill "$MOCK_PID" 2>/dev/null || true
  rm -f "$PORT_FILE"
}
trap cleanup EXIT

for _ in $(seq 1 50); do
  if grep -q '^PORT=' "$PORT_FILE" 2>/dev/null; then break; fi
  sleep 0.1
done
PORT="$(sed -n 's/^PORT=//p' "$PORT_FILE" | head -1)"
if [ -z "$PORT" ]; then
  echo "mock server did not start" >&2
  cat "$PORT_FILE" >&2
  exit 1
fi

# Contract tests work against either a make-built or /tmp-built binary.
BIN="${1:-build/contract_tests}"
if [ ! -x "$BIN" ]; then
  echo "contract test binary not found: $BIN (run 'make tests' first)" >&2
  exit 1
fi

TOKULY_MOCK_URL="http://127.0.0.1:$PORT" "$BIN"

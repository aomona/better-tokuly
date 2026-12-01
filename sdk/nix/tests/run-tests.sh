#!/bin/sh
# Tokuly Nix SDK — contract / smoke test runner.
#
# Runs without real Tokuly credentials against a local mock:
#   1. prefers the reference mock (sdk/contract/mock-server.mjs via node+tsx)
#   2. falls back to tests/contract-mock.py (python3 stdlib only)
# Then drives every vector in sdk/contract/cases.json through
# bin/tokuly-call / bin/tokuly-stream, verifies the generated Nix catalog,
# runs the Nix static checks, and executes the shipped examples.
#
# Usage: sh tests/run-tests.sh [--no-node] [--port N]
# Exit 0 only when every stage passes.
set -u

NIX_DIR="$(CDPATH= cd -- "$(dirname -- "$0")/.." && pwd)"
CONTRACT_DIR="$NIX_DIR/../contract"
PORT=18771
FORCE_PY=0

while [ $# -gt 0 ]; do
  case "$1" in
    --no-node) FORCE_PY=1; shift ;;
    --port) PORT="$2"; shift 2 ;;
    *) echo "unknown option: $1" >&2; exit 2 ;;
  esac
done

BASE_URL="http://127.0.0.1:$PORT"
MOCK_PID=""
BACKEND=""

cleanup() {
  if [ -n "$MOCK_PID" ]; then kill "$MOCK_PID" 2>/dev/null || true; fi
}
trap cleanup EXIT INT TERM

find_node() {
  if command -v node >/dev/null 2>&1; then command -v node; return 0; fi
  # Common nvm layout (also used on this project's dev machines).
  for candidate in "$HOME/.nvm/versions/node"/*/bin/node; do
    if [ -x "$candidate" ]; then echo "$candidate"; return 0; fi
  done
  return 1
}

start_reference_mock() {
  NODE_BIN="$1"
  if [ ! -d "$CONTRACT_DIR/node_modules" ]; then return 1; fi
  (cd "$CONTRACT_DIR" && exec "$NODE_BIN" --import tsx mock-server.mjs --port "$PORT" \
    >"$NIX_DIR/tests/.mock.log" 2>&1) &
  MOCK_PID=$!
  # Wait for readiness (up to ~20s for tsx startup).
  i=0
  while [ "$i" -lt 100 ]; do
    if curl -s -o /dev/null "$BASE_URL/__contract/requests" 2>/dev/null; then return 0; fi
    # Bail out early if the mock process died (e.g. missing deps).
    if ! kill -0 "$MOCK_PID" 2>/dev/null; then return 1; fi
    sleep 0.2
    i=$((i + 1))
  done
  return 1
}

start_fallback_mock() {
  (exec python3 "$NIX_DIR/tests/contract-mock.py" "$PORT" \
    >"$NIX_DIR/tests/.mock.log" 2>&1) &
  MOCK_PID=$!
  i=0
  while [ "$i" -lt 50 ]; do
    if curl -s -o /dev/null "$BASE_URL/__contract/requests" 2>/dev/null; then return 0; fi
    if ! kill -0 "$MOCK_PID" 2>/dev/null; then return 1; fi
    sleep 0.2
    i=$((i + 1))
  done
  return 1
}

STAGE_FAIL=0
stage() {
  echo "=== $1 ==="
  shift
  if "$@" 2>&1; then
    echo "--- stage ok: $1"
  else
    echo "--- stage FAILED: $1"
    STAGE_FAIL=1
  fi
}

if [ "$FORCE_PY" -eq 0 ]; then
  if NODE_BIN="$(find_node)" && start_reference_mock "$NODE_BIN"; then
    BACKEND="reference mock (node $("$NODE_BIN" --version 2>/dev/null) + tsx)"
  elif start_fallback_mock; then
    BACKEND="fallback mock (python3 stdlib)"
  else
    echo "could not start any mock server; see tests/.mock.log" >&2
    tail -5 "$NIX_DIR/tests/.mock.log" 2>/dev/null >&2 || true
    exit 2
  fi
else
  if start_fallback_mock; then
    BACKEND="fallback mock (python3 stdlib, --no-node)"
  else
    echo "could not start fallback mock server" >&2
    exit 2
  fi
fi
echo "mock backend: $BACKEND"

stage "shell syntax" sh -c "sh -n $NIX_DIR/bin/tokuly-call && sh -n $NIX_DIR/bin/tokuly-stream && echo syntax-ok"
stage "generated catalog check" python3 "$NIX_DIR/tests/check-generated.py"
stage "nix static checks" python3 "$NIX_DIR/tests/nix-syntax-check.py"
stage "generator reproducibility" sh -c "cd $NIX_DIR && python3 tools/generate-nix.py --check"

echo "=== contract vectors ($BACKEND) ==="
if python3 "$NIX_DIR/tests/drive-contract.py" "$BASE_URL" "$BASE_URL/__contract/requests"; then
  echo "--- stage ok: contract vectors"
else
  echo "--- stage FAILED: contract vectors"
  STAGE_FAIL=1
fi

echo "=== examples ==="
if TOKULY_BASE_URL="$BASE_URL" TOKULY_ACCESS_TOKEN="contract-token" \
    sh "$NIX_DIR/examples/get-auth-capabilities.sh" >/dev/null; then
  echo "--- stage ok: get-auth-capabilities.sh"
else
  echo "--- stage FAILED: get-auth-capabilities.sh"
  STAGE_FAIL=1
fi
if TOKULY_BASE_URL="$BASE_URL" TOKULY_ACCESS_TOKEN="contract-token" \
    sh "$NIX_DIR/examples/watch-friend-locations.sh" | grep -q user-1; then
  echo "--- stage ok: watch-friend-locations.sh"
else
  echo "--- stage FAILED: watch-friend-locations.sh"
  STAGE_FAIL=1
fi

if [ "$STAGE_FAIL" -eq 0 ]; then
  echo
  echo "ALL NIX SDK TESTS PASSED (backend: $BACKEND)"
else
  echo
  echo "NIX SDK TESTS FAILED (backend: $BACKEND)"
fi
exit "$STAGE_FAIL"

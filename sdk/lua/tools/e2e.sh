#!/bin/sh
# Live end-to-end check: starts the reference contract mock server (node),
# replays the contract vectors through the Lua SDK over real HTTP (curl),
# then stops the server. No Tokuly credentials needed.
# Usage: sh sdk/lua/tools/e2e.sh   (from the repo root)
set -eu

ROOT="$(cd "$(dirname "$0")/../../.." && pwd)"
export NVM_DIR="${NVM_DIR:-$HOME/.nvm}"
if [ -s "$NVM_DIR/nvm.sh" ]; then
  # shellcheck disable=SC1091
  . "$NVM_DIR/nvm.sh" >/dev/null 2>&1 || true
fi

PORT="${PORT:-18742}"
cd "$ROOT/sdk/contract"
node --import tsx "$ROOT/sdk/contract/mock-server.mjs" --port "$PORT" &
SERVER_PID=$!
trap 'kill $SERVER_PID 2>/dev/null || true' EXIT INT TERM

# Wait until OUR mock server answers with the contract shape (other agents
# run unrelated servers on nearby ports; the requests endpoint is unique).
for _ in $(seq 1 100); do
  if curl -s "http://127.0.0.1:$PORT/__contract/requests" | grep -q '"requests"'; then
    break
  fi
  sleep 0.2
done
curl -s -X POST "http://127.0.0.1:$PORT/__contract/reset" >/dev/null

LUA_BIN="${LUA_BIN:-texlua}"
if ! command -v "$LUA_BIN" >/dev/null 2>&1; then
  LUA_BIN="lua5.4"
fi
if ! command -v "$LUA_BIN" >/dev/null 2>&1; then
  LUA_BIN="lua"
fi

cd "$ROOT/sdk/lua"
TOKULY_E2E_URL="http://127.0.0.1:$PORT" "$LUA_BIN" spec/e2e_contract.lua

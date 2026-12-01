#!/usr/bin/env bash
# Starts the reference TypeScript/Connect contract mock server for
# cross-checking the Kotlin SDK (framing, headers, error shapes).
#
# The server tree is copied to a temp dir and its node_modules resolve there,
# so this never writes into the shared checkout. Requires node >= 20 and either
# pnpm or npm. In this checkout the SDK's node_modules are pre-installed; the
# script reuses a copied tree and only installs when node_modules is missing.
#
# Usage:
#   bash scripts/run-contract-node.sh [port]   # prints the base URL, runs in foreground
set -euo pipefail

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
SDK_DIR="$(dirname "$SCRIPT_DIR")"
REPO_ROOT="$(dirname "$(dirname "$SDK_DIR")")"
PORT="${1:-8080}"

WORK="$(mktemp -d "${TMPDIR:-/tmp}/tokuly-contract-XXXXXX")"
trap 'rm -rf "$WORK"' EXIT
cp -r "$REPO_ROOT/sdk/contract" "$WORK/contract"
cp -r "$REPO_ROOT/sdk/typescript" "$WORK/typescript"

NODE_BIN="$(command -v node || true)"
if [ -z "$NODE_BIN" ]; then
  echo "node >= 20 is required" >&2
  exit 1
fi

if [ ! -d "$WORK/contract/node_modules" ]; then
  if command -v pnpm >/dev/null 2>&1; then
    (cd "$WORK/typescript" && pnpm install --frozen-lockfile)
    (cd "$WORK/contract" && pnpm install --frozen-lockfile)
  else
    (cd "$WORK/typescript" && npm install --omit=dev --no-audit --no-fund)
    (cd "$WORK/contract" && npm install --no-audit --no-fund)
  fi
fi

if [ ! -x "$WORK/contract/node_modules/.bin/tsx" ]; then
  echo "tsx is not installed; cannot start the reference mock" >&2
  exit 1
fi

cd "$WORK/contract"
exec ./node_modules/.bin/tsx mock-server.mjs --port "$PORT"

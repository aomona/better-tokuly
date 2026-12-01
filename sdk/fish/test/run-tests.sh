#!/usr/bin/env sh
# Run the full fish SDK test suite (no credentials needed).
set -eu
cd "$(dirname "$0")/.."
echo "== smoke (offline) =="
fish test/smoke.fish
echo "== contract (local mock) =="
fish test/contract.fish

#!/bin/sh
# Example: unary RPC — read auth capabilities.
# No real credentials needed against the contract mock server.
set -eu

BASE_URL="${TOKULY_BASE_URL:-http://127.0.0.1:8080}"
TOKEN="${TOKULY_ACCESS_TOKEN:-contract-token}"

EXAMPLE_DIR="$(CDPATH= cd -- "$(dirname -- "$0")" && pwd)"

"$EXAMPLE_DIR/../bin/tokuly-call" \
  --base-url "$BASE_URL" \
  --token "$TOKEN" \
  --client "nix-sdk-example/0.1.0" \
  tokuly.identity.v1.AuthService/GetAuthCapabilities

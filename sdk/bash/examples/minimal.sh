#!/usr/bin/env bash
# Minimal unary example: read server capabilities (empty request).
set -euo pipefail
HERE="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
# shellcheck source=../lib/tokuly.sh
source "${HERE}/../lib/tokuly.sh"

: "${TOKULY_BASE_URL:=http://127.0.0.1:8080}"
: "${TOKULY_TOKEN:=contract-token}"

echo "POST ${TOKULY_BASE_URL}/tokuly.identity.v1.AuthService/GetAuthCapabilities"
RESPONSE="$(tokuly_call "tokuly.identity.v1.AuthService" "GetAuthCapabilities" '{}')"
echo "$RESPONSE" | jq .
echo "passkeysAvailable: $(printf '%s' "$RESPONSE" | jq -r '.capabilities.passkeysAvailable')"

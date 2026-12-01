#!/bin/sh
# hello.sh -- the HELLO.cbl example as plain shell/CLI calls.
# Same wire behavior; useful where no COBOL compiler is installed.
# Usage: sh examples/hello.sh [BASE_URL]
set -eu
BASE_URL="${1:-http://127.0.0.1:8080}"
BIN="$(dirname "$0")/../bin/tokuly-cobol"
TMP="$(mktemp -d)"
trap 'rm -rf "$TMP"' EXIT

echo '{}' > "$TMP/request.json"
"$BIN" unary \
  --base-url "$BASE_URL" \
  --service tokuly.identity.v1.AuthService \
  --method GetAuthCapabilities \
  --request-file "$TMP/request.json" \
  --token "${TOKULY_ACCESS_TOKEN:-contract-token}" \
  --output "$TMP/response.json" \
  --error-file "$TMP/error.json" \
  --result-file "$TMP/result.txt"
echo "--- response ---"
cat "$TMP/response.json"
echo "--- result ---"
cat "$TMP/result.txt"

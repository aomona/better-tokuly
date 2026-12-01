#!/usr/bin/env zsh
# Tokuly zsh SDK quickstart: unary RPC + error introspection.
#
# Against a local mock (no credentials):
#   zsh tests/mock_server.py --port 18080 &  # or run contract tests instead
#   TOKULY_BASE_URL=http://127.0.0.1:18080 TOKULY_TOKEN=contract-token zsh examples/quickstart.zsh
#
# Against production:
#   export TOKULY_BASE_URL="https://api.tokuly.example"
#   export TOKULY_TOKEN="tok_..."
#   zsh examples/quickstart.zsh

emulate -L zsh
setopt no_unset pipe_fail

EXAMPLES_DIR="${0:A:h}"
source "${EXAMPLES_DIR}/../lib/tokuly.zsh"
source "${EXAMPLES_DIR}/../generated/services.zsh"

: ${TOKULY_BASE_URL:="https://api.tokuly.example"}
: ${TOKULY_TOKEN:=""}

print "== 1. capabilities (generic dispatcher) =="
tokuly::call tokuly.identity.v1.AuthService GetAuthCapabilities '{}'

print ""
print "== 2. sign-in (generated wrapper, lowerCamelCase protoJSON) =="
tokuly__tokuly_identity_v1_AuthService__SignIn '{
  "identifier": "alice",
  "password": "secret",
  "client": {"platform": "PLATFORM_ANDROID", "deviceName": "Pixel 10", "appVersion": "1.0.0"},
  "addAccount": false
}'

print ""
print "== 3. error handling (rate-limited handle) =="
if tokuly__tokuly_identity_v1_AuthService__CheckHandle '{"handle":"rate-limited"}'; then
  print "handle is available"
else
  print "check failed: code=${TOKULY_LAST_CODE} message=${TOKULY_LAST_MESSAGE} reason=${TOKULY_LAST_REASON} status=${TOKULY_LAST_STATUS}"
fi

print ""
print "== 4. catalog discovery =="
print "services: ${#TOKULY_SERVICES[@]}  rpcs: ${#TOKULY_RPC_KIND[@]}"
tokuly::methods tokuly.identity.v1.AuthService | head -n 5

#!/bin/sh
# Minimal Tokuly sh SDK example (unary RPCs).
#
# Runs against the bundled mock server, so it needs no real credentials:
#   sh examples/example.sh
#
# Against a real backend, export TOKULY_BASE_URL and TOKULY_TOKEN and call
# the same tokuly_call / tokuly CLI commands shown below.
set -u

HERE=$(dirname "$0")
SDK_DIR=$(dirname "$HERE")
TOKULY_LIB_DIR=$SDK_DIR/lib
export TOKULY_LIB_DIR
# shellcheck disable=SC1091
. "$SDK_DIR/lib/tokuly.sh"

# --- start a local mock (self-contained demo, no credentials) ----------------
PORT=$(python3 -c 'import socket;s=socket.socket();s.bind(("127.0.0.1",0));print(s.getsockname()[1]);s.close()')
python3 "$SDK_DIR/tests/mock_server.py" "$PORT" >/dev/null 2>&1 &
MOCK_PID=$!
trap 'kill $MOCK_PID 2>/dev/null || true' EXIT INT TERM
i=0
while [ $i -lt 50 ]; do
  if curl -s -o /dev/null "http://127.0.0.1:$PORT/__contract/requests" 2>/dev/null; then
    break
  fi
  sleep 0.1
  i=$((i + 1))
done

export TOKULY_BASE_URL="http://127.0.0.1:$PORT"
export TOKULY_TOKEN="example-token"

printf 'tokuly sh SDK %s\n\n' "$TOKULY_SH_SDK_VERSION"

# 1. Empty unary request: fetch auth capabilities.
printf '$ tokuly call tokuly.identity.v1.AuthService GetAuthCapabilities\n'
tokuly_call tokuly.identity.v1.AuthService GetAuthCapabilities '{}'
printf '\n'

# 2. protoJSON request with nested message + enum (lowerCamelCase names are
#    passed through untouched).
printf '$ tokuly call tokuly.identity.v1.AuthService SignIn ...\n'
tokuly_call tokuly.identity.v1.AuthService SignIn \
  '{"identifier":"alice","password":"secret","client":{"platform":"PLATFORM_ANDROID"},"addAccount":false}'
printf '\n'

# 3. Errors become a JSON envelope on stderr; exit status is non-zero.
printf '$ tokuly call tokuly.identity.v1.AuthService CheckHandle ...\n'
if tokuly_call tokuly.identity.v1.AuthService CheckHandle '{"handle":"rate-limited"}'; then
  printf '(unexpected success)\n'
else
  printf '(exit %s, envelope was printed to stderr above)\n' "$?"
fi
printf '\n'

# 4. The same calls through the CLI, with --field and --pretty helpers.
printf '$ tokuly call ... --field handle=alice --pretty\n'
"$SDK_DIR/bin/tokuly" call tokuly.identity.v1.AuthService CheckHandle \
  --field handle=alice --pretty 2>/dev/null || true
printf '(no contract case for handle=alice, so the mock answered 404)\n'

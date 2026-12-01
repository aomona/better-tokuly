#!/bin/sh
# Tokuly sh SDK — smoke/contract tests (POSIX sh, no credentials needed).
#
# Spins up tests/mock_server.py (Python stdlib, serves sdk/contract/cases.json
# vectors) and verifies wire behavior: paths, headers, protoJSON names,
# nested/enum/repeated/int64/bytes/Timestamp/oneof, error envelopes, and
# incremental server-streaming decode.
#
# Usage: sh tests/test.sh   (run from sdk/sh)
set -u

HERE=$(dirname "$0")
SDK_DIR=$(dirname "$HERE")
# shellcheck disable=SC1091
TOKULY_LIB_DIR=$SDK_DIR/lib
export TOKULY_LIB_DIR
. "$SDK_DIR/lib/tokuly.sh"
tokuly__load_catalog

PASS=0
FAIL=0

ok() {
  PASS=$((PASS + 1))
  printf 'ok   %s\n' "$1"
}

bad() {
  FAIL=$((FAIL + 1))
  printf 'FAIL %s\n' "$1"
  [ -n "${2:-}" ] && printf '     %s\n' "$2"
}

assert_eq() {
  # assert_eq NAME EXPECTED ACTUAL
  if [ "$2" = "$3" ]; then
    ok "$1"
  else
    bad "$1" "expected [$2] got [$3]"
  fi
}

assert_json_eq() {
  # assert_json_eq NAME EXPECTED_JSON ACTUAL_JSON (key order insensitive)
  _e=$(printf '%s' "$2" | jq -S -c . 2>/dev/null)
  _a=$(printf '%s' "$3" | jq -S -c . 2>/dev/null)
  if [ "$_e" = "$_a" ] && [ -n "$_e" ]; then
    ok "$1"
  else
    bad "$1" "expected $_e got $_a"
  fi
}

# --- mock server -------------------------------------------------------------
command -v python3 >/dev/null 2>&1 || { printf 'FAIL tests need python3\n'; exit 1; }
PORT=$(python3 -c 'import socket;s=socket.socket();s.bind(("127.0.0.1",0));print(s.getsockname()[1]);s.close()')
python3 "$HERE/mock_server.py" "$PORT" >"$HERE/.mock-port" 2>"$HERE/.mock-err" &
MOCK_PID=$!
# Wait for the socket.
i=0
while [ $i -lt 50 ]; do
  if (echo >/dev/tcp/127.0.0.1/"$PORT") 2>/dev/null; then
    break
  fi
  # Fall back to curl when /dev/tcp is unavailable (dash).
  if curl -s -o /dev/null "http://127.0.0.1:$PORT/__contract/requests" 2>/dev/null; then
    break
  fi
  sleep 0.1
  i=$((i + 1))
done

cleanup() {
  kill $MOCK_PID 2>/dev/null || true
  wait $MOCK_PID 2>/dev/null || true
  rm -f "$HERE/.mock-port" "$HERE/.mock-err"
}
trap cleanup EXIT INT TERM

export TOKULY_BASE_URL="http://127.0.0.1:$PORT"
export TOKULY_TOKEN="contract-token"
export TOKULY_TIMEOUT="10"
export TOKULY_CLIENT_PLATFORM="sh-sdk-test"

reset_mock() {
  curl -s -X POST "http://127.0.0.1:$PORT/__contract/reset" -o /dev/null
}

last_request_field() {
  # last_request_field JQ_FILTER
  curl -s "http://127.0.0.1:$PORT/__contract/requests" | jq -r ".requests[-1]$1"
}

# --- 1. generated catalog coverage -------------------------------------------
assert_eq "catalog service count" "123" "$TOKULY_SERVICE_COUNT"
assert_eq "catalog method count" "1156" "$TOKULY_METHOD_COUNT"
assert_eq "service list length" "123" "$(tokuly_list_services | wc -l | tr -d ' ')"
_TOTAL=0
tokuly_list_services | while IFS= read -r _s; do
  _n=$(tokuly__rpc_count_for "$_s")
  printf '%s\n' "$_n" >>"$HERE/.counts"
done
rm -f "$HERE/.counts"
# Portable sum without the subshell trap: recount in-process.
_TOTAL=$(tokuly_list_services | while IFS= read -r _s; do tokuly__rpc_count_for "$_s"; done | awk '{s+=$1} END {print s}')
assert_eq "catalog covers every RPC" "1156" "$_TOTAL"
assert_eq "rpc path lookup" "/tokuly.identity.v1.AuthService/CheckHandle" \
  "$(tokuly__rpc_path tokuly.identity.v1.AuthService CheckHandle)"
assert_eq "streaming kind" "server_streaming" \
  "$(tokuly__rpc_kind tokuly.geo.v1.LocationService WatchFriendLocations)"
assert_eq "all 4 non-unary are server-streaming" "4" \
  "$(tokuly_list_services | while IFS= read -r _s; do
      tokuly__method_list "$_s" | while IFS= read -r _m; do tokuly__rpc_kind "$_s" "$_m"; done
    done | grep -c server_streaming)"

# --- 2. unary empty success + headers ----------------------------------------
reset_mock
RESP=$(tokuly_call tokuly.identity.v1.AuthService GetAuthCapabilities '{}')
assert_json_eq "auth capabilities body" '{"capabilities":{"passkeysAvailable":true}}' "$RESP"
assert_eq "request path" "/tokuly.identity.v1.AuthService/GetAuthCapabilities" \
  "$(last_request_field '.path')"
assert_eq "bearer token sent" "Bearer contract-token" \
  "$(last_request_field '.headers.authorization')"
assert_eq "connect protocol version" "1" \
  "$(last_request_field '.headers["connect-protocol-version"]')"
assert_eq "unary content-type" "application/json" \
  "$(last_request_field '.headers["content-type"]')"

# --- 3. nested message + enum -------------------------------------------------
reset_mock
RESP=$(tokuly_call tokuly.identity.v1.AuthService SignIn \
  '{"identifier":"alice","password":"secret","client":{"platform":"PLATFORM_ANDROID","deviceName":"Pixel 10","appVersion":"1.0.0","deviceId":"device-1","locale":"ja-JP","timeZone":"Asia/Tokyo"},"addAccount":false}')
assert_json_eq "sign-in response" \
  '{"accessToken":"access-token","refreshToken":"refresh-token","mfaRequired":false,"sessionId":"session-1"}' \
  "$RESP"

# --- 4. well-known types (Timestamp, repeated, enum) --------------------------
reset_mock
RESP=$(tokuly_call tokuly.spaces.v1.SpaceService UpdateSpace \
  '{"spaceId":"space-1","title":"勉強会","tags":["study","friends"],"setTags":true,"audience":"SPACE_AUDIENCE_FRIENDS","scheduledAt":"2026-12-01T10:00:00Z"}')
assert_json_eq "update-space response" '{}' "$RESP"

# --- 5. int64 as string -------------------------------------------------------
reset_mock
RESP=$(tokuly_call tokuly.social.v1.FollowService UpdateFollowPrefs \
  '{"userId":"user-1","muted":true,"muteSeconds":"3600","notifyLevel":"FOLLOW_NOTIFY_LEVEL_ALL"}')
assert_json_eq "int64 response" '{}' "$RESP"

# --- 6. bytes as base64 -------------------------------------------------------
reset_mock
RESP=$(tokuly_call tokuly.stamp.v1.StampLibraryService CutOutSubject '{"image":"AQID"}')
assert_json_eq "bytes response" '{}' "$RESP"

# --- 7. oneof -----------------------------------------------------------------
reset_mock
RESP=$(tokuly_call tokuly.ask.v1.QuestionBoxService BlockSender '{"questionId":"question-1"}')
assert_json_eq "oneof response" '{}' "$RESP"

# --- 8. Connect error envelope ------------------------------------------------
reset_mock
if ERR=$(tokuly_call tokuly.identity.v1.AuthService CheckHandle '{"handle":"rate-limited"}' 2>&1); then
  bad "connect error exits non-zero" "exit 0 with [$ERR]"
else
  ST=$?
  ok "connect error exits non-zero"
  assert_eq "connect error code" "resource_exhausted" "$(printf '%s' "$ERR" | jq -r .code)"
  assert_eq "connect error message" "too many handle checks" "$(printf '%s' "$ERR" | jq -r .message)"
  assert_eq "connect error reason" "RATE_LIMITED" "$(printf '%s' "$ERR" | jq -r .reason)"
  assert_eq "connect error http status" "429" "$(printf '%s' "$ERR" | jq -r .httpStatus)"
  assert_eq "connect error details" "RATE_LIMITED" "$(printf '%s' "$ERR" | jq -r '.details[0].value')"
fi

# --- 9. non-JSON gateway error ------------------------------------------------
reset_mock
if ERR=$(tokuly_call tokuly.identity.v1.AuthService VerifyEmail '{"token":"gateway-error"}' 2>&1); then
  bad "gateway error exits non-zero" "exit 0 with [$ERR]"
else
  ok "gateway error exits non-zero"
  assert_eq "gateway http status" "502" "$(printf '%s' "$ERR" | jq -r .httpStatus)"
  assert_eq "gateway raw body" "bad gateway" "$(printf '%s' "$ERR" | jq -r .rawBody)"
fi

# --- 10. server-streaming success (incremental JSONL) --------------------------
reset_mock
STREAM_OUT=$("$HERE/../bin/tokuly" stream tokuly.geo.v1.LocationService WatchFriendLocations '{}' 2>"$HERE/.stream-err")
ST=$?
assert_eq "stream exit 0" "0" "$ST"
assert_eq "stream message count" "2" "$(printf '%s\n' "$STREAM_OUT" | grep -c .)"
assert_eq "stream first user" "user-1" "$(printf '%s\n' "$STREAM_OUT" | sed -n '1p' | jq -r .location.userId)"
assert_eq "stream second user" "user-2" "$(printf '%s\n' "$STREAM_OUT" | sed -n '2p' | jq -r .location.userId)"
assert_eq "stream request content-type" "application/connect+json" \
  "$(last_request_field '.headers["content-type"]')"
rm -f "$HERE/.stream-err"

# --- 11. streaming is incremental (first frame before end of stream) ----------
FIFO=$HERE/.incr-fifo
rm -f "$FIFO"
mkfifo "$FIFO"
# Producer: one frame, a pause, then the rest + end frame.
python3 - "$FIFO" <<'PYEOF' &
import json, struct, sys, time
path = sys.argv[1]
def frame(payload, end=False):
    return bytes([0x02 if end else 0x00]) + struct.pack(">I", len(payload)) + payload
with open(path, "wb") as f:
    f.write(frame(json.dumps({"location": {"userId": "early-bird"}}).encode()))
    f.flush()
    time.sleep(3)
    f.write(frame(json.dumps({"location": {"userId": "late"}}).encode()))
    f.write(frame(b"{}", end=True))
PYEOF
PROD_PID=$!
HDR_TMP=$(mktemp)
printf 'HTTP/1.1 200 OK\r\nContent-Type: application/connect+json\r\n\r\n' >"$HDR_TMP"
timeout 10 python3 "$SDK_DIR/lib/decode_stream.py" "$HDR_TMP" <"$FIFO" >"$HERE/.incr-out" 2>"$HERE/.incr-err" &
DEC_PID=$!
# The first message must be observable while the producer is still paused.
sleep 1
if grep -q early-bird "$HERE/.incr-out" 2>/dev/null; then
  ok "streaming decodes incrementally (first frame before stream end)"
else
  bad "streaming decodes incrementally (first frame before stream end)" "no early output"
fi
wait $DEC_PID
assert_eq "incremental stream exit 0" "0" "$?"
assert_eq "incremental second message" "late" "$(sed -n '2p' "$HERE/.incr-out" | jq -r .location.userId)"
wait $PROD_PID 2>/dev/null
rm -f "$FIFO" "$HERE/.incr-out" "$HERE/.incr-err" "$HDR_TMP"

# --- 12. streaming end-frame error --------------------------------------------
reset_mock
if ERR=$("$HERE/../bin/tokuly" stream tokuly.geo.v1.LocationService WatchLiveShare '{"token":"expired-token"}' 2>&1); then
  bad "stream error exits non-zero" "exit 0 with [$ERR]"
else
  ok "stream error exits non-zero"
  assert_eq "stream error code" "permission_denied" "$(printf '%s' "$ERR" | jq -r .code)"
  assert_eq "stream error message" "location sharing is disabled" "$(printf '%s' "$ERR" | jq -r .message)"
fi

# --- 13. validation errors ----------------------------------------------------
if tokuly_call no.such.Service Nope '{}' 2>/dev/null; then
  bad "unknown service fails"
else
  assert_eq "unknown service exit 2" "2" "$?" 
fi
if tokuly_call tokuly.identity.v1.AuthService Nope '{}' 2>/dev/null; then
  bad "unknown method fails"
else
  assert_eq "unknown method exit 2" "2" "$?"
fi
if tokuly_call tokuly.identity.v1.AuthService CheckHandle '{oops' 2>/dev/null; then
  bad "invalid JSON body fails"
else
  assert_eq "invalid JSON exit 2" "2" "$?"
fi
if tokuly_stream tokuly.identity.v1.AuthService CheckHandle '{}' 2>/dev/null; then
  bad "stream on unary fails"
else
  assert_eq "stream-on-unary exit 2" "2" "$?"
fi
if tokuly_call tokuly.geo.v1.LocationService WatchFriendLocations '{}' 2>/dev/null; then
  bad "call on streaming fails"
else
  assert_eq "call-on-streaming exit 2" "2" "$?"
fi

# --- 14. CLI surface -----------------------------------------------------------
assert_eq "cli list-services count" "123" "$("$HERE/../bin/tokuly" list-services | wc -l | tr -d ' ')"
assert_eq "cli list-methods AuthService" "22" "$("$HERE/../bin/tokuly" list-methods tokuly.identity.v1.AuthService | wc -l | tr -d ' ')"
reset_mock
RESP=$("$HERE/../bin/tokuly" call tokuly.identity.v1.AuthService CheckHandle --field handle=alice --pretty 2>/dev/null || true)
# No contract case for handle=alice -> 404 not_found envelope on stderr; stdout empty.
assert_eq "cli --field sends lowerCamel body" "alice" "$(last_request_field '.body.handle')"
reset_mock
printf '{"handle":"rate-limited"}' >"$HERE/.body.json"
"$HERE/../bin/tokuly" call tokuly.identity.v1.AuthService CheckHandle --body-file "$HERE/.body.json" >/dev/null 2>"$HERE/.cli-err" || true
assert_eq "cli --body-file error reason" "RATE_LIMITED" "$(jq -r .reason "$HERE/.cli-err")"
rm -f "$HERE/.body.json" "$HERE/.cli-err"

printf '\n----\npass=%d fail=%d\n' "$PASS" "$FAIL"
[ "$FAIL" -eq 0 ]

#!/usr/bin/env zsh
# Contract tests for the Tokuly zsh SDK. No real credentials needed:
# spins up tests/mock_server.py (stdlib only) and exercises the SDK against
# every case in sdk/contract/cases.json.
#
# Usage: zsh tests/contract_test.zsh
# Exit 0 when all assertions pass, 1 otherwise.

emulate -L zsh
setopt no_unset pipe_fail

TESTS_DIR="${0:A:h}"
ZSH_DIR="${TESTS_DIR:h}"
source "${ZSH_DIR}/lib/tokuly.zsh"
source "${ZSH_DIR}/generated/services.zsh"

integer PASS=0 FAIL=0
pass() { PASS=$(( PASS + 1 )); print "ok   - $1" }
fail() { FAIL=$(( FAIL + 1 )); print -u2 "FAIL - $1"; [[ -n "${2:-}" ]] && print -u2 "       ${2}" }

assert_eq() { # <label> <expected> <actual>
  if [[ "$2" == "$3" ]]; then pass "$1"; else fail "$1" "expected=<$2> actual=<$3>"; fi
}

assert_json_eq() { # <label> <expected-json> <actual-json>
  local e a
  e="$(print -r -- "$2" | jq -c -S '.' 2>/dev/null)" || { fail "$1" "bad expected JSON: $2"; return }
  a="$(print -r -- "$3" | jq -c -S '.' 2>/dev/null)" || { fail "$1" "bad actual JSON: $3"; return }
  assert_eq "$1" "$e" "$a"
}

# --- start mock server -------------------------------------------------------
python3 "${TESTS_DIR}/mock_server.py" --port 18085 > /tmp/tokuly-zsh-mock.log 2>&1 &
MOCK_PID=$!
trap 'kill $MOCK_PID 2>/dev/null; wait $MOCK_PID 2>/dev/null' EXIT INT TERM
BASE=""
integer i=0
while (( i < 50 )); do
  BASE="$(grep -a -m1 '^READY ' /tmp/tokuly-zsh-mock.log 2>/dev/null | awk '{print $2}')"
  [[ -n "$BASE" ]] && break
  sleep 0.1; i=$(( i + 1 ))
done
[[ -z "$BASE" ]] && { print -u2 "FAIL - mock server did not start"; cat /tmp/tokuly-zsh-mock.log; exit 1 }

TOKULY_BASE_URL="$BASE"
TOKULY_TOKEN="contract-token"
TOKULY_TIMEOUT=10

reset_mock() { curl -sS -X POST "$BASE/__contract/reset" -o /dev/null }

# --- 1. unary success: empty body, bearer token, lowerCamelCase response ----
reset_mock
out="$(tokuly::call tokuly.identity.v1.AuthService GetAuthCapabilities '{}')" && rc=0 || rc=$?
assert_eq "auth-capabilities exit 0" 0 "$rc"
assert_json_eq "auth-capabilities body" '{"capabilities":{"passkeysAvailable":true}}' "$out"

# --- 2. nested message + enum + lowerCamelCase passthrough -------------------
reset_mock
req='{"identifier":"alice","password":"secret","client":{"platform":"PLATFORM_ANDROID","deviceName":"Pixel 10","appVersion":"1.0.0","deviceId":"device-1","locale":"ja-JP","timeZone":"Asia/Tokyo"},"addAccount":false}'
out="$(tokuly::call tokuly.identity.v1.AuthService SignIn "$req")" && rc=0 || rc=$?
assert_eq "sign-in exit 0" 0 "$rc"
assert_json_eq "sign-in body" '{"accessToken":"access-token","refreshToken":"refresh-token","mfaRequired":false,"sessionId":"session-1"}' "$out"
sent="$(curl -sS "$BASE/__contract/requests" | jq -c '.requests[0]')"
assert_eq "sign-in path" "/tokuly.identity.v1.AuthService/SignIn" "$(print -r -- "$sent" | jq -r '.path')"
assert_eq "sign-in bearer" "Bearer contract-token" "$(print -r -- "$sent" | jq -r '.headers.authorization')"
assert_eq "sign-in connect header" "1" "$(print -r -- "$sent" | jq -r '.headers["connect-protocol-version"]')"
assert_eq "sign-in content-type" "application/json" "$(print -r -- "$sent" | jq -r '.headers["content-type"]')"
assert_json_eq "sign-in request lowerCamelCase preserved" "$req" "$(print -r -- "$sent" | jq -c '.body')"

# --- 3. well-known types: Timestamp, repeated, enum --------------------------
out="$(tokuly::call tokuly.spaces.v1.SpaceService UpdateSpace '{"spaceId":"space-1","title":"勉強会","tags":["study","friends"],"setTags":true,"audience":"SPACE_AUDIENCE_FRIENDS","scheduledAt":"2026-12-01T10:00:00Z"}')" && rc=0 || rc=$?
assert_eq "update-space exit 0" 0 "$rc"
assert_json_eq "update-space empty response" '{}' "$out"

# --- 4. int64 as protoJSON string --------------------------------------------
out="$(tokuly::call tokuly.social.v1.FollowService UpdateFollowPrefs '{"userId":"user-1","muted":true,"muteSeconds":"3600","notifyLevel":"FOLLOW_NOTIFY_LEVEL_ALL"}')" && rc=0 || rc=$?
assert_eq "follow-prefs exit 0" 0 "$rc"

# --- 5. bytes as protoJSON base64 --------------------------------------------
out="$(tokuly::call tokuly.stamp.v1.StampLibraryService CutOutSubject '{"image":"AQID"}')" && rc=0 || rc=$?
assert_eq "cut-out-subject exit 0" 0 "$rc"

# --- 6. oneof member passthrough ----------------------------------------------
out="$(tokuly::call tokuly.ask.v1.QuestionBoxService BlockSender '{"questionId":"question-1"}')" && rc=0 || rc=$?
assert_eq "block-sender exit 0" 0 "$rc"

# --- 7. Connect error: status/code/message/details/x-tokuly-error ------------
reset_mock
tokuly::reset_last
# NOTE: TOKULY_LAST_* globals only propagate in the current shell, so the
# captured call below asserts the exit code while the globals are asserted
# after an uncaptured re-run.
out="$(tokuly::call tokuly.identity.v1.AuthService CheckHandle '{"handle":"rate-limited"}' 2>/tmp/tokuly-err.txt)" && rc=0 || rc=$?
assert_eq "connect-error exit 10" 10 "$rc"
tokuly::call tokuly.identity.v1.AuthService CheckHandle '{"handle":"rate-limited"}' >/dev/null 2>&1; rc=$?
assert_eq "connect-error exit 10 (2)" 10 "$rc"
assert_eq "connect-error status (2)" 429 "$TOKULY_LAST_STATUS"
assert_eq "connect-error code (2)" "resource_exhausted" "$TOKULY_LAST_CODE"
assert_eq "connect-error message (2)" "too many handle checks" "$TOKULY_LAST_MESSAGE"
assert_eq "connect-error reason (2)" "RATE_LIMITED" "$TOKULY_LAST_REASON"
assert_json_eq "connect-error details" '[{"type":"google.protobuf.StringValue","value":"RATE_LIMITED"}]' "$TOKULY_LAST_DETAILS"

# --- 8. non-JSON gateway error: status + raw body ------------------------------
tokuly::call tokuly.identity.v1.AuthService VerifyEmail '{"token":"gateway-error"}' >/dev/null 2>&1; rc=$?
assert_eq "non-json-error exit 10" 10 "$rc"
assert_eq "non-json-error status" 502 "$TOKULY_LAST_STATUS"
assert_eq "non-json-error raw" "bad gateway" "$TOKULY_LAST_RAW"

# --- 9. server streaming success: 2 data frames + end frame ------------------
reset_mock
tokuly::reset_last
out="$(tokuly::call_stream tokuly.geo.v1.LocationService WatchFriendLocations '{}')" && rc=0 || rc=$?
assert_eq "stream exit 0" 0 "$rc"
assert_eq "stream line count" 2 "$(print -r -- "$out" | grep -c .)"
assert_json_eq "stream msg 1" '{"location":{"userId":"user-1"}}' "$(print -r -- "$out" | sed -n '1p')"
assert_json_eq "stream msg 2" '{"location":{"userId":"user-2"}}' "$(print -r -- "$out" | sed -n '2p')"
sent="$(curl -sS "$BASE/__contract/requests" | jq -c '.requests[0]')"
assert_eq "stream content-type" "application/connect+json" "$(print -r -- "$sent" | jq -r '.headers["content-type"]')"
assert_eq "stream connect header" "1" "$(print -r -- "$sent" | jq -r '.headers["connect-protocol-version"]')"

# --- 10. streaming end-frame error --------------------------------------------
tokuly::call_stream tokuly.geo.v1.LocationService WatchLiveShare '{"token":"expired-token"}' >/dev/null 2>&1; rc=$?
assert_eq "stream-error exit 11" 11 "$rc"
assert_eq "stream-error code" "permission_denied" "$TOKULY_LAST_CODE"
assert_eq "stream-error message" "location sharing is disabled" "$TOKULY_LAST_MESSAGE"

# --- 11. generated wrapper functions (unary + streaming) ----------------------
reset_mock
out="$(tokuly__tokuly_identity_v1_AuthService__GetAuthCapabilities '{}')" && rc=0 || rc=$?
assert_eq "wrapper unary exit 0" 0 "$rc"
assert_json_eq "wrapper unary body" '{"capabilities":{"passkeysAvailable":true}}' "$out"
out="$(tokuly__tokuly_geo_v1_LocationService__WatchFriendLocations '{}')" && rc=0 || rc=$?
assert_eq "wrapper stream exit 0" 0 "$rc"
assert_eq "wrapper stream count" 2 "$(print -r -- "$out" | grep -c .)"

# --- 12. unknown RPC guard ------------------------------------------------------
tokuly::call tokuly.nope.v1.NopeService Nope '{}' >/dev/null 2>&1; rc=$?
assert_eq "unknown rpc rejected" 1 "$rc"

# --- 13. invalid JSON body ------------------------------------------------------
tokuly::call tokuly.identity.v1.AuthService SignIn '{oops' >/dev/null 2>&1; rc=$?
assert_eq "invalid json rejected" 1 "$rc"

print ""
print "contract: ${PASS} passed, ${FAIL} failed"
(( FAIL == 0 ))

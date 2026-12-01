#!/usr/bin/env bash
# Contract / smoke tests for the Tokuly bash SDK.
# Runs against a local stdlib mock server — no real Tokuly credentials needed.
#
# Usage: bash tests/contract-test.sh
set -uo pipefail

HERE="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
BASH_SDK="${HERE}/.."
# shellcheck source=../lib/tokuly.sh
source "${BASH_SDK}/lib/tokuly.sh"

PASS=0
FAIL=0
failures=()

pass() { PASS=$((PASS + 1)); printf 'PASS %s\n' "$1"; }
fail() { FAIL=$((FAIL + 1)); failures+=("$1"); printf 'FAIL %s\n  %s\n' "$1" "${2:-}"; }

assert_eq() { # <name> <expected> <actual>
  if [[ "$2" == "$3" ]]; then pass "$1"; else fail "$1" "expected: $2 / actual: $3"; fi
}

# --- start mock server ---------------------------------------------------------
MOCK_LOG="$(mktemp)"
python3 "${HERE}/mock-server.py" --port 0 >"$MOCK_LOG" 2>&1 &
MOCK_PID=$!
cleanup() { kill "$MOCK_PID" 2>/dev/null || true; rm -f "$MOCK_LOG"; }
trap cleanup EXIT

BASE=""
for _ in $(seq 1 50); do
  if grep -qE '^http://' "$MOCK_LOG" 2>/dev/null; then
    BASE="$(head -1 "$MOCK_LOG")"
    break
  fi
  sleep 0.1
done
if [[ -z "$BASE" ]]; then
  printf 'FAIL mock server did not start\n'; cat "$MOCK_LOG"
  exit 1
fi
printf 'mock: %s\n' "$BASE"

export TOKULY_BASE_URL="$BASE"
export TOKULY_TOKEN="contract-token"
export TOKULY_TIMEOUT=10

recorded_last() { # echo the most recent recorded request as compact JSON
  curl -s "${BASE}/__contract/requests" | jq -c '.requests[-1]'
}
reset_requests() {
  curl -s -X POST "${BASE}/__contract/reset" >/dev/null
}

# --- expected surface derived from the shared catalog ---------------------------
# Never hard-code service/RPC counts here: the next proto change must not
# break every SDK. Counts come from sdk/catalog/rpcs.json (the same source
# sdk/bash/tools/generate.py uses), like the TypeScript SDK does (#1414).
CATALOG_JSON="${BASH_SDK}/../catalog/rpcs.json"
if [[ ! -f "$CATALOG_JSON" ]]; then
  printf 'FAIL catalog not found: %s\n' "$CATALOG_JSON" >&2
  exit 1
fi
EXPECTED_SERVICE_COUNT="$(jq -r '.serviceCount' "$CATALOG_JSON")"
EXPECTED_METHOD_COUNT="$(jq -r '.methodCount' "$CATALOG_JSON")"
EXPECTED_UNARY_COUNT="$(jq '[.services[].methods[] | select(.kind == "unary")] | length' "$CATALOG_JSON")"
EXPECTED_STREAMING_COUNT="$(jq '[.services[].methods[] | select(.kind != "unary")] | length' "$CATALOG_JSON")"
EXPECTED_AUTHSERVICE_COUNT="$(jq -r '.services[] | select(.name == "tokuly.identity.v1.AuthService") | .methods | length' "$CATALOG_JSON")"

# --- 1. empty unary + bearer token + Connect headers ---------------------------
reset_requests
RESP="$(tokuly_call "tokuly.identity.v1.AuthService" "GetAuthCapabilities" '{}')"
assert_eq "auth-capabilities: passkeysAvailable" "true" "$(printf '%s' "$RESP" | jq -r '.capabilities.passkeysAvailable')"
REC="$(recorded_last)"
assert_eq "auth-capabilities: path" "/tokuly.identity.v1.AuthService/GetAuthCapabilities" "$(printf '%s' "$REC" | jq -r '.path')"
assert_eq "auth-capabilities: content-type" "application/json" "$(printf '%s' "$REC" | jq -r '.headers."content-type"')"
assert_eq "auth-capabilities: connect-protocol-version" "1" "$(printf '%s' "$REC" | jq -r '.headers."connect-protocol-version"')"
assert_eq "auth-capabilities: authorization" "Bearer contract-token" "$(printf '%s' "$REC" | jq -r '.headers.authorization')"
assert_eq "auth-capabilities: request body" "{}" "$(printf '%s' "$REC" | jq -c '.body')"

# --- 2. nested message / enums / lowerCamelCase --------------------------------
SIGNIN_BODY='{"identifier":"alice","password":"secret","client":{"platform":"PLATFORM_ANDROID","deviceName":"Pixel 10","appVersion":"1.0.0","deviceId":"device-1","locale":"ja-JP","timeZone":"Asia/Tokyo"},"addAccount":false}'
reset_requests
RESP="$(tokuly_call "tokuly.identity.v1.AuthService" "SignIn" "$SIGNIN_BODY")"
assert_eq "sign-in: accessToken" "access-token" "$(printf '%s' "$RESP" | jq -r '.accessToken')"
assert_eq "sign-in: lowerCamelCase preserved" "$SIGNIN_BODY" \
  "$(recorded_last | jq -c --argjson want "$SIGNIN_BODY" 'if .body == $want then $want else .body end')"

# --- 3. Timestamp + repeated + enum + bool --------------------------------------
SPACE_BODY='{"spaceId":"space-1","title":"勉強会","tags":["study","friends"],"setTags":true,"audience":"SPACE_AUDIENCE_FRIENDS","scheduledAt":"2026-12-01T10:00:00Z"}'
RESP="$(tokuly_call "tokuly.spaces.v1.SpaceService" "UpdateSpace" "$SPACE_BODY")"
assert_eq "update-space: empty success body" "{}" "$(printf '%s' "$RESP" | jq -c '.')"
assert_eq "update-space: tags round-trip" '["study","friends"]' "$(recorded_last | jq -c '.body.tags')"
assert_eq "update-space: timestamp passthrough" "2026-12-01T10:00:00Z" "$(recorded_last | jq -r '.body.scheduledAt')"

# --- 4. int64 stays a protoJSON string ------------------------------------------
FOLLOW_BODY='{"userId":"user-1","muted":true,"muteSeconds":"3600","notifyLevel":"FOLLOW_NOTIFY_LEVEL_ALL"}'
tokuly_call "tokuly.social.v1.FollowService" "UpdateFollowPrefs" "$FOLLOW_BODY" >/dev/null
assert_eq "follow-prefs: int64 is string on wire" "string" "$(recorded_last | jq -r '.body.muteSeconds | type')"
assert_eq "follow-prefs: int64 value" "3600" "$(recorded_last | jq -r '.body.muteSeconds')"

# --- 5. bytes stay base64 -------------------------------------------------------
BYTES_BODY='{"image":"AQID"}'
tokuly_call "tokuly.stamp.v1.StampLibraryService" "CutOutSubject" "$BYTES_BODY" >/dev/null
assert_eq "cut-out-subject: bytes passthrough" "AQID" "$(recorded_last | jq -r '.body.image')"

# --- 6. oneof --------------------------------------------------------------------
ONEOF_BODY='{"questionId":"question-1"}'
tokuly_call "tokuly.ask.v1.QuestionBoxService" "BlockSender" "$ONEOF_BODY" >/dev/null
assert_eq "block-sender: oneof body" "$ONEOF_BODY" "$(recorded_last | jq -c '.body')"

# --- 7. Connect error preserves status/code/message/details/reason --------------
# NOTE: call without command substitution so TOKULY_LAST_* stays visible.
set +e
ERR_FILE="$(mktemp)"
tokuly_call "tokuly.identity.v1.AuthService" "CheckHandle" '{"handle":"rate-limited"}' >/dev/null 2>"$ERR_FILE"
ERR_STATUS=$?
set -e
ERR_OUT="$(cat "$ERR_FILE")"
rm -f "$ERR_FILE"
assert_eq "connect-error: exit code" "20" "$ERR_STATUS"
assert_eq "connect-error: http status" "429" "$(printf '%s' "$ERR_OUT" | jq -r '.httpStatus')"
assert_eq "connect-error: code" "resource_exhausted" "$(printf '%s' "$ERR_OUT" | jq -r '.code')"
assert_eq "connect-error: message" "too many handle checks" "$(printf '%s' "$ERR_OUT" | jq -r '.message')"
assert_eq "connect-error: reason (x-tokuly-error)" "RATE_LIMITED" "$(printf '%s' "$ERR_OUT" | jq -r '.reason')"
assert_eq "connect-error: details" "RATE_LIMITED" "$(printf '%s' "$ERR_OUT" | jq -r '.details[0].value')"
if [[ "$TOKULY_LAST_CODE" == "resource_exhausted" && "$TOKULY_LAST_REASON" == "RATE_LIMITED" && "$TOKULY_LAST_STATUS" == "429" ]]; then
  pass "connect-error: TOKULY_LAST_* state"
else
  fail "connect-error: TOKULY_LAST_* state" "code=$TOKULY_LAST_CODE reason=$TOKULY_LAST_REASON status=$TOKULY_LAST_STATUS"
fi

# --- 8. non-JSON gateway error keeps status + raw body ---------------------------
set +e
ERR_OUT="$(tokuly_call "tokuly.identity.v1.AuthService" "VerifyEmail" '{"token":"gateway-error"}' 2>&1 >/dev/null)"
ERR_STATUS=$?
set -e
assert_eq "non-json-error: exit code" "21" "$ERR_STATUS"
assert_eq "non-json-error: http status" "502" "$(printf '%s' "$ERR_OUT" | jq -r '.httpStatus')"
assert_eq "non-json-error: raw body" "bad gateway" "$(printf '%s' "$ERR_OUT" | jq -r '.rawBody')"

# --- 9. server-streaming success: incremental data frames + end frame ------------
reset_requests
STREAM_OUT="$(tokuly_call_stream "tokuly.geo.v1.LocationService" "WatchFriendLocations" '{}')"
assert_eq "stream: message count" "2" "$(printf '%s\n' "$STREAM_OUT" | grep -c .)"
assert_eq "stream: first userId" "user-1" "$(printf '%s' "$STREAM_OUT" | sed -n '1p' | jq -r '.location.userId')"
assert_eq "stream: second userId" "user-2" "$(printf '%s' "$STREAM_OUT" | sed -n '2p' | jq -r '.location.userId')"
REC="$(recorded_last)"
assert_eq "stream: connect+json content-type" "application/connect+json" "$(printf '%s' "$REC" | jq -r '.headers."content-type"')"

# streaming via callback
CALLBACK_HITS="$(mktemp)"
tokuly_call_stream "tokuly.geo.v1.LocationService" "WatchFriendLocations" '{}' "jq -r .location.userId >> ${CALLBACK_HITS}" >/dev/null
assert_eq "stream: callback received both messages" "user-1 user-2" "$(tr '\n' ' ' < "$CALLBACK_HITS" | sed 's/ $//')"
rm -f "$CALLBACK_HITS"

# --- 10. server-streaming end-frame error ----------------------------------------
set +e
ERR_OUT="$(tokuly_call_stream "tokuly.geo.v1.LocationService" "WatchLiveShare" '{"token":"expired-token"}' 2>&1 >/dev/null)"
ERR_STATUS=$?
set -e
assert_eq "stream-error: exit code" "30" "$ERR_STATUS"
assert_eq "stream-error: code" "permission_denied" "$(printf '%s' "$ERR_OUT" | jq -r '.code')"
assert_eq "stream-error: message" "location sharing is disabled" "$(printf '%s' "$ERR_OUT" | jq -r '.message')"

# --- 11. catalog validation -------------------------------------------------------
set +e
tokuly_call "tokuly.nope.v1.Nope" "Nope" '{}' >/dev/null 2>&1
UNKNOWN_STATUS=$?
set -e
assert_eq "catalog: unknown method rejected client-side" "2" "$UNKNOWN_STATUS"

assert_eq "catalog: service count" "$EXPECTED_SERVICE_COUNT" "$TOKULY_SDK_BASH_SERVICE_COUNT"
assert_eq "catalog: method count" "$EXPECTED_METHOD_COUNT" "$TOKULY_SDK_BASH_METHOD_COUNT"
assert_eq "catalog: unary count" "$EXPECTED_UNARY_COUNT" "$TOKULY_SDK_BASH_UNARY_COUNT"
assert_eq "catalog: streaming count" "$EXPECTED_STREAMING_COUNT" "$TOKULY_SDK_BASH_STREAMING_COUNT"
assert_eq "catalog: method path" "/tokuly.identity.v1.AuthService/SignIn" \
  "$(tokuly_method_path "tokuly.identity.v1.AuthService" "SignIn")"
assert_eq "catalog: streaming kind" "server_streaming" \
  "$(tokuly_method_info "tokuly.geo.v1.LocationService" "WatchFriendLocations" | grep '^kind=' | cut -d= -f2)"
assert_eq "catalog: list-services count" "$EXPECTED_SERVICE_COUNT" "$(tokuly_list_services | wc -l | tr -d ' ')"
assert_eq "catalog: list-methods AuthService count" "$EXPECTED_AUTHSERVICE_COUNT" "$(tokuly_list_methods "tokuly.identity.v1.AuthService" | wc -l | tr -d ' ')"
assert_eq "catalog: list-methods contains GetAuthCapabilities" "GetAuthCapabilities" \
  "$(tokuly_list_methods "tokuly.identity.v1.AuthService" | grep -x 'GetAuthCapabilities')"

# --- 12. CLI smoke ----------------------------------------------------------------
CLI_OUT="$("${BASH_SDK}/bin/tokuly" --base-url "$BASE" --token contract-token \
  tokuly.identity.v1.AuthService/GetAuthCapabilities '{}')"
assert_eq "cli: unary call" "true" "$(printf '%s' "$CLI_OUT" | jq -r '.capabilities.passkeysAvailable')"
assert_eq "cli: list-services" "$EXPECTED_SERVICE_COUNT" "$("${BASH_SDK}/bin/tokuly" --list-services | wc -l | tr -d ' ')"
CLI_STREAM="$("${BASH_SDK}/bin/tokuly" --base-url "$BASE" --token contract-token \
  --stream tokuly.geo.v1.LocationService/WatchFriendLocations '{}' | wc -l | tr -d ' ')"
assert_eq "cli: streaming call" "2" "$CLI_STREAM"

# --- summary -----------------------------------------------------------------------
printf '\n%d passed, %d failed\n' "$PASS" "$FAIL"
if [[ "$FAIL" -gt 0 ]]; then
  printf 'failures:\n'; printf '  - %s\n' "${failures[@]}"
  exit 1
fi

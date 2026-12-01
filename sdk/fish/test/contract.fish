#!/usr/bin/env fish
# Contract test: exercises the fish SDK against a local stdlib mock server
# that replays sdk/contract/cases.json. No real Tokuly credentials needed.
#
# Each case mirrors an entry in sdk/contract/cases.json:
#   auth-capabilities-success, sign-in-nested-scalars,
#   update-space-well-known-types, follow-prefs-int64,
#   cut-out-subject-bytes, block-sender-oneof, connect-error,
#   non-json-error, watch-friend-locations-stream,
#   watch-friend-locations-stream-error

set -l root (dirname (dirname (status filename)))
source $root/init.fish

set -g failures 0
set -g passes 0

function __pass -a name
    set -g passes (math $passes + 1)
    echo "ok - $name"
end
function __fail -a name
    set -g failures (math $failures + 1)
    echo "FAIL - $name" >&2
end

# Start the mock server on an ephemeral port.
set -l mock_out (mktemp)
python3 $root/lib/mock.py --port 0 >$mock_out 2>&1 &
set -l mock_pid $last_pid
set -l base ''
for i in (seq 1 50)
    sleep 0.1
    if test -s $mock_out
        set base (cat $mock_out | string trim)
        break
    end
end
if test -z "$base"
    echo 'FAIL - mock server did not start' >&2
    cat $mock_out >&2
    kill $mock_pid 2>/dev/null
    exit 1
end
echo "mock: $base (pid $mock_pid)"

function __cleanup --on-event INT --on-event TERM
    kill $mock_pid 2>/dev/null
end

tokuly-setup --base-url $base --token contract-token --platform fish-contract

# 1. auth-capabilities-success: empty unary + bearer + Connect headers.
set -l out (tokuly-identity-v1-auth-service-get-auth-capabilities --body '{}' 2>/tmp/tokuly_err.txt)
if test $status -eq 0; and string match -q '*passkeysAvailable*true*' -- "$out"
    __pass 'auth-capabilities-success body'
else
    __fail "auth-capabilities-success body (out=$out)"
end

# Verify the request the mock recorded: path, Connect headers, bearer token.
set -l rec (curl -sS "$base/__contract/requests" | python3 -c '
import json,sys
reqs = json.load(sys.stdin)["requests"]
r = next(x for x in reqs if x["path"] == "/tokuly.identity.v1.AuthService/GetAuthCapabilities")
h = {k.lower(): v for k, v in r["headers"].items()}
checks = [
    h.get("content-type", "").startswith("application/json"),
    h.get("connect-protocol-version") == "1",
    h.get("authorization") == "Bearer contract-token",
]
print(" ".join("1" if c else "0" for c in checks))
')
if test "$rec" = '1 1 1'
    __pass 'auth-capabilities-success request headers+path'
else
    __fail "auth-capabilities-success request headers (got $rec)"
end

# 2. sign-in-nested-scalars: nested message, enum string, booleans, lowerCamelCase.
set -l signin_body '{"identifier":"alice","password":"secret","client":{"platform":"PLATFORM_ANDROID","deviceName":"Pixel 10","appVersion":"1.0.0","deviceId":"device-1","locale":"ja-JP","timeZone":"Asia/Tokyo"},"addAccount":false}'
set -l out2 (tokuly-identity-v1-auth-service-sign-in --body $signin_body 2>/dev/null)
if test $status -eq 0; and string match -q '*access-token*' -- "$out2"
    __pass 'sign-in-nested-scalars'
else
    __fail "sign-in-nested-scalars (out=$out2)"
end

# 3. update-space-well-known-types: Timestamp, repeated, enum, boolean.
set -l out3 (tokuly-rpc tokuly.spaces.v1.SpaceService UpdateSpace --body '{"spaceId":"space-1","title":"勉強会","tags":["study","friends"],"setTags":true,"audience":"SPACE_AUDIENCE_FRIENDS","scheduledAt":"2026-12-01T10:00:00Z"}' 2>/dev/null)
test $status -eq 0; and __pass 'update-space-well-known-types'; or __fail 'update-space-well-known-types'

# 4. follow-prefs-int64: int64 as protoJSON string.
set -l out4 (tokuly-rpc tokuly.social.v1.FollowService UpdateFollowPrefs --body '{"userId":"user-1","muted":true,"muteSeconds":"3600","notifyLevel":"FOLLOW_NOTIFY_LEVEL_ALL"}' 2>/dev/null)
test $status -eq 0; and __pass 'follow-prefs-int64'; or __fail 'follow-prefs-int64'

# 5. cut-out-subject-bytes: bytes as base64.
set -l out5 (tokuly-rpc tokuly.stamp.v1.StampLibraryService CutOutSubject --body '{"image":"AQID"}' 2>/dev/null)
test $status -eq 0; and __pass 'cut-out-subject-bytes'; or __fail 'cut-out-subject-bytes'

# 6. block-sender-oneof: exactly one oneof member set.
set -l out6 (tokuly-rpc tokuly.ask.v1.QuestionBoxService BlockSender --body '{"questionId":"question-1"}' 2>/dev/null)
test $status -eq 0; and __pass 'block-sender-oneof'; or __fail 'block-sender-oneof'

# 7. connect-error: status/code/message/details/reason preserved.
tokuly-rpc tokuly.identity.v1.AuthService CheckHandle --body '{"handle":"rate-limited"}' >/dev/null 2>/dev/null
if test $status -ne 0; and test "$tokuly_last_status" = 429; and test "$tokuly_last_code" = resource_exhausted; and test "$tokuly_last_reason" = RATE_LIMITED
    if string match -q '*too many handle checks*' -- "$tokuly_last_message"
        __pass 'connect-error status/code/message/reason'
    else
        __fail "connect-error message (got $tokuly_last_message)"
    end
else
    __fail "connect-error (status=$tokuly_last_status code=$tokuly_last_code reason=$tokuly_last_reason)"
end

# 8. non-json-error: HTTP status + raw body preserved.
tokuly-rpc tokuly.identity.v1.AuthService VerifyEmail --body '{"token":"gateway-error"}' >/dev/null 2>/dev/null
if test $status -ne 0; and test "$tokuly_last_status" = 502; and test "$tokuly_last_raw" = 'bad gateway'
    __pass 'non-json-error status/raw'
else
    __fail "non-json-error (status=$tokuly_last_status raw=$tokuly_last_raw)"
end

# 9. server-streaming success: two data frames, printed incrementally.
set -l stream_out (tokuly-geo-v1-location-service-watch-friend-locations --body '{}' 2>/dev/null)
if test $status -eq 0; and test (count $stream_out) -eq 2
    if string match -q '*user-1*' -- $stream_out[1]; and string match -q '*user-2*' -- $stream_out[2]
        __pass 'watch-friend-locations-stream (2 messages)'
    else
        __fail "watch-friend-locations-stream content ($stream_out)"
    end
else
    __fail "watch-friend-locations-stream (lines="(count $stream_out)" status=$status)"
end

# 10. server-streaming end-frame error: code/message preserved.
tokuly-geo-v1-location-service-watch-live-share --body '{"token":"expired-token"}' >/dev/null 2>/dev/null
if test $status -ne 0; and test "$tokuly_last_code" = permission_denied
    if string match -q '*location sharing is disabled*' -- "$tokuly_last_message"
        __pass 'watch-live-share-stream-error code/message'
    else
        __fail "stream-error message (got $tokuly_last_message)"
    end
else
    __fail "stream-error (status=$status code=$tokuly_last_code)"
end

kill $mock_pid 2>/dev/null
rm -f $mock_out

echo '---'
echo "passes=$passes failures=$failures"
test $failures -eq 0

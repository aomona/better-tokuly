#!/usr/bin/env zsh
# Tokuly zsh SDK streaming example: server-streaming RPC with incremental,
# per-message processing (no full buffering).
#
# Mock mode (no credentials):
#   python3 tests/mock_server.py --port 18080 &
#   TOKULY_BASE_URL=http://127.0.0.1:18080 zsh examples/streaming.zsh

emulate -L zsh
setopt no_unset pipe_fail

EXAMPLES_DIR="${0:A:h}"
source "${EXAMPLES_DIR}/../lib/tokuly.zsh"
source "${EXAMPLES_DIR}/../generated/services.zsh"

: ${TOKULY_BASE_URL:="https://api.tokuly.example"}
: ${TOKULY_TOKEN:=""}

print "== 1. print each location as it arrives =="
tokuly__tokuly_geo_v1_LocationService__WatchFriendLocations '{}'

print ""
print "== 2. per-message callback via --each (counts friends) =="
integer seen=0
tokuly::call_stream tokuly.geo.v1.LocationService WatchFriendLocations '{}' \
  --each 'jq -r .location.userId >/dev/null; seen=$(( seen + 1 ))'
print "messages seen by callback: ${seen}"

print ""
print "== 3. streaming end-frame error =="
if tokuly__tokuly_geo_v1_LocationService__WatchLiveShare '{"token":"expired-token"}'; then
  print "stream ok"
else
  print "stream ended with error: code=${TOKULY_LAST_CODE} message=${TOKULY_LAST_MESSAGE}"
fi

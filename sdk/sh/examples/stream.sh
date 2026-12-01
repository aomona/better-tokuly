#!/bin/sh
# Server-streaming example: prints each message as it arrives (JSONL).
#
# Runs against the bundled mock server, so it needs no real credentials:
#   sh examples/stream.sh
set -u

HERE=$(dirname "$0")
SDK_DIR=$(dirname "$HERE")
TOKULY_LIB_DIR=$SDK_DIR/lib
export TOKULY_LIB_DIR
# shellcheck disable=SC1091
. "$SDK_DIR/lib/tokuly.sh"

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

printf '$ tokuly stream tokuly.geo.v1.LocationService WatchFriendLocations\n'
tokuly_stream tokuly.geo.v1.LocationService WatchFriendLocations '{}' |
  while IFS= read -r line; do
    printf 'message: userId=%s\n' "$(printf '%s' "$line" | jq -r .location.userId)"
  done

printf '\n$ tokuly stream ... WatchLiveShare (ends with a Connect error)\n'
if tokuly_stream tokuly.geo.v1.LocationService WatchLiveShare '{"token":"expired-token"}'; then
  printf '(unexpected success)\n'
else
  printf '(exit %s, envelope was printed to stderr above)\n' "$?"
fi

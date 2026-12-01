#!/usr/bin/env bash
# Server-streaming example: watch friend locations, one message per line.
set -euo pipefail
HERE="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
# shellcheck source=../lib/tokuly.sh
source "${HERE}/../lib/tokuly.sh"

: "${TOKULY_BASE_URL:=http://127.0.0.1:8080}"
: "${TOKULY_TOKEN:=contract-token}"

tokuly_call_stream "tokuly.geo.v1.LocationService" "WatchFriendLocations" '{}' \
  | while IFS= read -r message; do
    printf 'friend update: userId=%s\n' "$(printf '%s' "$message" | jq -r '.location.userId')"
  done

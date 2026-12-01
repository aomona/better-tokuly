#!/bin/sh
# Example: server-streaming RPC — watch friend locations incrementally.
# Each message is printed as one compact JSON object the moment its Connect
# frame completes; pipe this into your own consumer line by line.
set -eu

BASE_URL="${TOKULY_BASE_URL:-http://127.0.0.1:8080}"
TOKEN="${TOKULY_ACCESS_TOKEN:-contract-token}"

EXAMPLE_DIR="$(CDPATH= cd -- "$(dirname -- "$0")" && pwd)"

"$EXAMPLE_DIR/../bin/tokuly-stream" \
  --base-url "$BASE_URL" \
  --token "$TOKEN" \
  --client "nix-sdk-example/0.1.0" \
  tokuly.geo.v1.LocationService/WatchFriendLocations \
| while IFS= read -r message; do
  printf 'location update: %s\n' "$message"
done

#!/usr/bin/env fish
# Streaming example: print each location message as it arrives.
source (dirname (status filename))/../init.fish

tokuly-setup --base-url (set -q TOKULY_BASE_URL; and echo $TOKULY_BASE_URL; or echo 'https://api.tokuly.example')
if set -q TOKULY_TOKEN
    tokuly-setup --token $TOKULY_TOKEN
end

tokuly-geo-v1-location-service-watch-friend-locations --body '{}' | while read -l msg
    set -l user (printf '%s' $msg | python3 -c 'import json,sys; print(json.load(sys.stdin).get("location", {}).get("userId", "?"))')
    echo "location update for $user"
end

#!/usr/bin/env fish
# Hello, Tokuly: unary RPC with an empty request and bearer auth.
source (dirname (status filename))/../init.fish

tokuly-setup --base-url (set -q TOKULY_BASE_URL; and echo $TOKULY_BASE_URL; or echo 'https://api.tokuly.example') \
    --platform fish-example

if set -q TOKULY_TOKEN
    tokuly-setup --token $TOKULY_TOKEN
end

# Empty request: GetAuthCapabilities needs no input body.
set -l out (tokuly-identity-v1-auth-service-get-auth-capabilities --body '{}')
or begin
    echo "request failed (status=$tokuly_last_status code=$tokuly_last_code)" >&2
    exit 1
end

echo $out | python3 -m json.tool

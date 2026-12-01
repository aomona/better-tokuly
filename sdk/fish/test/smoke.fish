#!/usr/bin/env fish
# Offline smoke test: no network, no credentials.
# Verifies generated coverage, loader wiring, and envelope framing.

set -l root (dirname (dirname (status filename)))
source $root/init.fish

set -g failures 0
set -g passes 0

function __check -a name cond
    if test "$cond" = 1
        set -g passes (math $passes + 1)
        echo "ok - $name"
    else
        set -g failures (math $failures + 1)
        echo "FAIL - $name" >&2
    end
end

# 1. Coverage matches the catalog (derived dynamically so proto changes do not break the test).
set -l catalog $root/../catalog/rpcs.json
set -l expected_rpc (python3 -c 'import json,sys; print(json.load(open(sys.argv[1], encoding="utf-8"))["methodCount"])' $catalog | string trim)
set -l expected_svc (python3 -c 'import json,sys; print(json.load(open(sys.argv[1], encoding="utf-8"))["serviceCount"])' $catalog | string trim)
set -l n (tokuly-service-count)
test "$n" = "$expected_rpc"; and __check "rpc count matches catalog ($n)" 1; or __check "rpc count matches catalog (got $n, want $expected_rpc)" 0
set -l nsvc (tokuly-list-services | count)
test "$nsvc" = "$expected_svc"; and __check "service count matches catalog ($nsvc)" 1; or __check "service count matches catalog (got $nsvc, want $expected_svc)" 0

# 2. Spot-check generated wrappers exist (unary + streaming).
for fn in tokuly-identity-v1-auth-service-get-auth-capabilities \
    tokuly-identity-v1-auth-service-sign-in \
    tokuly-geo-v1-location-service-watch-friend-locations \
    tokuly-geo-v1-location-service-watch-live-share \
    tokuly-media-v1-media-service-watch-asset \
    tokuly-social-v1-friend-service-discover-nearby
    type -q $fn; and __check "wrapper $fn exists" 1; or __check "wrapper $fn exists" 0
end

# 3. Every catalog RPC has a wrapper: compare counts.
set -l nwrap (grep -c '^function tokuly-' $root/generated/methods.fish)
test "$nwrap" = "$expected_rpc"; and __check "$nwrap wrappers in methods.fish" 1; or __check "wrapper count mismatch (got $nwrap, want $expected_rpc)" 0

# 4. Kind table spot-checks server-streaming vs unary entries.
for pair in 'tokuly.geo.v1.LocationService WatchFriendLocations' 'tokuly.social.v1.FriendService DiscoverNearby'
    set -l parts (string split ' ' $pair)
    set -l kind (__tokuly_method_kind $parts[1] $parts[2])
    test "$kind" = server_streaming; and __check "kind $pair is server_streaming" 1; or __check "kind $pair is server_streaming (got $kind)" 0
end
set -l ku (__tokuly_method_kind tokuly.identity.v1.AuthService SignIn)
test "$ku" = unary; and __check 'kind AuthService/SignIn is unary' 1; or __check "kind AuthService/SignIn is unary (got $ku)" 0

# 5. Envelope round-trip (stdlib python, no network).
python3 $root/test/envelope_roundtrip.py $root/lib
and __check 'envelope encode/decode round-trip' 1; or __check 'envelope encode/decode round-trip' 0

# 6. Generator is reproducible (no drift vs rpcs.json).
python3 $root/tools/generate.py --check
and __check 'generate.py --check is clean' 1; or __check 'generate.py --check is clean' 0

echo "---"
echo "passes=$passes failures=$failures"
test $failures -eq 0

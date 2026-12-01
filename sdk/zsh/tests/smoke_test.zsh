#!/usr/bin/env zsh
# Smoke tests for the Tokuly zsh SDK: syntax, catalog coverage, and helper
# behavior. No network access required.
#
# Usage: zsh tests/smoke_test.zsh

emulate -L zsh
setopt no_unset pipe_fail

TESTS_DIR="${0:A:h}"
ZSH_DIR="${TESTS_DIR:h}"
source "${ZSH_DIR}/lib/tokuly.zsh"
source "${ZSH_DIR}/generated/services.zsh"

integer PASS=0 FAIL=0
pass() { PASS=$(( PASS + 1 )); print "ok   - $1" }
fail() { FAIL=$(( FAIL + 1 )); print -u2 "FAIL - $1"; [[ -n "${2:-}" ]] && print -u2 "       ${2}" }
assert_eq() {
  if [[ "$2" == "$3" ]]; then pass "$1"; else fail "$1" "expected=<$2> actual=<$3>"; fi
}

# --- 1. syntax is clean ---------------------------------------------------------
for f in lib/tokuly.zsh generated/services.zsh tests/contract_test.zsh tests/smoke_test.zsh examples/quickstart.zsh examples/streaming.zsh; do
  if zsh -n "${ZSH_DIR}/$f" 2>/dev/null; then pass "syntax $f"; else fail "syntax $f"; fi
done

# --- 2. coverage matches the catalog --------------------------------------------
# tests run from sdk/zsh, so the catalog is one directory up.
catalog="${ZSH_DIR}/../catalog/rpcs.json"
if [[ ! -f "$catalog" ]]; then
  # Fall back to the repo layout when ZSH_DIR is not sdk/zsh.
  catalog="$(cd "${ZSH_DIR}/../.." && pwd)/sdk/catalog/rpcs.json"
fi
catalog_services="$(python3 -c "import json,sys; print(len(json.load(open(sys.argv[1]))['services']))" "$catalog")"
catalog_methods="$(python3 -c "import json,sys; print(json.load(open(sys.argv[1]))['methodCount'])" "$catalog")"
assert_eq "service count matches catalog" "$catalog_services" "${#TOKULY_SERVICES[@]}"
assert_eq "rpc count matches catalog" "$catalog_methods" "${#TOKULY_RPC_KIND[@]}"

# --- 3. every generated wrapper function exists ----------------------------------
integer missing=0
integer unary=0 streaming=0
local key
for key in "${(@k)TOKULY_RPC_KIND}"; do
  fn="tokuly__${key%%/*}"
  fn="${fn//./_}__${key#*/}"
  if (( ! ${+functions[$fn]} )); then missing=$(( missing + 1 )); fi
  if [[ "${TOKULY_RPC_KIND[$key]}" == "server_streaming" ]]; then streaming=$(( streaming + 1 )); else unary=$(( unary + 1 )); fi
done
assert_eq "all wrappers defined" 0 "$missing"
print "info - unary=${unary} server_streaming=${streaming}"

# --- 4. helpers ------------------------------------------------------------------
assert_eq "services lists 123 entries" "$catalog_services" "$(tokuly::services | wc -l | tr -d ' ')"
integer nmethods
nmethods="$(tokuly::methods tokuly.identity.v1.AuthService | wc -l | tr -d ' ')"
(( nmethods > 0 )) && pass "methods AuthService (${nmethods})" || fail "methods AuthService"
tokuly::methods tokuly.geo.v1.LocationService | grep -q "WatchFriendLocations server_streaming" \
  && pass "methods streaming kind" || fail "methods streaming kind"
tokuly::version | grep -q "tokuly-zsh" && pass "version" || fail "version"

# --- 5. envelope codec round-trip --------------------------------------------------
roundtrip="$(python3 "${ZSH_DIR}/lib/tokuly_frames.py" encode-stream \
  --messages <(print -r -- '[{"location":{"userId":"user-1"}},{"location":{"userId":"user-2"}}]') \
  --end <(print -r -- '{}') \
  | python3 "${ZSH_DIR}/lib/tokuly_frames.py" decode | jq -s -c '.')"
assert_eq "envelope round-trip" '[{"location":{"userId":"user-1"}},{"location":{"userId":"user-2"}}]' "$roundtrip"

end_err=""; end_err="$(python3 "${ZSH_DIR}/lib/tokuly_frames.py" encode-stream \
  --messages <(print -r -- '[]') \
  --end <(print -r -- '{"error":{"code":"permission_denied","message":"nope"}}') \
  | python3 "${ZSH_DIR}/lib/tokuly_frames.py" decode --error-out /tmp/tokuly-zsh-end.json 2>/dev/null; print -r -- "rc=$?")"
assert_eq "envelope end-error rc" "rc=3" "$end_err"
assert_eq "envelope end-error body" '{"code":"permission_denied","message":"nope"}' "$(cat /tmp/tokuly-zsh-end.json)"

# --- 6. generator reproducibility ---------------------------------------------------
if python3 "${ZSH_DIR}/tools/generate.py" --check >/dev/null 2>&1; then
  pass "generate --check clean"
else
  fail "generate --check clean" "generated/services.zsh drifts from catalog"
fi

print ""
print "smoke: ${PASS} passed, ${FAIL} failed"
(( FAIL == 0 ))

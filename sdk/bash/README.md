# Tokuly Bash SDK

A Bash client for the public Tokuly API (Tier 3 transport/binding).
It speaks the Connect JSON protocol using `curl` + `jq` (plus `python3`
with only the standard library for receiving server-streaming).

> Tier 3 positioning: bash has no static protobuf runtime, so this SDK
> does not claim to be a typed SDK. Request/response bodies are protoJSON
> objects (lowerCamelCase field names, int64 as string, bytes as base64,
> Timestamp as RFC 3339, enums as NAME strings, oneof sets a single
> member). This SDK's contract is: callable coverage of the whole API
> surface (123 services / 1156 RPCs) plus preservation of Connect error
> information.

## Requirements

- `bash` 4+ (associative arrays are used)
- `curl`
- `jq`
- `python3` (stdlib only; required to receive server-streaming, not needed for unary-only use)

## Install

Just copy the files; there are no package dependencies to fetch.

```bash
git clone <tokuly-repo-url>   # or use an existing checkout
export TOKULY_SDK_BASH=/path/to/sdk/bash
source "$TOKULY_SDK_BASH/lib/tokuly.sh"
```

## Usage

```bash
source sdk/bash/lib/tokuly.sh

export TOKULY_BASE_URL="https://api.tokuly.example"  # no trailing slash
export TOKULY_TOKEN="your-access-token"               # no Authorization header when unset
export TOKULY_TIMEOUT=30

# Unary call (prints the protoJSON response body to stdout)
tokuly_call "tokuly.identity.v1.AuthService" "SignIn" \
  '{"identifier":"alice","password":"secret","client":{"platform":"PLATFORM_ANDROID"}}'

# Body from file / stdin
tokuly_call "tokuly.spaces.v1.SpaceService" "UpdateSpace" @body.json
cat body.json | tokuly_call "tokuly.spaces.v1.SpaceService" "UpdateSpace" -

# Server-streaming (one JSON message per line, emitted incrementally, never buffered)
tokuly_call_stream "tokuly.geo.v1.LocationService" "WatchFriendLocations" '{}' \
  | while IFS= read -r msg; do echo "$msg" | jq -r '.location.userId'; done

# Callback form (runs CMD once per message with the message JSON on stdin)
tokuly_call_stream "tokuly.geo.v1.LocationService" "WatchFriendLocations" '{}' \
  'jq -r .location.userId'
```

Catalog lookup (all services/methods come from generated `generated/services.sh`):

```bash
tokuly_list_services                                   # 123 entries
tokuly_list_methods "tokuly.identity.v1.AuthService"   # method list
tokuly_method_info "tokuly.geo.v1.LocationService" "WatchFriendLocations"
```

The CLI (`bin/tokuly`) works the same way:

```bash
bin/tokuly --base-url https://api.tokuly.example --token "$TOKEN" \
  tokuly.identity.v1.AuthService/SignIn '{"identifier":"alice"}'
bin/tokuly --list-services
bin/tokuly --describe tokuly.geo.v1.LocationService/WatchFriendLocations
bin/tokuly --stream tokuly.geo.v1.LocationService/WatchFriendLocations '{}'
```

See [`examples/minimal.sh`](examples/minimal.sh) and
[`examples/streaming.sh`](examples/streaming.sh) for fuller examples.

## Tests

No real credentials needed. Tests run against a stdlib-only mock server
(`tests/mock-server.py`, serving the vectors from `sdk/contract/cases.json`):

```bash
bash sdk/bash/tests/contract-test.sh
```

46 assertions: empty unary, bearer token, Connect headers, path,
lowerCamelCase, nested messages, enums, repeated fields, int64 (string),
bytes (base64), Timestamp, oneof, Connect errors (status/code/message/
details/`x-tokuly-error`), non-JSON gateway errors (status + raw body),
streaming success (2 messages + end frame), streaming end-frame errors,
catalog counts, and CLI smoke tests.

## Regenerating generated code

Never parsed from `.proto` text; generated from the compiler-derived
`sdk/catalog/rpcs.json` (which is itself generated from the protobuf
`FileDescriptorSet`; see `sdk/ir/generate.py`). After proto changes:

```bash
python3 sdk/ir/generate.py           # regenerate IR / catalog (shared repo step)
python3 sdk/bash/tools/generate.py  # regenerate sdk/bash/generated/services.sh
```

`generated/services.sh` is committed. Hand edits to it are forbidden.

Generated-output policy: `generated/services.sh` is the only generated file
and is committed deliberately, not by accident. It is a ~520 KB lookup table
with no build step — sourcing it works with stock `bash`/`curl`/`jq` and no
package install — so generating it at install time would only add failure
modes. The `sdk-bash` CI job regenerates it from the current catalog and
fails on any diff, so a stale commit cannot land silently.

No third-party code is vendored in this SDK: `lib/tokuly.sh`,
`lib/tokuly-stream-decode.py`, `tests/mock-server.py`, `bin/tokuly`, and
`tools/generate.py` are all written for this repository. Like the rest of
the repository, this SDK is covered by the top-level [`LICENSE`](../../LICENSE).
The runtime has no package dependencies to fetch (`bash` 4+, `curl`, `jq`,
and stdlib-only `python3` for streaming).

## Errors

Connect errors are not exceptions; they are reported via exit status plus
structured JSON (response metadata, `x-tokuly-error`, and non-JSON raw
bodies are never dropped).

| Exit code | Meaning |
| --- | --- |
| 0 | success |
| 2 | usage / catalog validation error (e.g. unknown service/method) |
| 10 | transport failure (curl error, timeout, corrupt framing) |
| 20 | Connect error response (unary) |
| 21 | non-JSON gateway error |
| 30 | streaming end-stream error |

Error JSON (on stderr and in `$TOKULY_LAST_ERROR_JSON`):

```json
{"httpStatus":429,"code":"resource_exhausted","message":"too many handle checks",
 "details":[{"type":"google.protobuf.StringValue","value":"RATE_LIMITED"}],
 "reason":"RATE_LIMITED","rawBody":"..."}
```

Last-call state: `$TOKULY_LAST_STATUS` / `$TOKULY_LAST_CODE` /
`$TOKULY_LAST_MESSAGE` / `$TOKULY_LAST_REASON` (`x-tokuly-error`) /
`$TOKULY_LAST_RAW_BODY` / `$TOKULY_LAST_RESPONSE_HEADERS`.

Note: command substitution `$(tokuly_call ...)` runs in a subshell, so
`TOKULY_LAST_*` does not propagate to the parent shell. Use the redirect
form (`tokuly_call ... >out 2>err`) when you need those variables.

## Support tier and limitations (Tier 3)

- Covered: all 1156 RPCs (1152 unary + 4 server-streaming) over Connect JSON.
  Connect binary (proto wire format) is out of scope — bash has no suitable runtime.
- client/bidi streaming: absent from the current protos; the design follows
  `generated/services.sh` regeneration when `kind` grows (currently rejected
  by catalog validation).
- Auth: `Authorization: Bearer` with a static token. Refresh-token rotation
  is the caller's responsibility, outside the SDK.
- Cancellation/timeout: `TOKULY_TIMEOUT` (curl `--max-time`).
  Cooperative mid-stream cancellation is done with `kill` / pipe teardown.
- RPCs added to protos in the future can be called with
  `TOKULY_ALLOW_UNKNOWN=1` (or `--allow-unknown`) to bypass catalog
  validation. This is a graceful degradation, stated here explicitly.
- The proto-derived descriptor hash is recorded at the top of
  `generated/services.sh` (`TOKULY_DESCRIPTOR_SHA256`) and can be compared
  against `sdk/catalog/rpcs.json`.

日本語版: [`README.ja.md`](README.ja.md).

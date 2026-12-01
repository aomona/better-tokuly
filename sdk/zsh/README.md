# Tokuly SDK for zsh

A zsh SDK for the Tokuly API (Tier 3: transport/bindings). It depends only on
`zsh`, `curl`, `jq`, and `python3` (standard library only) and calls all
123 services / 1156 RPCs over the Connect JSON protocol. Wrappers are generated
from `sdk/catalog/rpcs.json` (built from the protobuf compiler's descriptor
set); no `.proto` text is parsed.

Japanese documentation: [README.ja.md](README.ja.md).

## Requirements

- zsh 5.8+ (developed and tested with 5.8.1)
- `curl`, `jq`, `python3` (standard library only)
- Network access to `https://api.tokuly.example` (overridable)

## Install

There is nothing to build. Source the hand-written client and the generated
wrappers at the top of your script:

```zsh
source /path/to/sdk/zsh/lib/tokuly.zsh
source /path/to/sdk/zsh/generated/services.zsh

export TOKULY_BASE_URL="https://api.tokuly.example"
export TOKULY_TOKEN="tok_..."        # or --token / tokuly::configure
```

## Usage

```zsh
# Generic dispatcher (unary)
tokuly::call tokuly.identity.v1.AuthService GetAuthCapabilities '{}'

# Generated wrapper (one per RPC; 1156 total. Unary wrappers delegate to tokuly::call)
tokuly__tokuly_identity_v1_AuthService__SignIn '{"identifier":"alice","password":"secret"}'

# Request body from a file or stdin
tokuly::call tokuly.spaces.v1.SpaceService UpdateSpace @body.json
echo '{"handle":"alice"}' | tokuly__tokuly_identity_v1_AuthService__CheckHandle

# Service discovery
tokuly::services                                   # all service names
tokuly::methods tokuly.geo.v1.LocationService      # methods with kind and message types

# Configuration (environment variables work too)
tokuly::configure --base-url https://api.tokuly.example --token tok_... --timeout 10
```

Per-call flags (`--token`, `--base-url`, `--timeout`, `--header`, `--output`,
`--raw`) override the configuration for a single call.

### Server streaming

Responses arrive as Connect envelopes (`0x00` data / `0x02` end frames) decoded
incrementally through a `curl | python3` pipe: each message is printed as one
line of compact JSON without buffering the whole stream.

```zsh
# Print messages as they arrive
tokuly__tokuly_geo_v1_LocationService__WatchFriendLocations '{}'

# Run a callback per message (evaluated in the current shell)
tokuly::call_stream tokuly.geo.v1.LocationService WatchFriendLocations '{}' \
  --each 'jq -r .location.userId'
```

## Errors

zsh has no exceptions, so failures are reported via the exit code, a
one-line message on stderr, and introspection globals:

| Exit code | Meaning |
| --- | --- |
| 0 | Success (response body on stdout) |
| 1 | Transport error (curl failure, timeout, invalid JSON body, unknown RPC) |
| 10 | Connect/gateway error (with an HTTP status) |
| 11 | Streaming end-frame error |

`TOKULY_LAST_STATUS` (HTTP status), `TOKULY_LAST_CODE` / `TOKULY_LAST_MESSAGE` /
`TOKULY_LAST_DETAILS` (Connect `code` / `message` / `details`),
`TOKULY_LAST_REASON` (the `x-tokuly-error` header), `TOKULY_LAST_RAW` (raw body
of non-JSON errors), and `TOKULY_LAST_PATH` (requested path) describe the last
call. `TOKULY_LAST_*` globals do not propagate out of a `$(...)` command
substitution (shell semantics), so read them after calls made without capture.
`tokuly::reset_last` clears them.

## Tests

No real credentials are needed. `tests/mock_server.py` (Python standard
library only) replays the 10 cases in `sdk/contract/cases.json`.

```zsh
zsh tests/smoke_test.zsh      # syntax, catalog coverage counts, envelope round-trip, generate --check
zsh tests/contract_test.zsh   # wire assertions against the mock
```

## Regeneration

```bash
python3 sdk/zsh/tools/generate.py          # regenerate generated/services.zsh
python3 sdk/zsh/tools/generate.py --check  # drift detection (used by CI)
```

Generated-output policy: `generated/services.zsh` (about 900 KB, one thin
wrapper per RPC plus catalog metadata) is checked in, following the same
policy as the TypeScript SDK — generated output may be committed when CI
regenerates it and fails on any diff (see the `SDK: zsh` job in
`.github/workflows/ci.yml`). The generator reads only
`sdk/catalog/rpcs.json`, the compiler-validated catalog produced by
`sdk/ir/generate.py`; it never parses `.proto` source. Reproducible with
`python3` from the standard library.

## Third-party software

This SDK vendors no third-party code and has no bundled dependencies: the
only requirements are the system tools `zsh`, `curl`, `jq`, and `python3`.
Every file under `sdk/zsh/` is either original Tokuly code or output of the
generator above. There is therefore nothing additional to attribute.

## Support tier notes

- Tier 3 (transport/bindings), not a typed SDK: requests/responses are
  protoJSON objects passed through with their lowerCamelCase field names;
  there is no descriptor-driven field validation.
- Full surface: 1152 unary + 4 server-streaming RPCs, each with a generated
  wrapper (`TOKULY_RPC_KIND` records the kind).
- Connect binary (proto) is not supported; Connect JSON only.
- Bearer token authentication only; no refresh-token rotation.
- Frame decoding is incremental, but transport relies on `curl`.
- zsh reserved words: `path` and `status` are special variables, so the SDK
  uses `rpc_path` / `http_status` internally. Do not shadow them with your
  own `local` declarations of the same names.

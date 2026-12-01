# Tokuly fish SDK (`sdk/fish`)

The Tokuly API client for fish. It is a Tier 3 transport SDK: it sends Connect JSON via `curl` and processes responses with `python3` (standard library only). Because fish has no protobuf runtime, it does not ship typed message classes; protoJSON is passed through opaquely instead.

Japanese documentation: [README.ja.md](README.ja.md).

- Coverage: **123 services / 1156 RPCs** (unary 1152 + server-streaming 4). Every RPC has a generated wrapper.
- Source of truth: `sdk/catalog/rpcs.json` (derived from the `FileDescriptorSet`). No `.proto` text is parsed with regular expressions.
- Support tier: **Tier 3 (transport/bindings)**. This is not a typed SDK; see "Limitations".

## Requirements

- fish >= 3.0 (verified on 3.3.1)
- `curl`
- `python3` (standard library only)

## Install

Clone the repository and source `init.fish`. No package registration is needed.

```fish
source /path/to/sdk/fish/init.fish
```

## Setup

```fish
tokuly-setup --base-url https://api.example.com --token $TOKULY_TOKEN
tokuly-setup --show   # show current settings
```

| Setting | Variable | Default |
| --- | --- | --- |
| Base URL | `tokuly_base_url` | (required) |
| Access token | `tokuly_token` | unset |
| Timeout (s) | `tokuly_timeout` | 30 |
| Client name / platform | `tokuly_client_platform` | `fish` |

Per-call `--base-url` / `--token` / `--timeout` / `--platform` flags take precedence. When a token is set, `Authorization: Bearer <token>` is sent.

## Usage

```fish
# Generated wrappers (no hand-written service/method names needed)
tokuly-identity-v1-auth-service-get-auth-capabilities --body '{}'

# Generic call
tokuly-rpc tokuly.identity.v1.AuthService SignIn --body '{"identifier":"alice"}'

# Body from stdin
echo '{"handle":"alice"}' | tokuly-rpc tokuly.identity.v1.AuthService CheckHandle

# Server streaming: one JSON message per line, printed incrementally
tokuly-geo-v1-location-service-watch-friend-locations --body '{}' | while read -l msg
    echo "got: $msg"
end

# Service/method catalog helpers
tokuly-list-services
tokuly-list-methods tokuly.identity.v1.AuthService
```

Requests are `POST {baseUrl}/{service}/{method}` with `Content-Type: application/json` (streaming uses `application/connect+json`), `Connect-Protocol-Version: 1`, `Accept`, and `User-Agent: tokuly-fish/0.1.0`. protoJSON field names are passed through untouched, so write them in **lowerCamelCase** (for example `deviceName`, `muteSeconds: "3600"`, `image: "AQID"`).

## Errors

On failure the call exits with status 1 and prints one line to stderr.

```fish
tokuly-rpc ...; or switch $tokuly_last_code
    case permission_denied
        echo "no permission: $tokuly_last_message"
    case '*'
        echo "status=$tokuly_last_status reason=$tokuly_last_reason"
end
```

Preserved information: HTTP status (`tokuly_last_status`), Connect `code` / `message` / `details` (`tokuly_last_code` / `tokuly_last_message`), `x-tokuly-error` (`tokuly_last_reason`), non-JSON gateway error bodies (`tokuly_last_raw`). Errors in a streaming end frame are also preserved as `code` / `message`.

## Build & regeneration

`generated/` is committed to the repository. The generator is deterministic (sorted output, no timestamps) and the header of each generated file records the descriptor hash and counts, so CI can prove the output is current (see `generated/manifest.json`). Rationale for committing the output: the files are small (~380 KB total), and `init.fish` sources them directly at shell startup, so generating at install time would add a `python3` step to every shell setup. The `sdk-fish` CI job regenerates and fails on any diff.

Regenerate deterministically (from the repository root or from `sdk/fish`):

```sh
python3 sdk/fish/tools/generate.py            # generated/services.fish + methods.fish + manifest.json
python3 sdk/fish/tools/generate.py --check   # drift check: exits non-zero if stale
```

`generated/manifest.json` records the descriptor SHA-256 and the service/method counts.

## Tests

No real credentials needed:

```sh
sh sdk/fish/test/run-tests.sh     # smoke (offline) + contract (local mock)
fish sdk/fish/test/smoke.fish     # coverage, envelope, and reproducibility checks
fish sdk/fish/test/contract.fish  # validates against sdk/contract/cases.json via a local mock
```

`lib/mock.py` is a standard-library-only mock server that replays `sdk/contract/cases.json` (unary, errors, non-JSON errors, streaming success and end-frame errors, with request recording).

## Examples

- `examples/hello.fish` — unary call with an empty request
- `examples/streaming.fish` — streaming receive loop

## Limitations (Tier 3)

- **Untyped**: requests/responses are protoJSON text. The caller is responsible for protoJSON rules — int64 as string (`"3600"`), bytes as base64, Timestamp as RFC 3339, enums as `FOO_BAR` strings, oneof with a single member set. There is no runtime validation.
- **Connect JSON only**: Connect binary (proto) is not sent or received. Payload size and speed are worse than Tier 1 SDKs.
- **Sequential decode**: streaming splits frames with `lib/envelope.py` after `curl` receives them (not true incremental socket decoding), but messages are printed one line at a time without buffering until completion.
- **No retries/reconnects**: the timeout is `curl --max-time` only. Refresh token rotation is not performed.

## Third-party code

This SDK vendors no third-party code. `functions/`, `lib/`, `tools/`, `test/`, and `examples/` are written for this repository and use only fish builtins, `curl`, and the Python standard library. `generated/` is produced from `sdk/catalog/rpcs.json` by `tools/generate.py` (see above).

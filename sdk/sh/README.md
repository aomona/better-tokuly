# Tokuly sh SDK

A Tokuly API client for POSIX shell (`sh` / `dash` / `bash`) that depends only on
`curl` and `jq` (`python3` is used solely for server-streaming envelope decoding).

> **Support tier: Tier 3 (transport/bindings).**
> No mature protobuf generator or runtime exists for shell, so this SDK is
> **not a typed SDK**. Requests/responses are plain protoJSON objects
> (lowerCamelCase per [`sdk/ir/api.json`](../ir/api.json)), passed through
> untouched. There are no generated message types or typed service clients.
> Wire compatibility and full service/RPC coverage are held to the same bar
> as Tier 1.

- Covers **all 123 services / 1156 RPCs** from `sdk/catalog/rpcs.json` via the
  generated dispatch table `generated/rpcs.sh`.
- Transport: Connect **JSON** (unary `application/json`, streaming
  `application/connect+json`). Connect binary protobuf is out of scope for shell.
- Unary plus the 4 server-streaming RPCs. No client/bidi streaming exists in
  the current protos (future `kind` extensions in the IR will be followed).
- Errors are JSON envelopes on stderr with a non-zero exit — never thrown
  exceptions. HTTP status, Connect `code`/`message`/`details`, response
  metadata, `x-tokuly-error`, and raw text of non-JSON bodies are preserved.

日本語の説明は [README.ja.md](README.ja.md) にあります。

## Requirements

- POSIX `sh` (verified with `dash` and `bash`), `curl`, `jq`
- `python3` (only for server-streaming envelope decoding; unary-only use needs no Python)
- Nothing to build. No `protoc` / `buf` / Node.js needed to use the SDK.

## Install

```sh
# Use this directory in place (copying it elsewhere works too)
export PATH="$PWD/sdk/sh/bin:$PATH"
chmod +x sdk/sh/bin/tokuly
```

## Configuration

```sh
export TOKULY_BASE_URL="https://api.tokuly.example"  # required
export TOKULY_TOKEN="..."                            # Bearer token (or TOKULY_ACCESS_TOKEN)
export TOKULY_TIMEOUT="30"                           # seconds (curl --max-time)
export TOKULY_CLIENT_PLATFORM="my-cli/1.0"           # X-Tokuly-Client (defaults to sh-sdk/0.1.0)
export TOKULY_EXTRA_HEADERS="X-Foo: bar"             # extra headers, newline-separated
```

## Usage

```sh
# List services and methods (from the generated catalog)
tokuly list-services
tokuly list-methods tokuly.identity.v1.AuthService
tokuly describe tokuly.identity.v1.AuthService/CheckHandle

# Unary calls (body is a JSON literal, @file, or - for stdin)
tokuly call tokuly.identity.v1.AuthService GetAuthCapabilities
tokuly call tokuly.identity.v1.AuthService CheckHandle '{"handle":"alice"}'
tokuly call tokuly.identity.v1.AuthService CheckHandle --field handle=alice --pretty
echo '{"handle":"alice"}' | tokuly call tokuly.identity.v1.AuthService CheckHandle -

# Server-streaming (each message as one JSON line, emitted incrementally)
tokuly stream tokuly.geo.v1.LocationService WatchFriendLocations '{}'
```

To use it as a library from your own scripts:

```sh
TOKULY_LIB_DIR=/path/to/sdk/sh/lib
. "$TOKULY_LIB_DIR/tokuly.sh"
export TOKULY_BASE_URL=... TOKULY_TOKEN=...

tokuly_call tokuly.identity.v1.AuthService GetAuthCapabilities '{}'
tokuly_stream tokuly.geo.v1.LocationService WatchFriendLocations '{}' |
  while IFS= read -r line; do printf '%s\n' "$line"; done
```

## protoJSON conventions

Field names are **lowerCamelCase**, not proto snake_case (e.g. `deviceName`,
`passkeysAvailable`). The SDK does not convert or validate names; objects are
passed through untouched. The main type mappings follow the shared convention:

| Type | Representation |
| --- | --- |
| `int64`/`uint64` | JSON string (e.g. `"3600"`) |
| `bytes` | base64 string (e.g. `"AQID"`) |
| `Timestamp` | RFC 3339 string (e.g. `"2026-12-01T10:00:00Z"`) |
| `enum` | symbol-name string (e.g. `"PLATFORM_ANDROID"`) |
| `repeated` | JSON array, `map` is a JSON object |
| `oneof` | only the set member is present (e.g. `questionId`) |

## Errors

Failures exit 1 (usage/config errors exit 2) and print one line to stderr.
`reason` is the value of the `x-tokuly-error` header.

```json
{"httpStatus":429,"code":"resource_exhausted","message":"too many handle checks",
 "details":[{"type":"google.protobuf.StringValue","value":"RATE_LIMITED"}],
 "reason":"RATE_LIMITED","headers":{"content-type":"application/json", "...": "..."},
 "rawBody":"{\"code\": ...}"}
```

- Connect errors (non-2xx JSON body): `code`/`message`/`details` preserved.
- Gateway failures (non-JSON body): `code`/`message` are null, `rawBody` keeps the text.
- Streaming end-frame errors: the end frame's `error` in the same shape on stderr, exit 1.
- Transport failures (connection errors, broken frames): `code` is null,
  `message` explains, exit 1 (curl failure) or 2 (framing error).

## Tests

No real credentials needed. `tests/mock_server.py` (Python standard library only)
serves the vectors from `sdk/contract/cases.json` with real Connect envelope
framing, and `tests/test.sh` verifies 46 checks against it.

```sh
sh sdk/sh/tests/test.sh        # also passes under bash and dash
```

Coverage: catalog completeness (123 services / 1156 RPCs, every RPC kind),
empty unary, bearer token, Connect headers, lowerCamelCase, nested messages,
enums, repeated fields, int64-as-string, bytes-as-base64, Timestamps, oneof,
Connect errors (code/message/details/`x-tokuly-error`), non-JSON gateway
errors, streaming success (2 messages, incrementality proven) and end-frame
errors, unknown service/method and bad-JSON exits, CLI `--field`/
`--body-file`/`--pretty`.

## Examples

```sh
sh sdk/sh/examples/example.sh   # unary (self-contained mock, no credentials)
sh sdk/sh/examples/stream.sh    # server-streaming
```

## Regeneration

`generated/rpcs.sh` is committed so the SDK works from a plain checkout with no
build step (shell has no install phase that could run a generator). It is
produced solely from `sdk/catalog/rpcs.json` — never by parsing `.proto` text —
by a generator that needs only the Python 3 standard library:

```sh
cd sdk/sh && sh tools/generate.sh
```

Re-run the SDK generator after `sdk/ir/generate.py` changes the catalog for a
proto update. The output is byte-identical across re-runs and records the
source descriptor SHA. CI (`sdk-sh` in `.github/workflows/ci.yml`) regenerates
it and fails on any difference, so the committed file can never drift from the
catalog.

## Third-party code

This SDK vendors no third-party code: `tokuly.sh`, `decode_stream.py`,
`generate.sh`, `mock_server.py`, `test.sh` and the examples are handwritten for
this repository, and the only runtime needs are the system tools `curl`, `jq`
(and `python3` for streaming). There is therefore no vendored licence to list.
The committed `generated/rpcs.sh` is machine output of `tools/generate.sh`
from `sdk/catalog/rpcs.json`, not third-party source.

## Limitations (Tier 3)

- No typed messages or typed clients. No field validation, defaults, or
  `oneof` exclusivity (the server reports Connect errors instead).
- Connect binary (`application/proto`) is not supported. JSON transport only.
- Streaming decodes `application/connect+json` data/end frames. Compressed
  frames (flag 0x01) are rejected as transport errors.
- No token-refresh rotation: callers refresh `TOKULY_TOKEN` themselves.
- Cancellation is `TOKULY_TIMEOUT` (seconds). No per-call cancel API below `--max-time`.

## Layout

```text
sdk/sh/
  bin/tokuly            CLI (POSIX sh)
  lib/tokuly.sh         sourceable library
  lib/decode_stream.py  Connect streaming envelope decoder (incremental output)
  generated/rpcs.sh     generated catalog (123 services / 1156 RPCs)
  tools/generate.sh     regeneration script (python3 standard library only)
  examples/             minimal examples (bundled mock, self-contained)
  tests/test.sh         smoke/contract tests (46 checks)
  tests/mock_server.py  contract mock (Python standard library only)
```

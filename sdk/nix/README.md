# Tokuly Nix SDK (Tier 3: transport / bindings)

A Tokuly SDK for Nix: a Connect RPC client for the public Tokuly API
(`proto/tokuly`), with no dependency on `apps/*`.

> **Tier 3 statement**: this is *not* a typed SDK. The Nix language has no
> mature protobuf runtime and no sockets, async I/O, or general HTTP client
> (`builtins.fetchurl` only does fixed-output GETs at eval time). This SDK is
> therefore a **pure-Nix request builder + protoJSON transport CLI
> (curl + python3)**. For generated protobuf types, see the Tier 1 TypeScript
> SDK (`sdk/typescript`).

日本語のドキュメントは [README.ja.md](README.ja.md) にあります。

## Coverage

- All **123 services / 1155 RPCs**, generated from `sdk/catalog/rpcs.json`
  (the machine-readable catalog derived from the compiler-validated
  protobuf `FileDescriptorSet`). No hand-written service or method names.
- Unary **1151** + server-streaming **4**
  (`LocationService/WatchFriendLocations`,
  `LocationService/WatchLiveShare`, `MediaService/WatchAsset`,
  `FriendService/DiscoverNearby`).
- Client-streaming / bidirectional RPCs do not exist in the proto surface
  today (extensible via `kind`).
- Pinned descriptor: `generated/descriptor-sha.nix`
  (`cb6501c7…`). Regenerate after proto updates.

## Layout

```text
sdk/nix/
  flake.nix        # flake: packages (tokuly-call/tokuly-stream/tokuly), apps, lib, checks, devShell
  default.nix      # non-flake entry point (nix-build / nix-instantiate)
  nixpkgs-pin.nix  # nixpkgs pin for default.nix (flake path does not need it)
  lib/             # pure Nix library (no network I/O)
    default.nix    # entry point
    client.nix     # mkClient: baseUrl normalization, header derivation, callSpec
    catalog.nix    # accessor over the generated catalog (getService/method/methodPath/…)
    errors.nix     # Connect error normalization/classification (pure)
    protojson.nix  # protoJSON value helpers (int64/bytes/timestamp/enum/oneof)
    streaming.nix  # streaming constants and method lists (pure)
  generated/       # committed generated output (do not edit by hand)
    rpcs.nix            # every service/RPC (output of tools/generate-nix.py)
    descriptor-sha.nix  # descriptor SHA pin
  bin/
    tokuly-call    # unary CLI (POSIX sh + curl + python3)
    tokuly-stream  # server-streaming CLI (decodes the envelope incrementally)
  examples/        # 2 shell examples + 1 pure-Nix example
  tools/
    generate-nix.py     # rpcs.json -> generated/*.nix (stdlib only)
  tests/
    run-tests.sh        # runs the whole suite
    drive-contract.py   # drives every contract vector through the CLIs
    contract-mock.py    # fallback mock (stdlib only) when node is unavailable
    check-generated.py  # verifies generated output matches the catalog exactly
    nix-syntax-check.py # static .nix checks (runnable without nix)
```

## Requirements

- CLI (`bin/` run directly): `curl` + `python3` (stdlib only, no `jq`).
- Tests: the above + `sh`. The reference mock also uses `node` + `tsx`
  when available, otherwise the stdlib-python fallback mock is used
  automatically.
- Flake use: a flake-capable Nix.

## Install / build

```bash
# flake (recommended)
nix build .#tokuly          # tokuly-call + tokuly-stream
nix run .#tokuly-call -- --help
nix run .#tokuly-stream -- --help

# non-flake
nix-build -A tokuly

# without Nix (straight from this checkout)
export PATH="$PWD/sdk/nix/bin:$PATH"
tokuly-call --help
```

There is nothing to compile (shell scripts plus generated Nix data).
Regenerating `generated/` is the only build-like step; see
[Generated output policy](#generated-output-policy).

## Tests

```bash
cd sdk/nix
sh tests/run-tests.sh            # prefers the reference mock (node + tsx)
sh tests/run-tests.sh --no-node  # stdlib-python fallback mock only
python3 tools/generate-nix.py --check  # drift check, same as CI
```

No real Tokuly credentials are needed; everything runs against a local
mock on `127.0.0.1`.

What is covered:

- All 10 vectors of `sdk/contract/cases.json`: request paths, Connect
  headers (`connect-protocol-version: 1`), bearer tokens, lowerCamelCase
  (nested messages, enums, repeated fields, int64-as-string, bytes-base64,
  Timestamps, oneof), success decoding, Connect errors
  (status/code/message/details/`x-tokuly-error`), non-JSON gateway errors
  (status + raw body), streaming data/end/error frames.
- Sent requests are verified against the mock's recorded requests
  (`/__contract/requests`).
- Connection refusal exits 2 (transport error).
- Both shipped shell examples run successfully against the mock.
- The committed generated catalog is verified byte-for-byte against
  `sdk/catalog/rpcs.json`, plus static Nix checks.

## Usage

```bash
export TOKULY_BASE_URL="https://api.tokuly.example"
export TOKULY_ACCESS_TOKEN="..."   # or --token / --token-cmd

# unary (request body from a file, "-" for stdin, or {} when omitted)
tokuly-call --base-url "$TOKULY_BASE_URL" \
  tokuly.identity.v1.AuthService/GetAuthCapabilities

echo '{"handle":"alice"}' | tokuly-call --base-url "$TOKULY_BASE_URL" \
  tokuly.identity.v1.AuthService/CheckHandle -

# server-streaming (one message per line, printed as each frame completes)
tokuly-stream --base-url "$TOKULY_BASE_URL" \
  tokuly.geo.v1.LocationService/WatchFriendLocations \
| while IFS= read -r msg; do echo "got: $msg"; done
```

Pure-Nix side (`examples/get-auth-capabilities.nix`):

```nix
let
  tokuly = import ./lib { };
  client = tokuly.mkClient {
    baseUrl = "https://api.tokuly.example";
    accessToken = "YOUR_TOKEN";
    clientPlatform = "my-service/1.0";
  };
in client.callSpec "tokuly.identity.v1.AuthService" "GetAuthCapabilities"
# => { url; path; kind; contentType; requestType; responseType; … }
```

Main options (both CLIs): `--base-url` (required, or `TOKULY_BASE_URL`),
`--token` (or `TOKULY_ACCESS_TOKEN`), `--token-cmd` (token-provider
equivalent: its output becomes the token), `--timeout` seconds,
`--client` (`x-tokuly-client`), `--header "Name: value"` (repeatable),
`--header-file` (saves response headers as JSON), `--error-file` (saves
the error JSON).

Exit codes: `0` success (streams: clean end) / `1` Connect or application
error (including end-frame stream errors) / `2` usage or transport error
(refused connection, truncated stream, …).

Error JSON (stderr and `--error-file`; every field is preserved):

```json
{
  "httpStatus": 429,
  "code": "resource_exhausted",
  "message": "too many handle checks",
  "details": [{"type": "google.protobuf.StringValue", "value": "RATE_LIMITED"}],
  "reason": "RATE_LIMITED",
  "headers": {"content-type": "application/json", "x-tokuly-error": "RATE_LIMITED"},
  "rawBody": null,
  "streamMessages": []
}
```

Stream end-frame errors additionally carry `deliveredMessages` (messages
already printed to stdout).

## protoJSON notes (Tier 3 constraints)

Nix has no protobuf runtime, so message schemas are not validated; bodies
pass through byte-for-byte and the server validates them. The encoding
rules are expressed as helpers in `lib/protojson.nix`:

- int64/uint64 are **strings** (`"3600"`). A bare Nix int would be wrong.
- bytes are **base64 strings** (`base "$(base64 -w0 file)"`).
- Timestamps are RFC 3339 (`2026-12-01T10:00:00Z`), Durations look like
  `"3.2s"`.
- Enums use UPPER_SNAKE names (`PLATFORM_ANDROID`).
- oneof: include exactly the one member that is set
  (see `lib.protojson.oneof`).
- Field names are protoJSON **lowerCamelCase** (`muteSeconds`,
  `passkeysAvailable`), not the proto snake_case.

## Limitations / support tier

- **Tier 3 (transport/bindings)**: no typed messages, no typed service
  clients, no schema-driven validation. Eligible for a Tier 2 upgrade once
  a practical protobuf generator for Nix exists.
- Connect **binary** (`application/proto`) is not supported. JSON only
  (an accepted fallback for small runtimes).
- Unary + server-streaming are supported. Client/bidi streaming would
  need a `kind` extension plus CLI work when the proto surface adds them.
- `nixpkgs-pin.nix` still needs its `sha256` filled in via
  `nix-prefetch-url` (flake users are unaffected; there is no `flake.lock`
  in this checkout because generating one requires a Nix toolchain).
- Token refresh rotation is out of scope (static token or `--token-cmd`
  provider).

## Regenerate

```bash
# after proto updates (sdk/catalog/rpcs.json itself is rebuilt with
# python3 sdk/ir/generate.py, which requires buf)
python3 tools/generate-nix.py
python3 tools/generate-nix.py --check   # drift check, same as CI
```

## Generated output policy

`generated/rpcs.nix` + `generated/descriptor-sha.nix` (~536 KB) are
**committed** rather than produced at build time:

- The Nix evaluator is pure: it cannot run the generator (no network, no
  exec, and the flake source boundary excludes `../catalog`). Consumers
  who `import ./lib` need the data present in the source tree.
- At ~536 KB the output is small enough to review as a generated
  artifact (far below the 4.2 MB the TypeScript SDK commits).
- CI (`sdk-nix` job in `.github/workflows/ci.yml`) regenerates from the
  current `sdk/catalog/rpcs.json` and fails on any diff, so committed
  output can never drift silently. `tests/check-generated.py` additionally
  verifies every service/method entry (path, kind, streaming flags,
  request/response types) against the catalog.

Only `tools/generate-nix.py` (stdlib-only, reproducible: sorted services
and methods, no timestamps) may write to `generated/`; hand edits are
forbidden (headers say so, `nix-syntax-check.py` enforces the headers).

## Third-party code and licences

This SDK vendors **no third-party code**: `bin/`, `lib/`, `tools/`,
`tests/`, and `examples/` are all original to this repository. Runtime
dependencies are system tools, not vendored files: `curl` and `python3`
(standard library only) for the CLIs, plus `node`/`tsx` solely to run the
shared reference mock in tests. `flake.nix` / `nixpkgs-pin.nix` reference
`nixpkgs` (nixos-24.11) as an external input; nothing from nixpkgs is
copied into this directory.

The SDK is covered by the repository licence ([LICENSE](../../LICENSE),
MIT).

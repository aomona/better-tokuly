# Tokuly SDK for Nim

> Japanese docs: [README.ja.md](README.ja.md).

This is the Nim SDK for the Tokuly API (Tier 2 generated dynamic client).
It is a client of the public `proto/tokuly` API and does not depend on `apps/*`.
It never parses `.proto` text; it is generated only from the compiler-validated
`sdk/ir/api.json` and `sdk/catalog/rpcs.json`.

## Coverage

- Full coverage of 123 services / 1155 RPCs (asserted against the generated `TokulyRpcs` table)
- 1151 unary RPCs: sync procs plus `async` variants (`Future[JsonNode]`)
- 4 server-streaming RPCs (`WatchFriendLocations`, `WatchLiveShare`, `WatchAsset`, `DiscoverNearby`): collect-to-`seq`, per-message callback, and async collect variants
- Nim has no mature protobuf runtime, so this Tier 2 SDK exchanges protoJSON `JsonNode` values (lowerCamelCase, int64-as-string, bytes-as-base64). It is not a statically typed protobuf client (see limitations)

## Requirements

- Nim >= 2.0.0 (developed against 2.4.2; `choosenim` recommended)
- Standard library only (`httpclient`, `asyncdispatch`, `json`, …); no nimble package dependencies
- Compile with `-d:ssl` (plus OpenSSL) to talk to HTTPS endpoints
- Tests need nothing else; the generator needs only Python 3's standard library

## Install

```bash
curl https://nim-lang.org/choosenim/init.sh -sSf | sh
export PATH=$HOME/.nimble/bin:$PATH

cd sdk/nim
nimble install   # or just add src/ to your Nim path and `import tokuly`
```

## Usage

```nim
import std/json
import tokuly

let client = newTokulyClient(
  "https://api.tokuly.example",   # trailing slash is trimmed
  accessToken = "token-123",      # or tokenProvider = proc(): string = ...
  clientPlatform = "my-app/1.0", # sent as X-Tokuly-Client
  timeoutMs = 30_000,
)

# Generated service clients; requests/responses are protoJSON (JsonNode)
let caps = client.authService().getAuthCapabilities()
echo caps["capabilities"]["passkeysAvailable"]

let resp = client.authService().signIn(%* {
  "identifier": "alice",
  "password": "secret",
  "client": {"platform": "PLATFORM_ANDROID", "deviceName": "Pixel 10"},
  "addAccount": false,
})

# server streaming (incremental)
client.locationService().watchFriendLocationsStream(%* {}) do (msg: JsonNode):
  echo msg["location"]["userId"]

# async variants
import std/asyncdispatch
let caps2 = waitFor client.authService().getAuthCapabilitiesAsync()

# Low-level escape hatch by (service, method) name
let caps3 = client.call("tokuly.identity.v1.AuthService",
  "GetAuthCapabilities", %* {})
```

Failures always raise `TokulyError` (never an error return value), preserving the HTTP status, Connect `code`/`message`/`details`, response headers, the `x-tokuly-error` reason, and the raw text of non-JSON bodies.

## Build / test / example

```bash
cd sdk/nim
nimble test            # offline contract tests, no credentials needed
nim c examples/basic.nim   # compile-check the example
python3 tools/generate_services.py  # regenerate (nimble generate)
```

The tests boot an in-process mock (`std/asynchttpserver`) replaying the 10 vectors from `sdk/contract/cases.json` with genuine Connect framing. Coverage tests cross-check every RPC (path/kind/request/response types) against `sdk/catalog/rpcs.json` (several thousand passing assertions). Schema tests cross-check the vendored message count against `sdk/ir/api.json`.

## Support tier and limitations

- **Tier 2 (generated dynamic SDK).** Nim has no maintained protobuf generator/runtime, so there are no statically typed messages. This is not an untyped pass-through: opt-in validation is backed by descriptor-derived field tables.
- `TokulyClient(validateRequests = true)` or per-call `validate = true` enables request validation against the vendored schema (`src/tokuly/schema_data.json`, generated from `sdk/ir/api.json` and embedded via `staticRead`). Unknown fields, type mismatches, bad base64, and unknown enum names raise `TokulyValidationError`. Unknown message types are skipped so newer descriptors never break old clients.
- Transport is Connect **JSON only** (no Connect binary/proto). Streaming decodes envelopes incrementally from the stdlib-buffered HTTP body (use the callback variant for very large streams).
- Each RPC opens a fresh connection with `Connection: close` (no client-side pooling). Timeouts do not apply to async calls (stdlib `AsyncHttpClient` has no timeout). Client/bidi streaming does not exist in the current API surface and is not implemented.

## Generated code

`src/tokuly/services.nim` (123 service clients, 1155 wrappers plus the `TokulyRpcs` catalog table) and `src/tokuly/schema_data.json` (slim schema: 3008 messages, 244 enums) are committed. They are produced by the reproducible stdlib-only generator:

```bash
cd sdk/nim
python3 tools/generate_services.py   # == nimble generate
```

The generator reads only `sdk/catalog/rpcs.json` and `sdk/ir/api.json`, asserts the descriptor SHA-256 plus the service/RPC counts, and rewrites the two files. Regeneration is idempotent (byte-identical when the descriptor hash is unchanged).

Committed generated output is intentional here, following the TypeScript SDK precedent (`sdk/typescript/src/gen`, ~4 MB; Nim output is ~1.9 MB total):

- the files are small enough to review as a diff,
- `nimble test` works offline with no extra fetch step (`staticRead` embeds the schema),
- CI regenerates both files and fails on any diff (see the `sdk-nim` job in `.github/workflows/ci.yml`).

## Third-party code

No third-party code is vendored. The SDK depends only on the Nim standard library at runtime; the generator uses only the Python 3 standard library. The committed `services.nim` / `schema_data.json` files are generated from repository sources (`sdk/ir`, `sdk/catalog`, themselves derived from `proto/`), so there is nothing external to attribute. The SDK itself is MIT licensed (see the repository `LICENSE`).

## Layout

```text
sdk/nim/
  tokuly.nimble            # package + `nimble test` / `nimble generate`
  README.md                # this file (English)
  README.ja.md             # Japanese translation
  src/tokuly.nim           # re-export
  src/tokuly/client.nim    # config + unary/streaming transport (sync/async)
  src/tokuly/connect.nim   # Connect framing + error parsing
  src/tokuly/errors.nim    # TokulyError / TokulyValidationError
  src/tokuly/schema.nim    # descriptor-driven validation
  src/tokuly/services.nim  # GENERATED: 123 service clients + 1155 wrappers + RpcInfo
  src/tokuly/schema_data.json  # GENERATED: slim schema (embedded via staticRead)
  tools/generate_services.py   # reproducible generator (stdlib only)
  tests/test_contract.nim  # offline contract tests
  examples/basic.nim       # minimal sample
```

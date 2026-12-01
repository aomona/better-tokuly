# Tokuly SDK for Julia

Idiomatic Julia SDK for the Tokuly public API (Tier 2: generated dynamic SDK), covering the full surface: **123 services / 1156 RPCs**. Runtime dependencies are only HTTP.jl and JSON3.jl.

> **Tier 2 note:** Julia has no maintained protobuf runtime covering proto3 well-known types / protoJSON / Connect (`ProtoBuf.jl` is proto2-oriented and stale), so this SDK uses **descriptor-driven dynamic messages** instead of statically generated message types. It is still fully generated — every RPC wrapper, service constant, validation rule and streaming binding comes from `sdk/catalog/rpcs.json` / `sdk/ir/api.json`, not hand-picked snippets. See “Support scope and limitations”.

日本語の説明は [README.ja.md](README.ja.md) にあります。

## Install / setup

```bash
julia --project=sdk/julia -e 'using Pkg; Pkg.instantiate()'
```

Requires Julia 1.10+ (developed and tested on 1.10).

## Generated files and reproducibility

`src/Generated.jl` (123 service modules, 1156 functions, ~1.0 MB) and `src/ir_compact.json` (descriptor-derived message/enum validation index, ~0.6 MB) are **generated and committed**, mirroring the TypeScript SDK's committed `src/gen` output: the package must load standalone (Julia has no install-time codegen step that can reach `sdk/ir`), and the size is modest next to the 4.2 MB TypeScript equivalent. They are never hand-edited. After any proto change, regenerate from the repository root state:

```bash
cd sdk/julia
python3 gen/generate.py
```

`gen/generate.py` reads only the compiler-validated `sdk/catalog/rpcs.json` and `sdk/ir/api.json`, asserts their descriptor hashes agree first, and never regex-parses `.proto` text. CI re-runs the generator and fails on any diff (`git diff --exit-code -- sdk/julia/src`), so the committed files are always provably current.

## Usage

```julia
using Tokuly
using Tokuly.Services: IdentityV1_AuthService as Auth

client = TokulyClient(base_url="https://api.tokuly.example",
                      access_token="tok",            # string or () -> token
                      client_platform="my-app/1.0", # x-tokuly-client header
                      timeout=30.0)

# Per-service client (generated, all RPCs):
resp = Auth.check_handle(client, Dict("handle" => "alice"))

# Generic escape hatch (reaches all 1156 RPCs):
resp = call(client, "tokuly.identity.v1.AuthService", "CheckHandle",
            Dict("handle" => "alice"))

# Server streaming is incremental (or collect() it):
using Tokuly.Services: GeoV1_LocationService as Locations
for msg in Locations.watch_friend_locations(client, Dict())
    println(msg["location"]["userId"])
end
```

Bodies are protoJSON `Dict`s with lowerCamelCase keys. `int64` accepts `Integer` or string, `bytes` accepts `Vector{UInt8}` or base64, `Timestamp` accepts `DateTime` or RFC 3339, enums accept `Symbol`/`String`/`Integer` — coerced and validated on send. Decode helpers: `as_int64` / `as_bytes` / `as_time`.

Failures are exceptions: `ConnectError` keeps code/message/details/HTTP status/metadata/`x-tokuly-error` reason; `GatewayError` keeps status plus the raw body of non-JSON responses.

## Example

```bash
julia --project=sdk/julia sdk/julia/examples/quickstart.jl
```

Runs against the bundled mock unless `TOKULY_BASE_URL` (and optionally `TOKULY_ACCESS_TOKEN`) is set.

## Tests

No credentials, localhost only:

```bash
julia --project=sdk/julia sdk/julia/test/runtests.jl
```

Covers: catalog coverage (123/1156/4 server-streaming + descriptor-hash match), all 10 contract-case equivalents from `sdk/contract/cases.json` (unary success, headers, lowerCamelCase, nested, enum, repeated, int64, bytes, Timestamp, oneof, Connect error, non-JSON error, streaming success/end-error), validation (oneof violations, strict unknown fields, bad enum/bytes/timestamp), incremental envelope decoding, and client configuration. The mock in `test/mock_server.jl` mirrors the language-neutral vectors in `sdk/contract/cases.json`.

## Support scope and limitations

- All 1152 unary + 4 server-streaming RPCs (`LocationService/WatchFriendLocations`, `WatchLiveShare`, `MediaService/WatchAsset`, `FriendService/DiscoverNearby`). No client/bidi streaming exists in the current protos (covered by future IR `kind` extensions).
- **Connect JSON** transport (unary `application/json`, streaming `application/connect+json`). Connect binary protobuf is unsupported — no Julia runtime exists for it — with no functional gap since servers accept JSON.
- Messages are descriptor-validated `Dict`s, not static types. Tier 1 is reconsidered once a proto3/protoJSON-capable Julia runtime matures.
- `strict_validation=true` rejects unknown fields (default passes them for forward compatibility; type mismatches and oneof violations always throw).

## Licenses

This SDK's own code is under the repository [LICENSE](../../LICENSE) (MIT). It vendors no third-party code: every file under `sdk/julia/` is either hand-written for this SDK or generated from the repository's own `sdk/catalog` / `sdk/ir` (see “Generated files and reproducibility” above).

Runtime dependencies (resolved from the Julia registry, pinned in `Manifest.toml`):

- [HTTP.jl](https://github.com/JuliaWeb/HTTP.jl) 2.16.0 — MIT License, copyright Jacob Quinn and contributors.
- [JSON3.jl](https://github.com/quinnj/JSON3.jl) 1.14.4 — MIT License, copyright Jacob Quinn and contributors.

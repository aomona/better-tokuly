# Tokuly Swift SDK

A Swift client for the public Tokuly API. It exposes a generated typed
client covering **all 123 services / all 1156 RPCs** from the
compiler-validated catalog (`sdk/catalog/rpcs.json`, derived from the
protobuf `FileDescriptorSet`). No `.proto` text is parsed with regex
anywhere.

日本語の説明は [README.ja.md](README.ja.md) を参照してください。

## Requirements

- Swift 5.9+ / Xcode 15+ (`async`/`await`, `AsyncThrowingStream`)
- macOS 13+ / iOS 16+ (works with Linux `swift-corelibs-foundation` via a
  `FoundationNetworking` guard)
- No third-party dependencies (`Foundation` + `URLSession` only).
  `Package.swift` is self-contained.

## Install

```swift
// Package.swift
dependencies: [
    .package(url: "<this-repo-url>", branch: "swift-sdk"), // or a local path
],
targets: [
    .target(name: "MyApp", dependencies: [
        .product(name: "Tokuly", package: "swift-sdk"),
    ]),
]
```

## Build

```bash
cd sdk/swift
swift build
```

## Usage

```swift
import Tokuly

let client = TokulyClient(
    baseURL: "https://api.tokuly.example",
    accessToken: ProcessInfo.processInfo.environment["TOKULY_ACCESS_TOKEN"],
    clientPlatform: "my-swift-app/1.0"
)

// Generated per-service client (all 123 services)
let caps = try await client.authService.getAuthCapabilities().value
print(caps["capabilities"]?["passkeysAvailable"] as Any)

// Escape hatch for any service
let result = try await client
    .service(named: "tokuly.search.v1.SearchService")
    .call("Search", request: ["query": "tokuly"])
print(result.value)

// Server streaming (yields incrementally as frames arrive, never buffered)
for try await message in client.locationService.watchFriendLocations() {
    print(message["location"]?["userId"] as Any)
}
```

Tokens can be a fixed string or a per-request closure (the SDK itself does
not do refresh-token rotation):

```swift
let client = TokulyClient(
    baseURL: "https://api.tokuly.example",
    accessTokenProvider: { try await MyKeychain.currentToken() }
)
```

Request/response bodies are protoJSON (lowerCamelCase, `int64` as string,
`bytes` as base64, `Timestamp` as RFC 3339, enums by name) passed through
losslessly. `TokulyValue` (`.bool` / `.number` / `.string` / `.array` /
`.object` / `.null`) keeps the types distinct, so `"3600"` is never coerced
to `3600`.

Errors are thrown as `TokulyError` and preserve everything:

- HTTP status (`httpStatus`)
- Connect `code` / `message` / `details`
- Response headers (`headers`, lowercase keys)
- The machine-readable `x-tokuly-error` reason (`tokulyReason`)
- The raw body of non-JSON gateway errors (`rawBody`)

## Test

Runs locally with no credentials (`URLProtocol` stub + local mock server):

```bash
cd sdk/swift
swift build
swift test                                  # XCTest (macOS/Xcode or Swift toolchain)
python3 Tests/contract_check.py             # toolchain-free contract checker
```

`Tests/contract_check.py` verifies (42 checks):

1. Generated code covers every service/RPC in the catalog (123 services /
   1156 RPCs: 1152 unary + 4 server-streaming) with matching Connect paths,
   kinds, and descriptor SHA-256.
2. Re-running `Scripts/generate_services.py` is byte-identical
   (reproducible).
3. Wire behavior against a mock server implementing `sdk/contract`
   semantics (paths, Connect headers, bearer, lowerCamelCase,
   nested/enum/repeated/int64/bytes/Timestamp/oneof, Connect errors,
   non-JSON errors, streaming data/end/error frames).
4. Static source checks (error preservation, incremental streaming).
5. Every `sdk/contract/cases.json` path is exercised by the mock server.

`Tests/TokulyTests/TokulyTests.swift` (10 XCTest cases) asserts the same
contract through `URLProtocol` when a Swift toolchain is available.

## Example

```bash
TOKULY_BASE_URL=https://api.tokuly.example TOKULY_ACCESS_TOKEN=... swift run HelloTokuly
```

See `Examples/HelloTokuly/main.swift` (unary + generic client + streaming
minimal example).

## Generated output policy

The typed surface under `Sources/Tokuly/Generated/` (`ServiceCatalog.swift`,
`ClientServices.swift`, `Services/*.swift`, ~1.2 MB, 125 files) is
**committed** because its size is reasonable and it keeps the package usable
without running a generator first (same approach as the TypeScript SDK's
committed `src/gen`). It is never hand-edited: every file carries a
`DO NOT EDIT` header naming its source and regeneration command.

- Single source of truth: `sdk/catalog/rpcs.json` (and `sdk/ir/api.json`,
  both derived from the protobuf `FileDescriptorSet` via `buf`; no `.proto`
  text parsing).
- Regenerate with: `python3 Scripts/generate_services.py` (stdlib only,
  deterministic, byte-identical).
- CI proves it is current: the `sdk-swift` job regenerates and fails on
  `git diff --exit-code -- sdk/swift` (see `.github/workflows/sdk-swift.yml`).

`Scripts/generate-protos.sh` documents the optional Tier-1 upgrade path
(static `swift-protobuf` message types via `buf` + `protoc-gen-swift`);
it is not run in CI and no output of it is committed.

## Third-party licenses

This SDK has **no third-party dependencies and vendors no third-party
code**. Everything is `Foundation` / `URLSession` plus the generator
(python stdlib only). If vendored code is ever added, its license will be
documented here.

## Support tier and limitations

- **Transport tier: full RPC coverage, dynamic messages** — all 123
  services / 1156 RPCs are callable through generated per-service clients
  (unary as `async`, server-streaming as `AsyncThrowingStream`) or the
  generic client. Unary and server-streaming over Connect JSON (protoJSON)
  are supported. Connect binary (`application/proto`) is not supported.
- **Message payloads are dynamic (Tier 2)** — request/response payloads are
  `ProtoJSONObject` (`[String: TokulyValue]`). Static `swift-protobuf` types
  for the ~3000 messages are the documented Tier-1 upgrade
  (`Scripts/generate-protos.sh`), not bundled.
- No client/bidi streaming (the protos define none; `TokulyMethodKind`
  reserves the extension point). No SDK-side refresh-token rotation (by
  design; use `accessTokenProvider`).
- Without a Swift 5.9+ toolchain, `swift build` / `swift test` cannot run;
  `python3 Tests/contract_check.py` is the runnable contract proof in that
  case.

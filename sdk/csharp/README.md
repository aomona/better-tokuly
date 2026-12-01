# Tokuly .NET SDK (C#)

A typed .NET client for the Tokuly API: protoc-generated message types plus a
Connect-protocol transport. The protobuf schema is the source of truth; there
is no untyped `object` wrapper API.

- Every RPC of every service is callable through a generated typed client
  (Tier 1): currently 123 services / 1156 RPCs.
- Unary RPCs return `Task<TResponse>`; server-streaming RPCs return
  `IAsyncEnumerable<TResponse>`, decoded incrementally.
- Wire format: Connect binary protobuf by default
  (`application/proto` / `application/connect+proto`), Connect JSON as a
  debugging fallback.
- Failures arrive as `TokulyException`, preserving the Connect `code` /
  `message` / `details`, the HTTP status, response headers/trailers, the
  `x-tokuly-error` reason, and the raw body for non-JSON errors.

日本語のドキュメントは [README.ja.md](README.ja.md) にあります。

## Requirements

- .NET 8 SDK or later (`global.json` pins the 8.0 feature band; the library
  targets `net8.0`). Any machine with the SDK works; no machine-local paths
  are referenced by the build.
- NuGet.org access on the first `dotnet restore` only
  (`Google.Protobuf`, xUnit, and the test SDK restore from NuGet).
- For regeneration only: `python3` and `protoc` (see "Generated code").

## Install

Reference the NuGet package (starting at version `0.1.0`):

```xml
<PackageReference Include="Tokuly.Sdk" Version="0.1.0" />
```

From source:

```bash
cd sdk/csharp
bash tools/generate.sh   # generate sources first; they are not committed
dotnet restore
dotnet build
```

## Usage

```csharp
using Tokuly.Identity.V1;
using Tokuly.Geo.V1;
using Tokuly.Sdk;

using var client = new TokulyClient(new TokulyClientOptions
{
    BaseUrl = "https://api.tokuly.example",
    AccessToken = Environment.GetEnvironmentVariable("TOKULY_ACCESS_TOKEN"),
    ClientPlatform = "my-dotnet-app",
});

// Typed convenience client
var caps = await client.Identity.AuthService.GetAuthCapabilitiesAsync(
    new GetAuthCapabilitiesRequest());

// Any other generated service client
var handle = await client.Identity.AuthService.CheckHandleAsync(
    new CheckHandleRequest { Handle = "alice" });

// Server streaming (decoded incrementally)
await foreach (var frame in client.Geo.LocationService.WatchFriendLocationsAsync(
                   new WatchFriendLocationsRequest()))
{
    Console.WriteLine(frame.Location?.UserId);
}

// Low-level escape hatch (service name + method name)
var search = await client.CallUnaryAsync(
    "tokuly.search.v1.SearchService", "Search",
    new Tokuly.Search.V1.SearchRequest { Query = "tokuly" },
    Tokuly.Search.V1.SearchResponse.Parser);
```

RPC names and request/response types are checked by the generated types. Field
names are the generated PascalCase properties (`DeviceName`, …). JSON
conversion, defaults, `oneof`, and well-known types follow the
`Google.Protobuf` schema information.

Async token providers, `Timeout` (sent on the wire as `connect-timeout-ms`),
extra headers, and a custom `HttpMessageHandler` (for tests/proxies) are
configured through `TokulyClientOptions`. The SDK does not rotate refresh
tokens itself.

Errors:

```csharp
try
{
    await client.Identity.AuthService.CheckHandleAsync(new CheckHandleRequest { Handle = "x" });
}
catch (TokulyException ex)
{
    Console.WriteLine($"{ex.Code.ToWireName()} http={ex.HttpStatus} reason={ex.Reason}");
    // ex.Details (type/value/valueBytes), ex.Headers, ex.RawBody are also kept.
}
catch (OperationCanceledException)
{
    // Timeout / CancellationToken cancellation.
}
```

`CallUnaryWithHeadersAsync` returns a `TokulyResult<T>` (value + headers) when
success response headers are needed. The `ServiceDescriptors` class holds every
service name, path, and method name as constants.

## Generated code

`src/Tokuly.Sdk/Generated/` is **not committed** (see `.gitignore`). It is
produced at build time from the compiler-validated sources, so a checkout
never goes stale:

- `Generated/Messages/*.g.cs` — `protoc --csharp_out` over `proto/tokuly/**`
  (plus the vendored `buf/validate` input below). Covers every message and
  enum in the schema.
- `Generated/Services/*.g.cs`, `ServiceDescriptors.g.cs`,
  `TokulyClient.Services.g.cs` — `tools/generate-services.py` over
  `sdk/catalog/rpcs.json` (descriptor set produced by `sdk/ir/generate.py`).
  Covers all 123 service clients / 1156 methods.

Regenerate (from the repo root or from `sdk/csharp`):

```bash
bash sdk/csharp/tools/generate.sh
# or, step by step:
python3 sdk/csharp/tools/generate-services.py   # service clients (python3 only)
bash sdk/csharp/tools/generate-messages.sh      # protobuf messages (needs protoc)
```

Reproducibility: no `.proto` text is parsed by hand. Service clients come from
the `FileDescriptorSet`-derived catalog, and messages come from the protobuf
compiler. `generate-services.py` fails loudly if `sdk/catalog/rpcs.json` and
`sdk/ir/api.json` descriptor hashes differ, if catalog counts are
inconsistent, or if a request/response type is missing from the IR. `dotnet
build` fails with instructions when `Generated/` is absent, so a missing
generation step cannot surface as hundreds of missing-type errors.

CI (`.github/workflows/sdk-csharp.yml`) installs a pinned protoc,
runs `tools/generate.sh`, verifies no generated file is tracked by git,
then builds, tests, and runs the offline example.

Never edit `Generated/` by hand.

## Build & test

```bash
cd sdk/csharp
bash tools/generate.sh
dotnet build TokulySdk.sln
dotnet test test/Tokuly.Sdk.Tests/Tokuly.Sdk.Tests.csproj
dotnet run --project examples/Quickstart
```

All tests run offline with an in-process mock (`HttpMessageHandler`); no
network and no Tokuly credentials are needed. The suite embeds
`sdk/contract/cases.json` (10 vectors) and `sdk/catalog/rpcs.json` as
resources, so it always validates against the current contract and catalog:

- Request path `{service}/{method}`, POST, content type, bearer token, and
  `connect-protocol-version` headers.
- protoJSON lowerCamelCase key sets (a snake_case key fails the test).
- Nested messages, enums, repeated fields, int64-as-string, bytes-as-base64,
  Timestamps, and `oneof` round-trips.
- Connect error `code` / `message` / `details` / `x-tokuly-error` handling.
- Non-JSON gateway errors (HTTP status + raw body).
- Server-streaming data / end / error frames, read through a 3-byte-chunked
  stream to prove incremental decoding.
- API coverage: every service in `rpcs.json` has a client class and every RPC
  a method (123 services / 1156 RPCs; unary → `Task<T>`, streaming →
  `IAsyncEnumerable<T>`; 27 domain accessors; `ServiceDescriptors` covers
  every RPC).

## Support tier & limitations

- **Tier 1 (typed protobuf SDK):** generated message types, typed service
  clients, unary + server streaming, Connect binary/JSON.
- The `.proto` files define only unary + server-streaming RPCs, so the SDK
  implements exactly that. Unknown streaming kinds fail code generation
  instead of silently dropping RPCs (the IR `kind` field leaves room for
  future extension).
- Client-side timeouts use `Timeout` and are also sent as the
  `connect-timeout-ms` header. Cancellation follows the `CancellationToken`
  and surfaces as `OperationCanceledException` (standard .NET behavior).
- Successful unary response headers are available via
  `CallUnaryWithHeadersAsync`. On streaming errors, end-frame `metadata` is
  merged into `TokulyException.Headers`; success trailers are not surfaced.
- Targets `net8.0` (runs on .NET 8+ runtimes).

## Third-party notices

- `tools/third_party/buf/validate/validate.proto` is vendored from
  [protovalidate](https://github.com/bufbuild/protovalidate)
  (`proto/protovalidate/buf/validate/validate.proto`), copyright 2023–2026
  Buf Technologies, Inc., licensed under the Apache License, Version 2.0
  ([LICENSE](https://www.apache.org/licenses/LICENSE-2.0)). It is used only
  as a `protoc` input for offline regeneration; no third-party generated code
  is shipped as a separate dependency.
- Build/test dependencies restore from NuGet.org and are not vendored:
  `Google.Protobuf` (protobuf runtime), `xunit` /
  `xunit.runner.visualstudio` / `Microsoft.NET.Test.Sdk` (tests).

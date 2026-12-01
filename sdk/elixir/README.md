# Tokuly SDK for Elixir

The Elixir SDK for the Tokuly API. It covers the full API surface
(123 services / 1156 RPCs) over the Connect JSON protocol with zero Hex
dependencies — only Erlang/OTP standard libraries (`:inets`/`:httpc`,
`:ssl`, `:crypto`).

> 日本語のドキュメントは [README.ja.md](README.ja.md) にあります。

## Support tier

**Tier 2 (generated dynamic SDK).** There is no maintained static protobuf
codegen runtime for Elixir, so this SDK is descriptor-driven rather than
statically typed: messages are plain maps with protoJSON lowerCamelCase keys,
normalized from idiomatic `snake_case` input via generated descriptors.

- All 1156 RPC wrappers are generated from `sdk/catalog/rpcs.json`
  (no hand-written subset).
- Messages are plain maps with protoJSON `lowerCamelCase` keys.
  `snake_case` atom/string keys are normalized automatically using the
  descriptors from `sdk/ir/api.json` (`Tokuly.Descriptors`).
- `int64`/`uint64` (decimal strings), `bytes` (base64),
  `google.protobuf.Timestamp` (RFC 3339, from `DateTime`), enums, repeated,
  maps, and oneof (setting more than one member is an error) are handled
  according to the descriptors.
- If you need typed structs, combine a protobuf generator
  (e.g. elixir-protobuf) with this SDK's transport.

## Requirements

- Elixir `~> 1.12` (verified with Elixir 1.17.3 / OTP 27)
- No Hex dependencies (`mix deps.get` fetches nothing)

## Installation

```elixir
# mix.exs (replace with a version requirement once published on Hex)
def deps do
  [{:tokuly, path: "../sdk/elixir"}]
end
```

```bash
mix deps.get
mix compile
```

## Usage

```elixir
client = Tokuly.new(
  base_url: "https://api.tokuly.example",
  access_token: "tokuly-token",          # string or 0-arity fun (resolved per call)
  client_platform: "my-app/1.0",         # sent as x-tokuly-client
  timeout_ms: 30_000
)

# Unary RPC (per-service module)
alias Tokuly.Services.Identity.V1.AuthService
{:ok, caps} = AuthService.get_auth_capabilities(client, %{})
# => %{"capabilities" => %{"passkeysAvailable" => true}}

# snake_case atoms are fine (normalized to protoJSON lowerCamelCase)
{:ok, resp} = AuthService.sign_in(client, %{
  identifier: "alice",
  password: "secret",
  client: %{platform: "PLATFORM_ANDROID", device_name: "Pixel 10"},
  add_account: false
})

# Generic call (service/module name given as strings or modules)
{:ok, resp} = Tokuly.call(client, "tokuly.identity.v1.AuthService", "CheckHandle", %{handle: "alice"})
{:ok, resp} = Tokuly.call(client, AuthService, :check_handle, %{handle: "alice"})

# Bang variant (raises Tokuly.Error on failure)
caps = AuthService.get_auth_capabilities!(client, %{})
```

### Server streaming

```elixir
alias Tokuly.Services.Geo.V1.LocationService

{:ok, locations} = LocationService.watch_friend_locations(client, %{})

# Lazy Enumerable (frames are decoded incrementally)
Enum.each(locations, &IO.inspect/1)

# An end-frame error is raised as Tokuly.Error during enumeration
```

### Errors

```elixir
case AuthService.check_handle(client, %{handle: "rate-limited"}) do
  {:ok, response} -> response
  {:error, %Tokuly.Error{} = error} ->
    error.http_status  # HTTP status
    error.code         # Connect code (e.g. "resource_exhausted")
    error.message      # Connect message
    error.details      # Connect details (list of maps)
    error.headers      # response headers
    error.reason       # machine-readable x-tokuly-error reason
    error.raw_body     # raw text body for non-JSON responses
end
```

### Custom transport

Pass an `:http_adapter` function `(request -> {:ok, response} | {:error, reason})`
for test mocks, proxies, or Finch/Mint-based true incremental streaming:

```elixir
client = Tokuly.new(base_url: url, http_adapter: fn request ->
  {:ok, %{status: 200, headers: [{"content-type", "application/json"}], body: "{}"}}
end)
```

## Build, test, regeneration

```bash
mix compile
mix test                                   # no dependencies or credentials needed
mix run examples/get_auth_capabilities.exs # sample (built-in stub)
mix run examples/watch_friend_locations.exs

mix tokuly.generate          # regenerate from sdk/catalog + sdk/ir
mix tokuly.generate --check  # drift check (runs in CI)
mix format --check-formatted # format check
```

## Generated code policy

`lib/tokuly/generated/` (`Tokuly.Catalog`, `Tokuly.Descriptors`, and one
`Tokuly.Services.*` module per service) is committed instead of being
produced at package build time:

- A published Hex package must be self-contained: when it is installed,
  the monorepo's `sdk/catalog` / `sdk/ir` are not available, so the SDK
  cannot generate on `mix deps.get`.
- The output is fully reproducible: `mix tokuly.generate` reads only
  `sdk/catalog/rpcs.json` and `sdk/ir/api.json` (both derived from the
  compiler-validated `FileDescriptorSet`, never `.proto` text) through the
  dependency-free, pure-Elixir `Tokuly.Generator` — no network or Hex
  packages needed.
- CI keeps it current: `mix tokuly.generate --check` regenerates into a
  temporary directory and fails on any diff, the same drift-check policy
  the TypeScript SDK applies to its `src/gen`.

## Coverage

- Unary RPCs: all 1152, via per-service modules plus `Tokuly.call/5`.
- Server-streaming RPCs: all 4 (`LocationService.WatchFriendLocations` /
  `WatchLiveShare`, `MediaService.WatchAsset`,
  `FriendService.DiscoverNearby`). `Tokuly.Client.stream/5` returns a lazy
  `Enumerable` that decodes frame by frame.
- Generated `Tokuly.Catalog` (every service/RPC metadata) and
  `Tokuly.Descriptors` (3011 messages / 245 enums) are committed.

## Limitations

- Connect **JSON** only. The Connect binary format (protobuf wire format)
  is not supported.
- The default transport (`:httpc`) buffers the whole HTTP body before
  decoding frames (decoding itself is incremental via `Stream`).
  Swap in `:http_adapter` for true end-to-end streaming.
- Messages are plain maps, not typed structs (an intentional Tier 2 choice).
- `access_token` refresh rotation belongs to the caller; pass a 0-arity
  fun for dynamic resolution.
- `google.protobuf.Struct` / `Value` and similar well-known types pass
  through unvalidated.
- Minimum runtime claimed is `~> 1.12` (only long-stable language features
  are used); executed on Elixir 1.17.3 / OTP 27.

## Dependencies and licences

- Runtime: zero Hex dependencies; Erlang/OTP standard libraries only.
- No vendored third-party code: every file under `lib/` — including the
  `Tokuly.Json` codec — is original code in this repository, covered by the
  repository [LICENSE](../../LICENSE) (MIT).

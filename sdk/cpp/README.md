# Tokuly C++ SDK

[日本語](README.ja.md)

A zero-dependency C++17 client for the Tokuly API. The typed API is generated
from `sdk/ir/api.json` (the language-neutral IR produced from the protobuf
`FileDescriptorSet`) and covers **all 123 services / 1156 RPCs**.

- Support tier: **Tier 1 (typed)** — generated message types, typed service
  clients, unary + server-streaming. Transport is Connect **JSON** only
  (no binary protobuf; see Limitations).
- Protocol: Connect unary (`application/json`) + Connect streaming
  (`application/connect+json`, decoded incrementally as envelopes arrive).

## Requirements

- `g++` (C++17) or `clang++`, `make` (or CMake 3.16+)
- `python3` (runs `tools/generate.py` during the build, and the mock server
  used by the contract tests)
- No runtime dependencies. `libcurl` is optional (for `https`, see below).

## Build

```bash
cd sdk/cpp
make all        # libtokuly.a + tests + examples (in build/)
make check      # unit tests + contract tests (local mock, no credentials)
make clean
```

The typed headers under `include/tokuly/generated/` are **not committed**:
`make` regenerates them from `sdk/ir/api.json` + `sdk/catalog/rpcs.json`
before compiling, so a fresh checkout always matches the current protobuf
surface. `make generate` regenerates them explicitly.

With CMake:

```bash
cmake -S . -B build-cmake && cmake --build build-cmake
# for https support: -DTOKULY_USE_CURL=ON (links libcurl)
```

```cmake
add_subdirectory(sdk/cpp)
target_link_libraries(myapp PRIVATE tokuly)
```

The CMake build also runs the generator as part of the build (the `tokuly`
target depends on the `tokuly_generate` step).

## Usage

```cpp
#include "tokuly/tokuly.hpp"
// or just the domains you need, e.g. #include "tokuly/generated/services_identity.hpp"

tokuly::ClientOptions options;
options.base_url = "https://api.tokuly.com";   // a trailing / is stripped
options.access_token = "tokuly-access-token";  // or token_provider
options.client_platform = "myapp/1.0";         // x-tokuly-client header
options.timeout_ms = 30000;

tokuly::Client client(options);
tokuly::identity::v1::AuthServiceClient auth(client);

tokuly::identity::v1::SignInRequest req;
req.identifier = "alice";
req.password = "secret";
auto info = std::make_unique<tokuly::identity::v1::ClientInfo>();
info->platform = tokuly::common::v1::Platform::PLATFORM_ANDROID;

try {
  tokuly::identity::v1::AuthResponse resp = auth.signIn(req);
} catch (const tokuly::ConnectError& error) {
  // Preserves the HTTP status, Connect code/message/details, x-tokuly-error.
}
```

Server streaming:

```cpp
tokuly::geo::v1::LocationServiceClient locations(client);
tokuly::geo::v1::WatchFriendLocationsRequest req;
locations.watchFriendLocations(req, [](auto&& message) {
  // Called per frame as it arrives (never fully buffered first).
  return true;  // return false to stop reading early
});
// or collect all frames: auto all = locations.watchFriendLocations_all(req);
```

Dynamic dispatch (escape hatch):

```cpp
tokuly::Json resp = client.call_unary_raw(
    "/tokuly.identity.v1.AuthService/GetAuthCapabilities", tokuly::Json::object());
```

`toJsonValue` / `fromJsonValue` are customization points resolved via ADL:
call them unqualified, or qualify with the message's own namespace (writing
`tokuly::toJsonValue(msg)` will not find them).

## Errors

Every failed RPC throws `tokuly::ConnectError` (derives from
`std::runtime_error`); partial responses are never returned. It preserves the
HTTP status, the Connect code/message/details, the response metadata
(lowercased), the machine-readable `x-tokuly-error` reason, and the raw body
of non-JSON gateway errors.

- `http_status()` — the HTTP status
- `code()` / `code_string()` / `what()` — the Connect `code` / `message`
- `details()` — the Connect `details` (`Json` array)
- `headers()` / `header(name)` — response metadata (lowercased)
- `tokuly_reason()` — the `x-tokuly-error` header value
- `raw_body()` — the raw body of non-JSON gateway errors

## protoJSON mapping

| proto | C++ | wire |
|---|---|---|
| `int32/uint32/bool/double/string` | same (`int32_t`, …) | as-is |
| `int64/uint64` | `int64_t` / `uint64_t` | string |
| `bytes` | `tokuly::Bytes` (`data` holds the raw bytes) | base64 string |
| `enum` | `enum class : int32_t` | name string (numbers accepted) |
| singular `message` | `std::unique_ptr<T>` (null = absent) | object |
| `repeated` | `std::vector<T>` (`unique_ptr` elements for messages) | array |
| `map<K,V>` | `std::map<K,V>` | object |
| `google.protobuf.Timestamp` | `tokuly::Timestamp` | RFC 3339 string |
| proto3 `optional` | `std::optional<T>` | sent only when set |
| `oneof` | `std::variant<std::monostate, Oneof_…>` + `<Name>Case` enum + `<name>_case()` | set member only |

Implicit-presence scalars/bytes/enums/Timestamps are omitted when zero/empty
(canonical protoJSON; an omitted key and an explicit default decode to the
same message).

## Generated code

The generator is `tools/generate.py` (standard library only). It reads
`sdk/ir/api.json` + `sdk/catalog/rpcs.json` and emits, per `.proto` file,
`include/tokuly/generated/types_<proto>.hpp` and
`include/tokuly/generated/services_<proto>.hpp`, plus the `types.hpp`,
`services.hpp`, and `catalog.hpp` umbrellas — currently 3011 messages
(including map entries) + 245 enums from 29 `.proto` files, and typed clients
for all 123 services (1156 methods, 4 server-streaming).

Generated files are **not committed** (see `.gitignore`): they are produced
during the package build from `sdk/ir` + `sdk/catalog`, which keeps the
checked-in tree small and guarantees the build always reflects the current
protobuf surface. Generation is reproducible — the same IR always yields the
same headers — and CI rebuilds them from scratch on every run. The checked-in
smoke test is `tests/unit_tests.cpp` (`generated_catalog_counts`), which pins
the service/RPC counts, the streaming count, and the descriptor SHA-256
(`kDescriptorSha256` in `catalog.hpp`).

## Tests

```bash
make check
```

- `tests/unit_tests.cpp` — JSON/base64/Timestamp/error-model/catalog-count
  checks plus protoJSON serde round-trips (no network needed).
- `tests/contract_tests.cpp` — all 11 vectors in `sdk/contract/cases.json`,
  run against `tests/mock_server.py` (Python standard library only).
- `tests/run_tests.sh` — starts the mock, runs the tests, shuts it down.
- Offline unit tests plus the contract suite against the local stdlib-only
  mock server; no credentials needed.

## Limitations

1. **Connect JSON transport only** — binary protobuf (`application/proto`)
   is neither sent nor parsed. Tokuly servers accept Connect JSON, so this is
   a packaging choice (no protobuf runtime bundled), not a wire-coverage gap;
   binary support can be added behind `HttpTransport`.
2. **The default transport speaks `http://` only.** For production `https://`,
   build with `-DTOKULY_USE_CURL=ON` or provide your own `HttpTransport`.
3. Generated messages are move-only (`std::unique_ptr` members). Deep-copy via
   `tokuly::clone_message(x)`.
4. Field/method names colliding with C++ keywords get a trailing `_`
   (detected by the generator).

## Versioning

`0.x` (see `tokuly/version.hpp`); the API may change as needed while `0.x`.
The supported Tokuly proto revision is recorded as `kDescriptorSha256` in the
(generated, build-time) `tokuly/generated/catalog.hpp`.

## Third-party code

None vendored. The SDK itself depends only on the C++ standard library and
POSIX sockets; `libcurl` is an optional *system* library (not vendored) used
only when `TOKULY_USE_CURL=ON` is set. The contract-test mock server
(`tests/mock_server.py`) uses the Python standard library only.

# Tokuly MoonBit SDK

This is the Tokuly API SDK for MoonBit: a Connect RPC client for `proto/tokuly`
generated from the compiler-validated IR (`sdk/ir/api.json`,
`sdk/catalog/rpcs.json`). MoonBit has no maintained protobuf runtime, so this
is a **Tier 2 (generated dynamic SDK)**: requests/responses are protoJSON
`@json.Json` documents validated against descriptor-derived field tables, not
generated protobuf structs.

Japanese documentation is available in [README.ja.md](README.ja.md).

## Coverage

- Covers all **123 services / 1156 RPCs** (1152 unary + 4 server-streaming)
  with generated async wrappers, protoJSON lowerCamelCase bodies,
  descriptor-driven request validation, incremental server-streaming decode,
  and full Connect error preservation (`code`/`message`/`details`, metadata,
  `x-tokuly-error`, raw bodies). Unknown services/methods still send through
  the generic `call`/`call_stream` escape hatch (validation is skipped for
  names outside the catalog).
- `tools/gen_moonbit.py` generates one async wrapper per catalog RPC from the
  IR/catalog only (it never reads `.proto` text directly).

## Requirements

- MoonBit toolchain (`moon`; verified with `moon 0.1.20261126`).
  Install: `curl -fsSL https://cli.moonbitlang.com/install/unix.sh | bash`
- Python 3 (stdlib only) for the generator, contract runner, and mock server.

No external MoonBit package dependencies: only the standard `core` library.

## Install

```sh
cd sdk/moonbit
python3 tools/gen_moonbit.py   # generate gen_*.mbt from IR/catalog (build-time output)
moon check                     # resolve deps and type-check (offline after first core fetch)
```

## Usage

```moonbit
let client = @tokulysdk.Client::new(@tokulysdk.ClientOptions::{
  base_url: "https://api.tokuly.example",
  access_token: Some("tokuly-access-token"),
  token_provider: None,           // or a closure that returns a token dynamically
  client_platform: Some("my-moon-app"),
  timeout_ms: None,               // sent as connect-timeout-ms header
  extra_headers: Map([]),
  validate_requests: true,
})

// Generated wrapper (one of the generated per-RPC functions)
let caps = @tokulysdk.identity_v1_auth_service_get_auth_capabilities(
  client,
  @json.Json::object(Map([])),
)

// Any RPC (escape hatch)
let resp = client.call(
  "tokuly.search.v1.SearchService",
  "Search",
  must_parse("{\"query\":\"tokuly\"}"),
)

// Server-streaming (incremental decode)
let reader = client.call_stream(
  "tokuly.geo.v1.LocationService",
  "WatchFriendLocations",
  @json.Json::object(Map([])),
)
while reader.next_message() is Some(msg) {
  println(msg.stringify())
}
```

Error handling:

```moonbit
try {
  client.call(svc, method_name, body) |> ignore
} catch {
  @tokulysdk.SdkError::Api(api) => {
    // api.http_status / api.code / api.message / api.details /
    // api.reason (x-tokuly-error) / api.raw_body / api.headers
    eprintln(api.describe())
  }
  @tokulysdk.SdkError::Transport(msg) => eprintln("transport: \{msg}")
  @tokulysdk.SdkError::Validation(msg) => eprintln("request: \{msg}")
  _ => eprintln("unexpected failure")
}
```

See `examples/basic/main.mbt` for a minimal runnable example (runs against the mock).

## Build & test

```sh
cd sdk/moonbit
python3 tools/gen_moonbit.py   # required before moon commands (gen_*.mbt are not committed)

moon check                      # type-check (zero warnings)
moon test                       # MoonBit unit tests, 24 tests (wasm)
moon test --target native       # same tests (native)
moon build --target native cmd/tokuly examples/basic

python3 tests/mock_server.py 18098 &   # contract mock (stdlib only)
TOKULY_BASE_URL=http://127.0.0.1:18098 moon run examples/basic

python3 tests/contract_runner.py  # E2E: real CLI binary over 10 vectors + coverage + reproducibility
```

`tests/contract_runner.py` regenerates the sources, builds the real MoonBit
CLI binary, and verifies all 10 vectors in `sdk/contract/cases.json` (unary
success, bearer auth, nested messages, enums, repeated fields, int64, bytes,
Timestamp, oneof, Connect errors, non-JSON gateway errors, streaming success,
streaming errors). No Tokuly credentials are needed. It also checks catalog
coverage (123 services / 1156 RPCs), descriptor-hash agreement with
`sdk/catalog/rpcs.json`, client-side validation, and generator reproducibility
(hash comparison before/after regen).

Regeneration after proto changes:

```sh
python3 ../../ir/generate.py   # regenerate IR/catalog from the FileDescriptorSet
python3 tools/gen_moonbit.py   # regenerate sdk/moonbit/gen_*.mbt (runs moon fmt at the end)
```

## Generated-output policy

- `gen_*.mbt` files are **build-time output and are not committed**. They are
  produced by `python3 tools/gen_moonbit.py` from the compiler-validated
  `sdk/ir/api.json` + `sdk/catalog/rpcs.json`. Only the generator, the
  hand-written sources (`client.mbt`, `connect.mbt`, `validate.mbt`,
  `error.mbt`, `catalog.mbt`, `json_util.mbt`, `cmd/`, `examples/`,
  `*_test.mbt`), and the small stdlib-only test harness (`tests/`) are
  committed.
- `.gitignore` covers `_build/`, `pkg.generated.mbti` (MoonBit toolchain
  interface output), and `gen_*.mbt`.
- Generation is reproducible: the generator asserts IR/catalog hash agreement
  and RPC/service counts, checks for duplicate wrapper names and unresolved
  type references, and runs `moon fmt` so single-step regeneration is
  byte-identical. `tests/contract_runner.py` fails if a second regeneration
  changes any file hash.
- `moon.mod`/`moon.pkg` are hand-written module definitions.

## Support tier & limitations

- **Tier 2**: no typed protobuf structs (no maintained MoonBit protobuf
  generator/runtime exists); complete coverage via descriptor-driven dynamic
  wrappers instead. This is complete Tier 2 coverage, not a subset.
- The only well-known type in use is `google.protobuf.Timestamp` (RFC 3339).
  `Struct`/`Any`/`FieldMask` do not appear in the Tokuly API.
- No client/bidi streaming RPCs exist yet (future IR `kind` extensions apply).
- `timeout_ms` is sent as `connect-timeout-ms` (server-enforced); wrap calls
  with `@async.with_timeout` for client-side cancellation.
- No token refresh rotation (fixed token or `token_provider`).
- `Int` is canonicalized to `Int32` by `moon fmt` (same type on this toolchain).

## Layout

```text
sdk/moonbit/
  moon.mod moon.pkg        module definition (tokuly/tokulysdk, MIT, 0.1.0)
  client.mbt              Client/ClientOptions/StreamReader (unary + streaming)
  connect.mbt             Connect headers/envelope/end-frame/error conversion
  catalog.mbt             RpcInfo/RpcKind + lookup/naming utilities
  validate.mbt            descriptor-driven validator
  error.mbt               TokulyError/SdkError/ConnectCode
  json_util.mbt           Json accessors
  tools/gen_moonbit.py    generator (inputs are IR/catalog only, never .proto text)
  gen_*.mbt               BUILD-TIME OUTPUT (ignored; see above: 123 services /
                          1156 wrappers + all message/enum tables)
  cmd/tokuly/             CLI (real binary driven by the contract runner)
  examples/basic/         minimal runnable example
  tests/                  mock_server.py + contract_runner.py (stdlib only)
  README.md               this file (English-first)
  README.ja.md            Japanese documentation
```

## Licences

- This SDK is MIT licensed (see `moon.mod` and the repository `LICENSE`).
- No vendored third-party code. The only runtime dependency is the MoonBit
  standard `core` library (builtin/string/json/async-io/async-http/
  encoding-base64/encoding-utf8/env), which ships with the toolchain and
  requires no additional licence attribution in this repo.
- `sdk/ir/api.json` and `sdk/catalog/rpcs.json` are generated from
  `proto/tokuly` via `sdk/ir/generate.py` (compiler-validated
  `FileDescriptorSet`); they are the sole inputs to the MoonBit generator.

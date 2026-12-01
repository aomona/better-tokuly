# Tokuly Rust SDK

This is the typed Rust SDK (Tier 1) for the Tokuly API. It calls the whole
`proto/tokuly` surface (123 services / 1156 RPCs) over the Connect protocol
(unary + server-streaming).

- Request/response types: `prost` message types generated from the
  compiler-validated `sdk/ir/descriptors.bin` (`gen/tokuly/...`)
- Service clients: typed async methods for every RPC (`gen/services.rs`)
- Transports: Connect binary protobuf by default, Connect JSON opt-in
- Errors: `TokulyError` keeps the HTTP status, Connect `code`/`message`/
  `details`, response metadata, `x-tokuly-error` and non-JSON bodies

A Japanese translation of this document lives at [`README.ja.md`](README.ja.md).

## Requirements

- Rust 1.82+ (check with `cargo --version`; developed with 1.99)
- crates.io access at build time (for the pinned dependencies)
- Only regeneration needs extra tooling: Python 3 + the `protobuf` package

## Usage

Add to your `Cargo.toml` (while 0.x, prefer a path or git dependency):

```toml
[dependencies]
tokuly-sdk = { path = "../sdk/rust" }
tokio = { version = "1", features = ["rt-multi-thread", "macros"] }
futures-util = "0.3"
```

```rust
use tokuly::{TokulyClient, gen::tokuly::identity::v1::GetAuthCapabilitiesRequest};

#[tokio::main]
async fn main() -> Result<(), tokuly::TokulyError> {
    let client = TokulyClient::builder("https://api.tokuly.com")
        .access_token("tok_...")              // static token
        // .access_token_provider(|| std::env::var("TOKULY_TOKEN").ok())
        .client_platform("my-app/1.0")        // x-tokuly-client header
        .build()?;

    // Unary RPC (typed)
    let response = client
        .auth_service()
        .get_auth_capabilities(GetAuthCapabilitiesRequest {})
        .await?;
    println!("{:?}", response.capabilities);

    // Server-streaming RPC (messages arrive incrementally)
    let mut stream = client
        .location_service()
        .watch_friend_locations(
            tokuly::gen::tokuly::geo::v1::WatchFriendLocationsRequest {},
        )
        .await?;
    while let Some(message) = futures_util::StreamExt::next(&mut stream).await {
        println!("{:?}", message?); // a final Err is an end-frame error
    }
    Ok(())
}
```

Handling errors:

```rust
match client.auth_service().check_handle(request).await {
    Ok(response) => println!("available: {}", response.available),
    Err(error) => {
        eprintln!("code={} http={:?} reason={:?}",
            error.code, error.http_status, error.tokuly_reason);
        eprintln!("details={:?} raw={:?}", error.details, error.raw_body);
    }
}
```

The low-level `call_unary` / `call_streaming` (by service and method name)
and `call_unary_json` (dynamic protoJSON calls) are also available; the
typed clients are recommended.

## Build / test / examples

```sh
cargo build            # build the library
cargo test             # unit + contract tests (no credentials, fully local)
cargo run --example basic  # minimal sample (TOKULY_BASE_URL/TOKULY_ACCESS_TOKEN)
cargo clippy --all-targets # lint (keep zero warnings)
cargo fmt --check      # format check
```

The tests verify all 10 vectors of `sdk/contract/cases.json` against an axum
mock server: paths, Connect headers, bearer tokens, lowerCamelCase,
nested/enum/repeated/int64/bytes/Timestamp/oneof, success decoding,
code/message/details/reason preservation, non-JSON errors and data/end/error
stream frames. No Tokuly credentials are needed.

## Support tier and limitations

- **Tier 1 (typed protobuf SDK)**: generated prost types + typed service
  clients + unary/streaming + Connect binary/JSON. Not an `any`-wrapper SDK.
- Covered RPCs: all 1156 catalog entries (unary 1152 + server-streaming 4).
  Client/bidi streaming RPCs do not exist in the API today (the IR `kind`
  extension will cover them if added).
- `use_binary_format(false)` switches to the Connect JSON transport
  (for debugging / light runtimes). Streaming uses `connect+proto` /
  `connect+json`.
- No automatic refresh-token rotation. `access_token_provider` resolves
  the token on every call.
- proto3 implicit-presence fields are omitted on the wire when they hold
  the default value (per the Connect/proto3 spec). Use `optional` fields
  where you must send an explicit default.
- Field names colliding with Rust keywords become raw identifiers (`r#type`);
  only `self` (which cannot be a raw identifier) is renamed to `self_`.
  Wire compatibility is unaffected (JSON conversion is descriptor-driven).
- Unknown Connect codes are preserved verbatim as
  `ConnectCode::Unrecognized`.

## Regeneration

The generated files (`src/gen/*.rs`, `src/gen/descriptors.bin`, ~3.5 MB)
are committed, mirroring the TypeScript SDK's committed `src/gen`.
The source of truth is `sdk/ir/descriptors.bin` (compiler-validated
FileDescriptorSet), cross-checked against `sdk/ir/api.json` and
`sdk/catalog/rpcs.json` (same descriptor hash); no `.proto` text is parsed.
To regenerate after a `proto/` change, from `sdk/rust`:

```sh
pip install -r codegen/requirements.txt  # one time: pins the `protobuf` package
python3 codegen/generate.py   # needs the `protobuf` pip package
cargo fmt                      # generation emits unformatted code; format it
```

The generator cross-checks the descriptor hash and the catalog's own
service/RPC totals (derived from `sdk/catalog/rpcs.json` at generation
time, never hard-coded), so drift fails loudly. CI regenerates and fails on
any diff (see `.github/workflows/sdk-rust.yml`).

## Third-party code and licences

- This SDK vendors no third-party source files. `src/gen` is generated from
  Tokuly's own protobuf definitions, not copied from elsewhere.
- Runtime/build dependencies come from crates.io and are pinned in
  `Cargo.lock` (see `Cargo.toml` for the direct list: `prost`, `prost-types`,
  `prost-reflect`, `reqwest`, `serde`, `serde_json`, `thiserror`, `bytes`,
  `futures-core`, `tokio`; dev: `axum`, `futures-util`). They are all under
  permissive licences (MIT / Apache-2.0 / BSD / ISC / Unicode-DFS).
- The SDK itself is MIT, see the repository [`LICENSE`](../../LICENSE).

## See also

- [`README.ja.md`](README.ja.md) — Japanese translation of this document.
- [`codegen/generate.py`](codegen/generate.py) — the generator.
- [`../contract/cases.json`](../contract/cases.json) — wire vectors used by
  `tests/contract.rs`.

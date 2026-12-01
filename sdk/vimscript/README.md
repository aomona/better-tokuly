# Tokuly Vim script SDK (Tier 3 transport client)

A client for calling the Tokuly API (123 services / 1156 RPCs) from Vim script,
over Connect + protoJSON. Vim has no maintained protobuf runtime, so this SDK is
implemented as a Tier 3 (transport/bindings) client: a request-builder / CLI-style
SDK that passes protoJSON Dictionaries through instead of typed messages.

- Every RPC is callable through catalog-driven dispatch; you never hand-write
  service/method strings (`tokuly#services()` / `tokuly#describe()` resolve and
  validate them).
- Unary RPCs: `tokuly#call()` (synchronous) / `tokuly#call_async()` (job-based).
- Server-streaming RPCs (4 total): `tokuly#collect_stream()` (synchronous collect)
  and `tokuly#stream_async()` (incremental `on_message` delivery via timer polling).
- Connect errors preserve `code` / `message` / `details` / response headers /
  the `x-tokuly-error` reason / raw text of non-JSON bodies.
- Generated code (`generated/catalog.vim`) is reproducibly generated from
  `sdk/catalog/rpcs.json` (which comes from the protobuf FileDescriptorSet).
  No regex parsing of `.proto` text anywhere.

日本語のドキュメントは [README.ja.md](README.ja.md) にあります。

## Requirements

- Vim 8.1+ (`+job`, `+channel`, and JSON functions required; `+timers` for async streaming)
- `curl(1)` (overridable via `g:tokuly_curl` or the client's `curl` option)
- Python 3 (only for the test mock and catalog generation, never for the SDK itself)

Verified on Vim 8.2 + curl 7.81 + Python 3.10 (Linux).

## Install

With a plugin manager:

```vim
Plug 'tokuly/sdk-vimscript'   " this sdk/vimscript directory
```

Manually, add this directory to `runtimepath`:

```vim
set runtimepath+=~/sdk/vimscript
```

`plugin/tokuly.vim` defines defaults (`g:tokuly_default_*`) and the `:TokulyCall`
command; `autoload/` holds the implementation.

## Usage

```vim
let client = tokuly#new({
      \ 'base_url': 'https://api.tokuly.example',
      \ 'token': $TOKULY_ACCESS_TOKEN,
      \ 'client': 'my-vim-plugin',
      \ })

" Unary (protoJSON bodies use lowerCamelCase Dictionaries)
let caps = tokuly#call(client,
      \ 'tokuly.identity.v1.AuthService', 'GetAuthCapabilities', {})

" Async unary
call tokuly#call_async(client, 'tokuly.identity.v1.AuthService',
      \ 'GetAuthCapabilities', {},
      \ {'on_ok': {r -> execute('echo ' . string(r))},
      \  'on_error': {e -> execute('echoerr ' . tokuly#error_message(e))}})

" Server streaming, incremental
call tokuly#stream_async(client,
      \ 'tokuly.geo.v1.LocationService', 'WatchFriendLocations', {},
      \ {'on_message': function('s:OnLocation'),
      \  'on_error': function('s:OnStreamError'),
      \  'on_done': function('s:OnStreamDone')})

" Server streaming, collected
let stream = tokuly#collect_stream(client,
      \ 'tokuly.geo.v1.LocationService', 'WatchFriendLocations', {})
```

Request bodies are protoJSON objects: keep lowerCamelCase keys, enums as strings,
int64 as strings, bytes as base64, Timestamps as RFC 3339, and set exactly one
member for oneof fields. The SDK performs no schema validation (see Tier 3
limitations below).

Manual calls:

```
:TokulyCall tokuly.identity.v1.AuthService/GetAuthCapabilities {}
```

uses `g:tokuly_default_base_url` / `g:tokuly_default_token` / `g:tokuly_default_client`.

## Errors

Vim cannot throw Dictionaries, so failures are thrown as `'tokuly:<json>'` Strings
(also recorded in `g:tokuly_last_error`). Decode with `tokuly#decode_error()`:

```vim
try
  let r = tokuly#call(client, 'tokuly.identity.v1.AuthService', 'CheckHandle', {'handle': 'x'})
catch /^tokuly:/
  let err = tokuly#decode_error(v:exception)
  echoerr tokuly#error_message(err)
endtry
```

Async `on_error` callbacks receive the Dictionary directly. See `doc/tokuly.txt`
for the full field list.

## Coverage

- `tokuly#services()` — all 123 service names
- `tokuly#methods(service)` — all RPC names of a service
- `tokuly#describe(service, method)` — Connect path, `kind`, request/response type names
- `tokuly#catalog#summary()` — counts, streaming list, descriptor SHA-256

## Generated code policy

`generated/catalog.vim` is committed, even though it is machine-generated. A Vim
plugin is sourced straight from `runtimepath` by plugin managers: there is no
build or install step where it could be produced, so the catalog must be present
in the checkout. At ~300 KB it stays small enough to review as a generated
artifact, and CI proves it is current: the `sdk-vimscript` job runs
`python3 tools/generate.py --check` and fails on `git diff` of
`sdk/vimscript/generated/`.

After proto changes, regenerate from the current catalog/IR:

```bash
cd sdk/vimscript
python3 tools/generate.py
python3 tools/generate.py --check
```

then update the RPC counts quoted in this README, `README.ja.md`, and
`doc/tokuly.txt`. Never edit `generated/catalog.vim` by hand.

## Tests (no credentials needed)

```bash
cd sdk/vimscript
python3 test/contract.py
```

This runs the 49 network-free unit tests, the 18 e2e tests against a local mock
of the contract cases, the catalog drift checks (counts and descriptor SHA-256
against `sdk/catalog/rpcs.json`), a parity check that the mock covers exactly
the case ids of `sdk/contract/cases.json`, and the generator drift check.
Pass/fail is read from the `TOKULY_UNIT` / `TOKULY_E2E` summary lines (Vim batch
mode does not propagate failures via exit code alone).

## Tier 3 limitations (explicit)

- **Untyped**: no generated message types; field mistakes surface as server Connect errors.
- **No schema validation**: required/oneof/range checks are not performed.
- **Connect JSON only**: no Connect binary (proto) support.
- **No token refresh**: fixed token string or per-call Funcref only.
- **Cancellation**: sync calls can only time out via curl `--max-time`; async streams stop with `tokuly#stream_cancel()`.
- **Vim throw restriction**: sync errors are thrown as Strings (see above).

## Examples

- `example/basic.vim` — minimal unary example
- `example/stream.vim` — minimal server-streaming example

## Third-party notices

This SDK vendors no third-party code: every file under `sdk/vimscript/` is
original to the Tokuly project (MIT, see the repository root `LICENSE`), and
the runtime requirements (Vim, `curl(1)`) are system tools, not vendored
copies. The API surface data in `generated/catalog.vim` is derived from the
Tokuly protobuf sources via `sdk/catalog/rpcs.json`, not from external packages.

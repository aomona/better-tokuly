# Tokuly OCaml SDK

An OCaml client for the Tokuly API (**Tier 2: generated dynamic SDK**).
It covers the whole API surface (currently 123 services / 1156 RPCs, see
`sdk/catalog/rpcs.json`) with code generated from the
compiler-validated descriptors. Messages are protoJSON values
(`Yojson.Safe.t`), validated before sending against field tables derived
from `sdk/ir/api.json`.

Japanese documentation is in [`README.ja.md`](README.ja.md).

## Scope (support tier)

- Tier 2 (dynamic): OCaml has no mature protobuf code generator/runtime, so
  this is a **descriptor-driven dynamic SDK**, not a typed message binding.
  See Limitations below.
- Unary RPCs: `Client.call` plus one generated module per service (e.g.
  `Clients_gen.Identity_V1_AuthService.sign_in`).
- Server-streaming RPCs (4): `Client.call_stream` / `Client.call_stream_list`
  plus generated `watch_*` functions. Connect envelopes are decoded
  incrementally; the stream is never fully buffered.
- Wire format is Connect JSON (`application/json` /
  `application/connect+json`); Connect binary protobuf is not used.
- Failures raise `Tokuly_error.Tokuly_error`, preserving HTTP status, Connect
  `code`/`message`/`details`, response headers, the `x-tokuly-error` reason
  and the raw text of non-JSON bodies.

## Requirements

- OCaml >= 4.13, dune >= 2.9, `yojson` >= 1.7
  - via opam (same as CI): `opam install -y dune ocamlfind yojson`
    (CI uses `ocaml/setup-ocaml` pinned plus this install line; see
    `.github/workflows/sdk-ocaml.yml`)
  - or via apt on Debian/Ubuntu where available: `ocaml dune
    libyojson-ocaml-dev ocaml-findlib`
- Python 3 (stdlib only) for the generator and test runner

## Install / build / test

```bash
cd sdk/ocaml
dune build
dune test                  # unit + contract tests (fake transport, no network)
python3 test/run_tests.py  # above + real-HTTP e2e + coverage check
```

`run_tests.py` uses no credentials: it runs the 10 contract vectors
(unary success, Connect error, non-JSON gateway error, streaming
success/error, mirroring `sdk/contract/cases.json`) against the local
`test/mock_server.py`.

## Use

```ocaml
let config =
  Config.make ~base_url:"https://tokuly.example"
    ~access_token:(Sys.getenv "TOKULY_ACCESS_TOKEN")
    ~client_platform:"my-ocaml-app" ()
in
let client = Client.make config in

(* Generated service module (name resolution goes through the descriptor
   registry, not static types) *)
let caps =
  Clients_gen.Identity_V1_AuthService.get_auth_capabilities client
    ~request:(`Assoc [])
in

(* Low-level API (escape hatch): name any service/method directly *)
let handle =
  Client.call client ~service:"tokuly.identity.v1.AuthService"
    ~method_name:"CheckHandle" ~request:(`Assoc [ ("handle", `String "alice") ])
in

(* Server streaming: on_message fires as each frame arrives *)
Clients_gen.Geo_V1_LocationService.watch_friend_locations client
  ~request:(`Assoc []) ~on_message:(fun frame ->
    print_string (Yojson.Safe.to_string frame);
    print_newline ())
```

Pass `~token_provider:(fun () -> ...)` instead of `~access_token` to resolve
the token per call (refresh/rotation stays the caller's responsibility).
Pass `~validate:false` to skip pre-send validation.

Error handling:

```ocaml
try ... with
| Tokuly_error.Tokuly_error e ->
    Printf.eprintf "status=%d code=%s reason=%s msg=%s\n"
      e.Tokuly_error.http_status e.Tokuly_error.code
      (Option.value ~default:"-" e.Tokuly_error.tokuly_reason)
      e.Tokuly_error.message
| Client.Invalid_request msg -> (* unknown service/method, validation failure, ... *)
    Printf.eprintf "invalid request: %s\n" msg
```

See `examples/` (`get_auth_capabilities.ml`, `watch_locations.ml`).
Running them against the mock server:

```bash
python3 test/mock_server.py --port 18080 &
TOKULY_BASE_URL=http://127.0.0.1:18080 dune exec examples/get_auth_capabilities.exe
TOKULY_BASE_URL=http://127.0.0.1:18080 dune exec examples/watch_locations.exe
```

## Regeneration

`lib/descriptors_gen.ml` (all message/enum tables), `lib/services_gen.ml`
(registry) and `lib/clients_gen.ml` (per-service modules) are generated —
never edit by hand:

```bash
python3 tools/generate.py            # from sdk/ir/api.json + sdk/catalog/rpcs.json
python3 tools/generate.py --check    # drift check
python3 tools/check_coverage.py     # every service/RPC/type-table present
```

### Generated-output policy

The three `*_gen.ml` files are committed to the repository, following the
same convention as the TypeScript SDK's committed `src/gen` output:

- Combined size is about 1.4 MB, comparable to (smaller than) the
  TypeScript SDK's generated output, so committing them keeps `dune build`
  working without requiring Python at build time.
- They are byte-for-byte reproducible: `python3 tools/generate.py` (stdlib
  only) regenerates them from `sdk/ir/api.json` + `sdk/catalog/rpcs.json`,
  which are themselves derived from the compiler-validated protobuf
  descriptors. CI regenerates and fails on any diff
  (`python3 tools/generate.py --check` plus `git diff --exit-code`), so
  committed output can never drift from the current API surface.

## Limitations

- Messages are untyped protoJSON (`Yojson.Safe.t`), not records (Tier 2).
  Field names are protoJSON lowerCamelCase. Unknown fields, shape
  mismatches and oneof violations fail fast with `Client.Invalid_request`.
- `Transport.Unix_http` (stdlib only) speaks `http://`. For `https://`
  endpoints use `Transport.Curl` (needs the curl binary) or inject your own
  `TRANSPORT` (e.g. over cohttp) via `Client.make ~transport`. The default
  `Transport.Auto` dispatches on the URL scheme.
- `timeout_ms` currently only applies via curl's `--max-time`; manage an
  overall deadline on the caller side if needed.
- int64/uint64 range checks are lenient (digit-count based); prefer the
  protoJSON string form.
- `google.protobuf.Any` / `Struct` / `ListValue` and similar pass validation
  unchecked.

## Licence

MIT (see repository `LICENSE`). This SDK vendors no third-party code: the
only runtime dependency is `yojson` (>= 1.7), linked as an external library
(never copied into this directory). The test mock server and the generator
use only the OCaml/Python standard libraries.

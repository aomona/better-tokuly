# Tokuly Brainfuck SDK (Tier 3: transport/bindings)

> This is **not** a typed protobuf SDK. Brainfuck has no protobuf runtime, no
> sockets, and no JSON, so this SDK is a **transport/binding**: Brainfuck
> programs author requests, and a small host bridge speaks Connect. Coverage
> (123 services / 1156 RPCs, unary + server-streaming, error preservation)
> matches the Tier 1 contract.
>
> 日本語の説明は [README.ja.md](README.ja.md) にあります。

## Layout

```text
sdk/brainfuck/
  src/tokuly.b          Brainfuck core: emits a request envelope (pure Brainfuck)
  src/empty_body.b      Brainfuck program emitting the empty protoJSON body `{}`
  interpreter/bf.py     Dependency-free Brainfuck interpreter (also used in tests/bridge)
  host/client.py        Connect JSON client (unary + server-streaming, stdlib only)
  host/errors.py        TokulyError (status / code / message / details / headers / reason / raw)
  host/bridge.py        Brainfuck execution -> request body (puts Brainfuck in the call path)
  host/framing.py       Incremental decoding of Connect streaming envelopes
  generated/clients.py  123 service classes x 1156 methods (generated from rpcs.json)
  generated/services.b  Full RPC table as a valid executable Brainfuck catalog
  generated/manifest.json Generation snapshot (descriptor SHA + counts)
  tools/generate.py     Regenerator (input: descriptor-derived sdk/catalog/rpcs.json only)
  examples/hello.b      Minimal Brainfuck example (envelope emitter)
  examples/hello.py     Runs hello.b and issues a unary RPC
  examples/streaming.py Receives a server-streaming RPC incrementally
  tests/                Interpreter unit tests, contract tests, coverage tests + stdlib mock
  cli.py                Shell binding (call / stream)
```

## How it works

1. A Brainfuck program's stdout is UTF-8 JSON (the protoJSON request body),
   or a two-line envelope `<service>/<method>\n<json>`.
2. `host/bridge.py` runs the `.b` file with the bundled interpreter and
   parses its stdout as JSON.
3. `host/client.py` (Python standard library only) sends
   `POST {baseUrl}/{service}/{method}`:
   - unary: `content-type: application/json` + `connect-protocol-version: 1`
   - server-streaming: `content-type: application/connect+json`, decoding the
     envelope incrementally frame by frame (never buffering everything first)
   - `Authorization: Bearer <token>` (a fixed string or a provider function);
     `X-Tokuly-Client` may also be sent
   - protoJSON is passed through untouched: lowerCamelCase, int64-as-string,
     base64 bytes, enum names, RFC 3339 timestamps
4. Failures raise `TokulyError`, never a normal return value: HTTP status,
   Connect `code`/`message`/`details`, response headers, `x-tokuly-error`
   (`reason`), and the raw body of non-JSON replies are all preserved.

## Requirements

- Python 3.10+ (standard library only, no extra packages)
- No separate Brainfuck toolchain needed (the interpreter is bundled)
- A Tokuly base URL and access token are needed only for real servers;
  the tests use a local mock and no credentials

## Install / build / test / example

```bash
cd sdk/brainfuck
python3 tools/generate.py          # regenerate from the descriptor catalog
python3 tools/generate.py --check # drift check (CI runs this too)
python3 run_tests.py               # full suite, stdlib only, no credentials
python3 examples/hello.py          # minimal example (local mock unless TOKULY_BASE_URL is set)
python3 examples/streaming.py      # streaming example
```

## Usage

```python
from host.client import TokulyClient
from host.bridge import execute_file, parse_envelope
from generated import clients as gen

client = TokulyClient("https://api.tokuly.example", access_token="TOKEN")

# Low-level API (reaches every RPC)
client.call("tokuly.identity.v1.AuthService", "GetAuthCapabilities", {})
for msg in client.stream("tokuly.geo.v1.LocationService", "WatchFriendLocations", {}):
    print(msg)

# Generated service API
auth = gen.SERVICES["tokuly.identity.v1.AuthService"](client)
auth.get_auth_capabilities({})

# A Brainfuck program assembles the request body
service, method, body = parse_envelope(execute_file("examples/hello.b"))
client.call(service, method, body)
```

```bash
# From a shell
python3 cli.py --base-url https://api.tokuly.example --token TOKEN \
  call tokuly.identity.v1.AuthService GetAuthCapabilities '{}'
python3 cli.py --base-url ... stream tokuly.geo.v1.LocationService WatchFriendLocations '{}'
```

## Generated-output policy

`generated/` (`clients.py`, `services.b`, `manifest.json`) plus the small
`.b` emitters (`src/*.b`, `examples/hello.b`) are **committed** rather than
produced at install time:

- Total size is ~370 KB, small enough to review as a diff.
- Everything is reproducible from a single source of truth, the
  descriptor-derived catalog, with only the Python standard library:
  `python3 tools/generate.py`. No `.proto` text is parsed and no regex is
  used; the chain is
  `proto/tokuly -> sdk/ir/descriptors.bin -> sdk/ir/api.json ->
  sdk/catalog/rpcs.json -> tools/generate.py`.
- CI proves the committed output is current: the `sdk-brainfuck` job runs
  `python3 sdk/brainfuck/tools/generate.py --check` and fails on any drift,
  the same pattern the TypeScript SDK uses for its committed `src/gen`.
- The coverage tests additionally verify the generated surface against the
  catalog on every run (service count, method count, descriptor SHA, every
  RPC reachable, streaming kinds, request paths), so a stale regeneration
  fails locally too, without hard-coding the current API size.

## Support tier and limitations (explicit)

- **Tier 3 transport/binding**: no generated protobuf types, no typed service
  clients, no Connect binary. A pure-Brainfuck TLS/HTTP + binary-protobuf +
  Connect-envelope implementation is not practically possible (no sockets,
  no async, 8 commands, 8-bit cells), so the Brainfuck side covers request
  authoring (`.b`), the machine-readable catalog (`services.b`), and the
  execution engine (`bf.py`); the host bridge owns transport.
- Bodies are protoJSON dicts passed through untouched (lowerCamelCase,
  int64-as-string, base64 bytes, enum names, RFC 3339 timestamps preserved);
  validation is service/method/kind lookup against the descriptor catalog,
  not per-field schema validation.
- Streaming is a synchronous incremental iterator. Cancellation means
  abandoning iteration. No refresh-token rotation (inject a provider).
- A standalone SDK in pure Brainfuck alone is impossible; the Brainfuck
  part of this SDK is request assembly (`.b`) + catalog (`services.b`) +
  execution engine (`bf.py`). Wire send/receive is the host bridge's job.

## Third-party code and licences

This SDK contains **no vendored third-party code**: the interpreter, host
bridge, tests, mock server, examples, and generator are all written for this
repository and use only the Python standard library (no dependencies to
install, no transitive licences to track). The `generated/` files are
produced from the repository's own protobuf descriptors by
`tools/generate.py`. The repository itself is MIT-licensed (see the root
`LICENSE`).

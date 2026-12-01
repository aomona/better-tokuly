# Tokuly Python SDK

A typed Python client (Tier 1) for the Tokuly public API. Message types are real
`protoc`-generated protobuf modules (`*_pb2`) built from the compiler-validated
descriptors (`sdk/ir/descriptors.bin`), and every service gets a typed sync and
async client covering all RPCs in `sdk/catalog/rpcs.json` (currently 123
services / 1155 RPCs, 4 of them server-streaming). The transport speaks the
Connect protocol in binary protobuf (default) or JSON (protoJSON, lowerCamelCase)
framings, and failures raise `TokulyApiError`, which preserves the HTTP status,
Connect `code`/`message`/`details`, response headers, `x-tokuly-error`
(`reason`), and non-JSON error bodies instead of dropping them.

- Proto revision: descriptor SHA
  `cb6501c7668d8ce69141ffb9f3d9fd92859c95b5b3c8e96e5ecb8c07c1a08c52`
  (see `sdk/catalog/rpcs.json`)
- Python 3.9+ (async support uses only the standard library)
- Runtime dependency: `protobuf>=4.25` only (the transport is `urllib`-based,
  no HTTP framework required)
- Status: `0.1.0` (development. Wire protocol, full-RPC coverage, and error
  preservation follow the shared specification in `sdk/README.md`)

Japanese documentation is in [README.ja.md](README.ja.md).

## Install / build / test

```bash
cd sdk/python
pip install .                 # or pip install -e . for development
PYTHONPATH=src python3 -m unittest discover -s tests
python3 examples/quickstart.py  # runs offline against a built-in stub
```

`python3 examples/quickstart.py --live` calls the real API and needs
`TOKULY_BASE_URL` (and `TOKULY_ACCESS_TOKEN`) in the environment.

## Use

```python
from tokuly import TokulyClient
from tokuly.identity.v1 import identity_pb2

client = TokulyClient("https://api.tokuly.example", access_token="tok_...")
res = client.auth.get_auth_capabilities(identity_pb2.GetAuthCapabilitiesRequest())
print(res.capabilities.passkeys_available)

# Any service (all 123 are covered)
space = client.service("tokuly.spaces.v1.SpaceService")
# Server-streaming RPCs return iterators
for msg in client.service("tokuly.geo.v1.LocationService").watch_friend_locations(
    __import__("tokuly.geo.v1.geo_pb2", fromlist=["x"]).WatchFriendLocationsRequest()
):
    print(msg.location.user_id)
```

Async (`asyncio`):

```python
import asyncio
from tokuly import AsyncTokulyClient
from tokuly.identity.v1 import identity_pb2

async def main():
    client = AsyncTokulyClient("https://api.tokuly.example",
                               access_token=lambda: "tok_...")  # async providers also accepted
    res = await client.auth.get_auth_capabilities(identity_pb2.GetAuthCapabilitiesRequest())
    print(res.capabilities.passkeys_available)
    async for msg in client.service("tokuly.geo.v1.LocationService").watch_friend_locations(
        __import__("tokuly.geo.v1.geo_pb2", fromlist=["x"]).WatchFriendLocationsRequest()
    ):
        print(msg.location.user_id)

asyncio.run(main())
```

Configuration (`TokulyClient` / `AsyncTokulyClient` share these):

| Argument | Meaning |
| --- | --- |
| `base_url` | API origin (required; trailing `/` is stripped) |
| `access_token` | Bearer token string, sync provider (`()->str`), or — for the async client — an async provider |
| `timeout` | Default timeout in seconds (`None` for no timeout); overridable per RPC |
| `client_platform` | Value of the `X-Tokuly-Client` header |
| `headers` | Extra headers sent with every request |
| `use_binary_format` | `True` (default) for Connect binary protobuf, `False` for Connect JSON (protoJSON) |

Low-level escape hatch that bypasses the generated clients:

```python
res = client.call("tokuly.identity.v1.AuthService", "GetAuthCapabilities",
                  identity_pb2.GetAuthCapabilitiesRequest())
```

`TokulyApiError` (`tokuly.errors`) keeps `http_status` / `code` / `message` /
`details` (unpacked `Any`) / `details_raw` / `headers` / `reason`
(`x-tokuly-error`) / `raw_body` / `path`.

## Generated code

The `*_pb2.py` protobuf modules, `src/tokuly/services.py`, and
`src/tokuly/clients.py` are **committed generated output — never hand-edit
them**. They are committed (rather than produced at `pip install` time)
because rendering them needs `protoc` plus the pinned third-party proto
dependency, which do not belong in the install path; at ~4 MB they match the
checked-in size of the TypeScript SDK's `src/gen`. `.github/workflows/sdk-python.yml`
regenerates everything and fails on any difference, so the committed tree can
never drift from the protos.

After a change under `proto/`:

```bash
cd sdk/python
pip install 'grpcio-tools==1.86.0' protobuf   # pinned protoc for byte-identical output
tools/regen_proto.sh   # refresh *_pb2.py from proto/ + services.py/clients.py from the catalog
python3 tools/gen_clients.py --check   # fail if services.py/clients.py drift from sdk/catalog/rpcs.json
```

`tools/gen_clients.py` is pure standard library: it reads only
`sdk/catalog/rpcs.json` and `sdk/ir/api.json` (both derived from the
compiler-validated `FileDescriptorSet`) and refuses to run when the two
disagree on the descriptor hash. It never parses `.proto` source text.
`tools/regen_proto.sh` fetches `buf/validate/validate.proto` via `buf export`
of the pinned `buf.build/bufbuild/protovalidate` commit in `buf.lock`
(reproducible; no unpinned download), runs `grpc_tools.protoc` over
`proto/tokuly/**`, recreates package markers, and re-runs `gen_clients.py`.

## Third-party code

- `src/buf/validate/validate_pb2.py` is generated from
  [protovalidate](https://github.com/bufbuild/protovalidate)'s
  `buf/validate/validate.proto` (`buf.build/bufbuild/protovalidate`, pinned
  commit `511051f7f4374c3ca873b53ae68a9288` in `buf.lock`), which is licensed
  under the **Apache License 2.0**. The generated module carries no separate
  licence header; the SDK itself is MIT (see the repository `LICENSE`).

## Tests

`tests/` run with no real credentials. `tests/mock_server.py` replays all 10
vectors in `sdk/contract/cases.json` (unary success, nested/enum/repeated/
int64/bytes/Timestamp/oneof, Connect error, non-JSON gateway error, streaming
success/end/error) in both binary and JSON framings:

```bash
cd sdk/python
PYTHONPATH=src python3 -m unittest discover -s tests   # 27 tests
```

`tests/test_coverage.py` asserts the SDK exposes every catalog service/RPC
(counts, descriptor hash, Connect paths, request/response message types, and
the exact server-streaming set) and that `gen_clients.py --check` is clean.

## Support tier and limits

- Tier 1 (typed protobuf SDK) is the goal. Requests/responses are `protoc`
  message classes; service clients are catalog-generated typed methods (where
  two packages define the same service short name — e.g. live vs notes
  `ClipService` — the class is qualified with the domain).
- `clientStreaming`/bidirectional streaming are unsupported by design: the
  current protos contain none (every catalog `kind` is `unary` or
  `server_streaming`). The transport and the generator must grow if one is
  added.
- The async transport stays dependency-free by running the sync `urllib` core
  on worker threads (`asyncio.to_thread`; streaming via a queue-fed async
  generator). No `aiohttp`/`httpx` is needed, but I/O is not native
  non-blocking event-loop I/O.
- Error `details` of unknown types are kept verbatim in `details_raw` (known
  scalar wrappers and struct payloads are packed into `Any`).

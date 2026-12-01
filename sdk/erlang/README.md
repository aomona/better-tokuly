# Tokuly Erlang SDK

The Erlang/OTP client for the public Tokuly API. It is a Connect-JSON
client over the `proto/tokuly` surface (it does not depend on `apps/*`):
it speaks Connect-JSON (`POST {baseUrl}/{Service}/{Method}` with protoJSON
bodies) and covers the whole API surface — 123 services / 1156 RPCs —
through descriptor-generated wrapper modules (unary + server-streaming).

> 日本語の説明は [README.ja.md](README.ja.md) にあります。

- Support tier: **Tier 2 (generated dynamic SDK)** — requests/responses are
  protoJSON maps with binary keys, validated and normalized against
  descriptor tables derived from `sdk/ir/api.json`. No statically typed
  message records (no gpb or similar) are used.
- Transport: Connect-JSON (`application/json` for unary,
  `application/connect+json` framing for server-streaming) over OTP `httpc`.
  Connect binary (`application/proto`) is not supported.
- Zero dependencies: no Hex packages, only OTP `inets`/`ssl`/`crypto`.
- Supported OTP: 24 and later (verified on OTP 27 in CI).

## Install / build

```bash
cd sdk/erlang
# rebar3 (recommended)
rebar3 compile
rebar3 eunit

# without rebar3, plain erlc via make:
make test
```

## Regenerating the API modules

`src/tokuly_catalog.erl`, `src/tokuly_types.erl` and the 123
per-service wrappers (`src/tokuly_*_service.erl`) are generated from
`sdk/ir/api.json` + `sdk/catalog/rpcs.json` — never by parsing `.proto`
text:

```bash
python3 tools/generate_erlang.py
python3 tools/generate_erlang.py --check   # fail on drift (what CI runs)
# or via make:
make generate
make check
```

Generation policy: the generated modules are committed so the SDK builds
offline with only OTP (rebar3 or plain `erlc`), following the same
drift-check pattern as the TypeScript SDK. CI regenerates and fails on any
diff, so the committed code always matches the current
`sdk/ir`/`sdk/catalog` surface. The hand-written runtime
(`tokuly_client`, `tokuly_connect`, `tokuly_json`, `tokuly_proto`,
`tokuly_error`, `tokuly`) is never touched by the generator.

Current descriptor SHA:
`42e2621cf38ffe1ee17df22abe130112efcfddefbd931aa94551f751dbf63f5d`.

## Quick example

```erlang
Client = tokuly:new(#{base_url => <<"https://api.tokuly.example">>,
                       token => <<"ACCESS_TOKEN">>,
                       client_platform => <<"my-app/1.0">>),

%% Generic entrypoint (service/method binaries):
{ok, Resp, Meta} = tokuly:call(Client,
                               <<"tokuly.identity.v1.AuthService">>,
                               <<"SignIn">>,
                               #{<<"identifier">> => <<"alice">>,
                                 <<"password">> => <<"secret">>}),

%% Generated per-service wrapper (same call, idiomatic):
{ok, Resp2, _} = tokuly_identity_v1_auth_service:sign_in(Client,
                     #{<<"identifier">> => <<"alice">>,
                       <<"password">> => <<"secret">>}),

%% Server streaming, collected:
{ok, Msgs, _} = tokuly_geo_v1_location_service:watch_friend_locations(Client, #{}),

%% Server streaming, incremental callback (no full buffering at decode layer):
{ok, Count, _} = tokuly_geo_v1_location_service:watch_friend_locations_each(
                     Client, #{}, fun(Msg, N) -> handle(Msg), N + 1 end,
                     #{initial => 0}),

%% Server streaming, async Erlang messages to a pid:
{ok, Ref} = tokuly:stream_async(Client,
                                <<"tokuly.geo.v1.LocationService">>,
                                <<"WatchFriendLocations">>, #{},
                                #{caller => self()}),
receive
    {tokuly_stream, Ref, {data, Msg}} -> handle(Msg);
    {tokuly_stream, Ref, {done, Meta}} -> done;
    {tokuly_stream, Ref, {error, Err}} -> handle_error(Err)
end.
```

See also `examples/` (run after `make compile` via `escript`):

```bash
TOKULY_BASE_URL=http://127.0.0.1:8080 escript examples/basic.erl
TOKULY_BASE_URL=http://127.0.0.1:8080 escript examples/streaming.erl
```

## API reference

| Module | Contents |
| --- | --- |
| `tokuly` | Facade: `new/1`, `call/4,5`, `stream/4,5`, `stream_each/6`, `stream_async/5`, `services/0`, `rpcs/1`, `version/0`, `descriptor_sha256/0` |
| `tokuly_client` | Transport body. Token is a binary or `fun(() -> binary() \| undefined)`. `timeout` (ms, default 30000), `client_platform`, `headers` and `validate` go in the `tokuly:new/1` map |
| `tokuly_identity_v1_auth_service` and 122 siblings | Generated service wrappers. Unary RPCs are `name/2,3`; streaming RPCs are `name/2,3` (collect) plus `name_each/3,4` (callback) |
| `tokuly_catalog` | Generated index: `services/0`, `rpcs/1`, `path/2`, `kind/2`, `request_type/2`, `service_count/0` (=123), `rpc_count/0` (=1156) |
| `tokuly_types` | Generated descriptor tables: message fields, enums. Used by `tokuly_proto` |
| `tokuly_proto` | Descriptor validation/normalization: accepts snake_case as well as lowerCamelCase, stringifies int64 integers, drops nulls, and rejects unknown fields, oneof conflicts and mistyped values before sending |
| `tokuly_connect` | URL/header construction, unary/streaming response parsing, and the incremental Connect-envelope parser (`stream_new/feed/finish`) |
| `tokuly_error` | Accessors for the error map: `kind/code/message/reason/status/details/headers/raw_body/format` |
| `tokuly_json` | Dependency-free JSON codec (objects↔maps, int64 precision, `\u` escapes and surrogate pairs) |

Error shape:

```erlang
{error, #{kind := connect_error | gateway_error | transport_error
                | validation_error | stream_error,
          status := 429 | ...,                 %% HTTP status, when present
          code := <<"resource_exhausted">>,    %% Connect code
          message := <<"too many handle checks">>,
          details := [...],                    %% Connect details, passed through
          reason := <<"RATE_LIMITED">> | undefined,  %% x-tokuly-error
          headers := #{...},
          raw_body := <<"bad gateway">>        %% non-JSON bodies only
         }}
```

## Tests

```bash
rebar3 eunit   # or: make test (plain erlc)
```

`test/tokuly_mock.erl` is an in-process HTTP mock reproducing the 10
vectors of `sdk/contract/cases.json` (no real credentials needed). Coverage:

- request path `{Service}/{Method}`, Connect headers, bearer token
- protoJSON lowerCamelCase, nested messages, enums, repeated fields,
  int64-as-string, bytes-as-base64, Timestamp, oneof
- Connect error code/message/details plus `x-tokuly-error` preservation
- non-JSON gateway error status plus raw-body preservation
- server-streaming data frame / end frame / error end frame (including an
  incremental decode test feeding one byte at a time)
- catalog counts match `sdk/catalog/rpcs.json`, and every service has a
  generated wrapper module exposing every RPC

## Limitations

- **Tier 2 dynamic**: requests use protoJSON maps instead of typed records.
  Unknown response fields pass through and new enum values stay strings
  (forward compatible).
- Connect-JSON only. Connect binary (`application/proto`) and gRPC/gRPC-Web
  are not supported.
- The HTTP layer buffers via OTP `httpc`; envelope decoding and per-message
  delivery to the callback are incremental (custom socket transports can use
  `tokuly_connect:stream_new/feed/finish` directly).
- No token refresh rotation: pass a fixed token or your own provider fun.
- Base URL, timeout, platform and extra headers are set in the
  `tokuly:new/1` map.

## Third-party licences

No third-party code is vendored and there are no Hex (or other) package
dependencies: the SDK uses only OTP standard applications
(`inets`/`ssl`/`crypto`). The SDK source itself is MIT-licensed (see the
repository `LICENSE`).

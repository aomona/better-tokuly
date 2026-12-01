# Tokuly Pascal SDK

A Free Pascal / Delphi-compatible Tokuly API client speaking the Connect JSON
protocol, covering the whole public API surface: every service and RPC listed
in `sdk/catalog/rpcs.json` (123 services / 1156 RPCs / 4 server-streaming RPCs
at the time of writing; the exact counts are re-verified every test run, so
this document does not pin them).

> This is a Tier 2 (generated dynamic) SDK. There is no maintained protobuf
> runtime for Pascal, so requests/responses are protoJSON (`TJSONObject` /
> JSON strings) validated against `generated/descriptors.json`, which derives
> from the compiler-validated `FileDescriptorSet`. No statically typed message
> classes are generated. See "Limitations".

Japanese documentation: [`README.ja.md`](README.ja.md).

## Requirements

- Free Pascal 3.2.2+ (`fpc`)
- RTL only (`fphttpclient`, `fpjson`, `opensslsockets`). No third-party dependencies
- Written in `{$mode objfpc}`; expected to compile under Delphi as well
- Python 3 (standard library only) to run the generator and the test suite

## Layout

```text
sdk/pascal/
  src/                    hand-written runtime
    tokulyerrors.pas      ETokulyError / ETokulyValidationError / ETokulyConfigError
    tokulyjson.pas        protoJSON scalar helpers (int64/bytes/Timestamp/enum)
    tokulyenvelope.pas    incremental Connect streaming-frame parser
    tokulytransport.pas   HTTP transport abstraction + fphttpclient implementation
    tokulydescriptors.pas descriptors.json-backed request validation
    tokulyclient.pas      TTokulyClient (unary + server streaming)
  tools/gen_pascal.py     generator (inputs are rpcs.json / api.json only)
  tests/
    tokuly_contract_tests.pas  contract tests (FPC)
    mock_server.py             local mock server (standard library only)
    run_contract_tests.py      orchestrator (regenerate -> coverage -> compile -> run)
  examples/example.pas    minimal sample
```

## Generated code policy

`generated/` (`tokulycatalog.pas`, `tokulyservices.pas`, `descriptors.json`) is
**not committed**. It is produced at build/test time by `tools/gen_pascal.py`
from `sdk/ir/api.json` and `sdk/catalog/rpcs.json` (never from `.proto` text),
and the files are ignored via `.gitignore`. The test suite regenerates them
as its first step, and CI regenerates them and then asserts a clean
`git diff --exit-code -- sdk/pascal`, so the checked-in tree is proven current
without vendoring thousands of generated lines.

## Build

```bash
cd sdk/pascal
python3 tools/gen_pascal.py   # generate derived files first (see above)
# compile the SDK units
fpc -Mobjfpc -Sh -Fu./src -Fu./generated tests/tokuly_contract_tests.pas
# sample
fpc -Mobjfpc -Sh -Fu./src -Fu./generated examples/example.pas
```

## Usage

```pascal
uses tokulyclient, tokulyservices, tokulyerrors;

var
  Options: TTokulyClientOptions;
  Client: TTokulyClient;
  Auth: TAuthServiceClient;
  Resp: string;
begin
  Options := DefaultTokulyClientOptions('https://api.tokuly.example');
  Options.AccessToken := 'YOUR_ACCESS_TOKEN';   // or OnGetAccessToken
  Options.ClientPlatform := 'my-app/1.0';
  Options.TimeoutMs := 30000;
  Client := TTokulyClient.Create(Options);
  try
    Auth := TAuthServiceClient.Create(Client);
    try
      Resp := Auth.SignIn('{"identifier":"alice","password":"secret"}');
      WriteLn(Resp);
    finally
      Auth.Free;
    end;
    { Low-level escape hatch (also covers future RPCs not in this SDK snapshot) }
    Resp := Client.CallUnary('tokuly.identity.v1.AuthService', 'GetAuthCapabilities',
      '/tokuly.identity.v1.AuthService/GetAuthCapabilities', '{}');
  finally
    Client.Free;
  end;
end;
```

To provide the token from a function:

```pascal
Client.OnGetAccessToken := @MyTokenProvider;  // function: string of object
```

### Server streaming

```pascal
procedure TMy.Watcher(const AMessageJson: string);  // called per message
begin
  ...
end;

Geo.WatchFriendLocations('{}', @Watcher, @OnDone);
```

Frames are decoded incrementally as they arrive on the socket (never buffered
to completion first). An end-frame error is raised as `ETokulyError`.

### protoJSON mapping

| proto | JSON |
| --- | --- |
| `int64/uint64/...` | string (`"3600"`); numbers accepted on input |
| `bytes` | base64 string |
| `google.protobuf.Timestamp` | RFC 3339 (`"2026-12-01T10:00:00Z"`) |
| `enum` | name (`"PLATFORM_ANDROID"`); numbers accepted on input |
| `repeated` | array |
| `oneof` | send only the member you set (strict mode rejects multiples) |
| field names | `jsonName` (lowerCamelCase) |

### Errors

A failed RPC raises `ETokulyError` (never a return value). It preserves:

- `HttpStatus`: HTTP status
- `ErrorCode` / `Message`: Connect `code` / `message`
- `Details`: `details` array (cloned)
- `Reason`: `x-tokuly-error` header
- `RawBody`: non-JSON gateway error body
- `Metadata`: response headers

### Request validation

```pascal
Index := TTokulyDescriptorIndex.LoadFromFile('generated/descriptors.json');
Index.Validate('tokuly.social.v1.UpdateFollowPrefsRequest', ReqObj, True); // strict
```

Strict mode rejects unknown fields, oneof conflicts and mistyped scalars
(base64 / Timestamp / enum / int64, ...) with `ETokulyValidationError`. Nested
messages are validated recursively (with a depth guard for recursive
definitions). Use lenient mode for responses so the SDK keeps working when the
server returns newer fields.

## Tests

No real credentials needed; everything runs locally.

```bash
cd sdk/pascal
python3 tests/run_contract_tests.py
```

This regenerates the derived files, verifies full coverage against
`sdk/catalog/rpcs.json` and `sdk/ir/api.json` (every RPC path present in
`tokulycatalog.pas`, one wrapper per RPC in `tokulyservices.pas`, every
request/response type in `descriptors.json`), compiles the FPC contract tests,
runs the mock-transport suite (no network) and the live suite against a local
mock server (real HTTP + incremental frame decoding), then verifies the
server-side request recording (paths, Connect headers, bearer token). The
suite also consumes the language-neutral vectors in `sdk/contract/cases.json`,
covering lowerCamelCase, nested messages, enums, repeated fields, int64
strings, bytes base64, Timestamps, oneofs, Connect errors, non-JSON errors and
stream success/end-error.

Individual steps:

```bash
fpc -Mobjfpc -Sh -Fu./src -Fu./generated -FE./tests/.build -FU./tests/.build \
  tests/tokuly_contract_tests.pas
./tests/.build/tokuly_contract_tests            # mock suite only
python3 tests/mock_server.py                    # separate terminal; prints URL
TOKULY_MOCK_URL=<url> ./tests/.build/tokuly_contract_tests   # adds live suite
```

Run the sample:

```bash
python3 tests/mock_server.py                    # separate terminal; prints URL
fpc -Mobjfpc -Sh -Fu./src -Fu./generated examples/example.pas
TOKULY_BASE_URL=<url> ./examples/example
```

## Regeneration

After proto updates:

```bash
cd sdk/pascal
python3 tools/gen_pascal.py
```

Inputs are `sdk/catalog/rpcs.json` and `sdk/ir/api.json` only (never `.proto`
text or regexes). The script prints the generated surface
(`services=… rpcs=… streaming=… messages=… enums=… sha=…`); the SHA-256 must
match `sdk/catalog/rpcs.json` (`TokulyDescriptorSha256`).

## Limitations

- Tier 2 dynamic SDK: no statically typed message classes; use
  `TTokulyDescriptorIndex.Validate` where type safety matters.
- Streaming is delivered through synchronous callbacks, not background threads.
- Client/bidi streaming does not exist in the current IR (the only non-unary
  RPCs are server-streaming) and is not implemented; if the IR gains a new
  `kind`, `TTokulyClient` grows a matching method.
- A `TTokulyClient` instance is not thread-safe; create one per thread.
- Compressed envelopes (flag `$01`) are rejected; the SDK only sends `identity`.

## Third-party licences

No third-party code is vendored in this directory: the runtime uses only Free
Pascal RTL units (`fphttpclient`, `fpjson`, `opensslsockets`) and the
generator, mock server and test orchestrator use only the Python standard
library. The SDK itself is covered by the repository [`LICENSE`](../../LICENSE).

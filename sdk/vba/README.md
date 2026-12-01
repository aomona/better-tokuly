# Tokuly SDK for VBA (Tier 3 transport binding)

A VBA client for the Tokuly public API, usable from macros in Windows Microsoft
Office (Excel / Access / Word, etc.). It is a Connect-JSON client for
`proto/tokuly` and does not depend on the application implementations in
`apps/*`.

> **Tier 3 note: this is not a typed SDK.**
> VBA has no maintained protobuf runtime, so this SDK is a request builder /
> protoJSON client generated from the compiler-validated descriptor catalog.
> Requests and responses are protoJSON text (`lowerCamelCase` field names,
> enum strings, int64 as strings, bytes as base64, Timestamp as RFC 3339).
> Schema validation happens on the server. If you need typed messages, use a
> Tier 1 SDK (TypeScript / Go / Python, etc.).
>
> Japanese documentation is available in [`README.ja.md`](README.ja.md).

## Coverage

- Source of truth: `sdk/catalog/rpcs.json` (descriptor SHA
  `42e2621cf38f…`, derived from the compiler-validated `FileDescriptorSet`).
  No `.proto` text is parsed with regular expressions.
- **All 123 services / 1156 RPCs**: 1152 unary RPCs are exposed as functions
  returning the response JSON string; 4 server-streaming RPCs
  (`LocationService/WatchFriendLocations`, `WatchLiveShare`,
  `MediaService/WatchAsset`, `FriendService/DiscoverNearby`) are exposed as
  functions returning a `Collection` of message JSON strings.
- Preserves the Connect error `code` / `message` / `details`, response
  metadata, `x-tokuly-error`, and the raw body of non-JSON gateway errors in
  `TokulyError`.
- Configurable base URL, `Authorization: Bearer` token, timeout, and
  `x-tokuly-client`. Automatic token refresh is not performed (refresh the
  token on the caller side).

## Requirements

- Windows + Office (`WinHTTPRequest.5.1` via WinHTTP; macOS Office has no
  WinHTTP and is **not supported**).
- No VBA references are required (WinHTTP / `Scripting.Dictionary` are both
  late-bound).
- VBA has no `async`: all calls are synchronous.

## Install

In the VBA editor, use File > Import File to import:

- all files in `src/` (`TokulyConfig.cls`, `TokulyError.cls`,
  `TokulyClient.cls`, `TokulyJson.bas`, `TokulyStream.bas`,
  `TokulyServices.bas`)
- all `.bas` files in `generated/` (service constants + RPC catalog + one
  wrapper per RPC)

No Tools > References entries are required.

## Build / generation

Generated code is **committed** (see “Generated-output policy” below).
To regenerate (Python 3 standard library only, reproducible):

```bash
python3 sdk/vba/tools/generate.py
```

`generated/manifest.json` records the descriptor hash and counts.
After a proto update, run `python3 sdk/ir/generate.py` first, then re-run
this generator and review the diff.

### Generated-output policy

- `sdk/vba/generated/` (`TokulyCatalog*.bas`, `TokulyMethods_*.bas`,
  `manifest.json`, ~0.5 MB total) is committed. The size is small compared
  with the Tier 1 reference (`sdk/typescript/src/gen`, ~4 MB), and committing
  keeps the SDK usable by a plain File > Import with no build step, which
  matters for VBA users who have no package manager.
- Generation is reproducible and hand edits to generated files are not
  allowed: the generator reads only `sdk/catalog/rpcs.json` (itself generated
  from the compiler-validated `FileDescriptorSet` via `sdk/ir/generate.py`)
  and uses only the Python standard library.
- CI (`sdk-vba` job in `.github/workflows/ci.yml`) re-runs
  `python3 sdk/vba/tools/generate.py` and fails on
  `git diff --exit-code -- sdk/vba/generated`, the same drift-check pattern
  the TypeScript SDK uses for `sdk/typescript/src/gen`.
- `sdk/vba/tools/generate.py`, `sdk/vba/tests/`, and
  `sdk/vba/examples/Example.bas` are hand-written and also committed.

## Usage

```vb
Dim Cfg As New TokulyConfig
Cfg.Init "https://api.tokuly.example", "YOUR_ACCESS_TOKEN"
Dim Client As New TokulyClient
Client.Init Cfg

On Error GoTo Failed
' Generated wrapper (unary -> JSON string)
Dim Caps As String
Caps = Tokuly_Identity_AuthService_GetAuthCapabilities(Client, "{}")
' Late-bound call by runtime names (unary -> String / streaming -> Collection)
Dim Resp As Variant
Resp = TokulyCall(Client, "tokuly.identity.v1.AuthService", "SignIn", "{...}")
' Streaming (Collection of message JSON strings)
Dim Msgs As Collection
Set Msgs = Tokuly_Geo_LocationService_WatchFriendLocations(Client, "{}")
Exit Sub
Failed:
Debug.Print Client.LastError.Describe()  ' status/code/message/reason
```

See `examples/Example.bas` (`TokulyExampleMain`) for a complete example.

## Tests

VBA cannot execute on a Linux host, so `tests/` provides a Python parity
mirror. `vba_harness.py` mirrors the VBA transport logic one-to-one
(changes must update both sides; parity is verified by
`test_wire_constants_parity_with_harness`).

```bash
cd sdk/vba && python3 tests/run_tests.py
```

- `test_contract.py`: all 10 vectors of `sdk/contract/cases.json` against a
  local stdlib mock server (unary success, bearer/Connect headers,
  lowerCamelCase, nested/enum/repeated/int64/bytes/Timestamp/oneof, Connect
  error, non-JSON 502, streaming success and end-frame error).
- `test_generated.py`: full 123-service / 1156-RPC coverage, manifest vs.
  descriptor match, byte-identical reproducible regeneration, VBA structure
  checks (module attributes, `Option Explicit`, balanced blocks, unique
  global names).
- No real Tokuly credentials or external network are required.

On Windows you can additionally import `examples/Example.bas`, point the
base URL at a local mock, and run `TokulyExampleMain` as a smoke test.

## Limitations

- **Untyped**: message types, validation, and oneof constraints are not
  generated. Building the request JSON string is the caller’s job.
- **Connect JSON only** (`application/json`, `application/connect+json`).
- **Buffered streaming**: WinHTTP buffers the whole response, so `StreamCall`
  waits until the server closes the stream and then returns a `Collection`
  (unsuitable for infinite streams). Each received message can also be
  processed incrementally via `CallbackMacro`.
- **Synchronous only, Windows only, no compressed frames** (the server must
  not send compression).
- Regeneration is required after proto updates (check the hash in
  `generated/manifest.json` for the matching revision).

## Third-party licences

No third-party code is vendored. All files under `sdk/vba/` (`src/`,
`tools/`, `tests/`, `examples/`, and the generator output in `generated/`)
are original Tokuly code under the repository licence (`LICENSE`).
`TokulyJson.bas` (pure-VBA JSON parser/serializer) and `TokulyStream.bas`
(Connect envelope framing + pure-VBA UTF-8 codec) are hand-written for this
SDK and have no upstream licence to attribute.

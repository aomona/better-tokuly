# Tokuly Nadesiko SDK (Tier 3 transport bindings)

This is the Tokuly SDK for [Nadesiko3](https://nadesiko3.com/), a Japanese programming language.
It covers the full Tokuly API surface (currently 123 services / 1155 RPCs: 1151 unary + 4 server-streaming)
as **Tier 3 transport bindings** (Connect JSON / protoJSON, no generated protobuf types).

Japanese documentation lives in [`README.ja.md`](README.ja.md).

## Scope and Tier 3 limitations

Nadesiko has no mature protobuf generator or runtime, so this SDK does not claim to be typed.
Requests and responses are plain protoJSON objects with lowerCamelCase field names. Well-known scalar
mappings pass through untouched (int64 as string, bytes as base64, timestamps as RFC 3339,
enums as NAME strings, oneof as a single member).

Full API coverage is **generated** from the compiler-validated [`sdk/catalog/rpcs.json`](../catalog/rpcs.json)
(descriptor SHA-256 recorded in the generated files), never hand-picked. Server-streaming is decoded
incrementally (never fully buffered) and exposed both as collect-all and as an incremental
start/next/close iterator. Connect binary is not supported (JSON only). If client/bidi streaming RPCs
are added later, they will be called out as unsupported.

Errors are raised as `TokulyError` (in Nadesiko: a runtime error plus the `トクリュ誤情報` dictionary)
preserving HTTP status, Connect `code`/`message`/`details`, response headers including `x-tokuly-error`,
and raw non-JSON bodies.

## Requirements

- Node.js 18+
- Nadesiko3 (bundled `nadesiko3` npm dependency, installed via `npm install`)

## Install and test

```bash
cd sdk/nadesiko
npm install
npm run generate   # regenerate from sdk/catalog/rpcs.json
npm test           # contract + Nadesiko integration tests, no credentials, in-process mock
```

`npm test` runs `node --test test/contract.test.mjs test/nako.test.mjs`. The `pretest` hook
regenerates the catalog first, so a fresh checkout works without any committed generated output.
`test/mock.mjs` is a dependency-free mock whose behavior mirrors the vectors in
[`sdk/contract/cases.json`](../contract/cases.json) (unary, Connect errors, non-JSON errors,
streaming frames, end-frame errors).

## Use from Nadesiko

```nadesiko
!『nako/tokuly.nako3』を取込
!『nako/generated/services.nako3』を取込

「https://api.tokuly.example」へトクリュ接続してCに代入。
「TOKEN」をCへトクリュ認証設定

Cと{}でidentity_AuthService_GetAuthCapabilitiesしてRに代入。
RをJSONエンコード整形して表示。
```

See `examples/hello.nako3` (unary + error preservation) and
`examples/stream.nako3` (collect-all + incremental streaming).
Run them against the local mock (`node test/mock.mjs --port 18080`,
then `cnako3 examples/hello.nako3 http://127.0.0.1:18080`).

### Main verbs (`plugin/tokuly.mjs`)

| Verb | Form | Meaning |
|---|---|---|
| `トクリュ接続` | `「URL」へトクリュ接続` | Open a connection |
| `トクリュ詳細接続` | `｛辞書｝でトクリュ詳細接続` | Connect with token/timeoutMs etc. |
| `トクリュ認証設定` | `「TOKEN」をCへトクリュ認証設定` | Set the bearer token |
| `トクリュ呼出` | `「服務/方式」をREQでCへトクリュ呼出` | Unary call, returns the response dict |
| `トクリュ一括受信` | `「服務/方式」をREQでCへトクリュ一括受信` | Collect a stream into an array |
| `トクリュ受信開始` | `「服務/方式」をREQでCへトクリュ受信開始` | Start a stream, returns handle H |
| `トクリュ次受信` | `Hからトクリュ次受信` | Next item; the string `終端` means end |
| `トクリュ受信終了` | `Hのトクリュ受信終了` | Close early |
| `トクリュ誤情報` | `Cのトクリュ誤情報` | Last error dict (empty dict when none) |
| `トクリュ対応版` | `トクリュ対応版` | Version/counts dict |
| `トクリュ服務一覧` | `トクリュ服務一覧` | Service name array |
| `トクリュ方式一覧` | `「服務」のトクリュ方式一覧` | Method dict array |

Error handling:

```nako3
エラー監視:
    Cと{"handle":"rate-limited"}でidentity_AuthService_CheckHandle
エラーならば:
    エラーメッセージを表示。
    Cのトクリュ誤情報をJSONエンコード整形して表示。
```

`nako/generated/services.nako3` exposes one function per RPC
(e.g. `identity_AuthService_SignIn`, `geo_LocationService_WatchFriendLocations`).
Names are `{domain}_{Service}_{Method}` so colliding service short names stay unique
(e.g. `live_ClipService_*` vs `notes_ClipService_*`).

### Use from plain JS (no Nadesiko runtime)

```js
import { TokulyClient } from './src/client.mjs';
const client = new TokulyClient({ baseUrl: 'https://api.tokuly.example', accessToken: 'TOKEN' });
const auth = client.service('tokuly.identity.v1.AuthService');
const res = await auth.signIn({ identifier: 'alice', password: 'secret' });
for await (const m of client.service('tokuly.geo.v1.LocationService').watchFriendLocations({})) {
  console.log(m);
}
```

### Use from the CLI

```bash
bin/tokuly-nako --service tokuly.identity.v1.AuthService --method GetAuthCapabilities --body '{}'
bin/tokuly-nako --service tokuly.geo.v1.LocationService --method WatchLiveShare --body '{}' --stream
bin/tokuly-nako --service S --method M --body-file req.json --token "$TOKULY_ACCESS_TOKEN"
```

On Connect/gateway errors the CLI writes the JSON error object to stderr and exits with status 3.

## Layout

```text
sdk/nadesiko/
  src/client.mjs ............ transport core (dependency-free)
  src/catalog.mjs ............ GENERATED (gitignored; `npm run generate`)
  plugin/tokuly.mjs ......... Nadesiko3 plugin (Japanese verbs)
  nako/tokuly.nako3 ......... loader (imports the plugin)
  nako/generated/services.nako3 .. GENERATED (gitignored; one Nadesiko function per RPC)
  tools/generate.mjs ........ regenerator (source: sdk/catalog/rpcs.json)
  bin/tokuly-nako ........... CLI (unary, streaming, listings)
  test/mock.mjs ............. dependency-free mock
  test/contract.test.mjs .... contract tests (counts follow sdk/catalog/rpcs.json)
  test/nako.test.mjs ........ Nadesiko integration tests (cnako3)
  examples/hello.nako3 ...... minimal example (unary + errors)
  examples/stream.nako3 ..... streaming example
  examples/hello.mjs ........ same flow in plain JS
```

## Regeneration and generated-output policy

Generated files are **not committed**. `src/catalog.mjs` and `nako/generated/` are listed in
[`sdk/nadesiko/.gitignore`](.gitignore) and are produced at build/test/release time:

```bash
node tools/generate.mjs   # npm run generate (also runs via pretest/prepack)
```

The generator reads only [`sdk/catalog/rpcs.json`](../catalog/rpcs.json) (itself generated from the
protobuf `FileDescriptorSet`; never parse `.proto` text) and is deterministic: the same catalog always
produces byte-identical output, with the catalog's descriptor SHA-256 embedded in the generated files.
The checked-in smoke tests do not hard-code service/method counts; they load
`sdk/catalog/rpcs.json` at runtime and assert the generated registry matches it, so catalog growth
(e.g. the `StampReviewService/GetCreatorTrusted` addition) is picked up automatically.

CI regenerates (`npm run generate`) and then runs `git diff --exit-code -- sdk/nadesiko` before
`npm test`, so any accidentally committed generated output fails the job instead of drifting silently.
This mirrors the TypeScript SDK's drift check (`pnpm generate` + `git diff --exit-code -- sdk/typescript/src/gen).

## Test vectors

The mock and the contract tests implement the semantics of [`sdk/contract/cases.json`](../contract/cases.json):
empty unary requests, bearer tokens, Connect headers, protoJSON lowerCamelCase, nested messages,
enums, repeated fields, int64 strings, base64 bytes, timestamps, oneof, Connect errors, non-JSON
gateway errors, server-streaming success/end frames, and incremental decoding.

## Licenses

This SDK is MIT licensed (see the repository `LICENSE`). No third-party files are vendored into
`sdk/nadesiko/`; the only runtime dependency is [`nadesiko3`](https://www.npmjs.com/package/nadesiko3)
(`nadesiko3@3.8.12`, MIT, Copyright (c) 2017 kujirahand), installed via `npm install`.
Its license text ships inside the installed package (`node_modules/nadesiko3/LICENSE`).

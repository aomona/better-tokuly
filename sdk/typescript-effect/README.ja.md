# Tokuly Effect-TS SDK (`@tokuly/sdk-effect`) — 日本語ドキュメント

> English is the primary documentation in [`README.md`](README.md). このファイルは日本語の補足です。

Tokuly API のための Effect-TS クライアントです。`proto/tokuly` から protobuf-es で生成した型付き
message / service descriptor を、Effect (`Effect`) と `Stream` の service proxy で呼びます。
protobuf schema が一次情報源であり、`any` や型なし object による手書き wrapper はありません。

- 全 123 service / 1155 RPC を、生成された service descriptor から型付きで呼べます。
- Unary RPC は `Effect<Response, ConnectError>`、server-streaming RPC は `Stream<Response, ConnectError>` です。
- Wire format は既定で Connect binary protobuf、debug 用に Connect JSON を選べます。
- 認証・client platform・timeout・cancellation は `TokulyClientOptions` と Effect の作法で設定します。

## 使い方

```bash
cd sdk/typescript-effect
pnpm install
```

```ts
import { Effect, Stream } from "effect";
import { Tokuly, TokulyEffectClient, geo, identity, search } from "@tokuly/sdk-effect";

const client = new TokulyEffectClient({
  baseUrl: "https://tokuly.example",
  accessToken: process.env.TOKULY_ACCESS_TOKEN, // string | () => string | Promise<string> | Effect
  clientPlatform: "my-effect-app",
});

// convenience client
const caps = await Effect.runPromise(client.auth.getAuthCapabilities({}));

// 任意の service descriptor から型付き client を取得
const auth = client.service(identity.AuthService);
const handle = await Effect.runPromise(auth.checkHandle({ handle: "alice" }));

const searchApi = client.service(search.SearchService);
const result = await Effect.runPromise(search.search({ query: "tokuly", pageRequest: { pageSize: 20 } }));

// server streaming (frame が届くたびに逐次 decode し、完了まで buffer しません)
const locations = client.service(geo.LocationService);
await Effect.runPromise(
  Stream.runForEach(locations.watchFriendLocations({}), (frame) =>
    Effect.log(`update: ${JSON.stringify(frame)}`),
  ),
);
```

Layer で共有する場合:

```ts
import { Effect } from "effect";
import { Tokuly } from "@tokuly/sdk-effect";

const Live = Tokuly.Live({ baseUrl: "https://tokuly.example", accessToken: "..." });

const program = Effect.flatMap(Tokuly, (client) => client.auth.getAuthCapabilities({}));
await Effect.runPromise(Effect.provide(program, Live));
```

RPC 名・request/response 型は生成型で検査されます。field 名は生成済みの lowerCamelCase です。
JSON 変換・default・`oneof`・well-known type は protobuf-es schema に従います。

エラーは Effect の error channel に `ConnectError` として流れます。code・message・details・
response metadata（`x-tokuly-error` を含む）を保持します。`Effect.flip` や `Effect.catchAll` で取り出せます。

Connect を話さない gateway/proxy の応答（例: `502 text/plain "bad gateway"`）は transport が本文を
捨てる前に捕捉し、`TokulyGatewayError` (ConnectError の subclass) として `httpStatus` と `rawBody`
を保持します。

## 生成コード

`src/gen` と `src/registry.ts` は commit 済みで、手で編集しません。`proto/` 変更後は次を実行します。
詳細と再現性のポリシーは英語 README の "Generated code" を正とします。

```bash
cd sdk/typescript-effect
pnpm install
pnpm generate        # buf generate (proto -> src/gen) + registry 再生成
```

`src/registry.ts` は `sdk/catalog/rpcs.json`（compiler-validated な `FileDescriptorSet` 由来）から
機械生成した全 service/RPC の索引です。test が生成型との一致を検証します。

## テスト

```bash
cd sdk/typescript-effect
pnpm install
pnpm test            # unit test (mock fetch) + contract test (local mock server)
pnpm typecheck
```

contract test は `sdk/contract/cases.json` の全 10 vector を、この package 自身の生成 descriptor で
組み立てた local Connect mock server に対して実行します。実 Tokuly credential や network は不要です。

## 制約

- Tier 1 (typed protobuf SDK)。transport は Connect binary / JSON。gRPC / gRPC-Web は使いません。
- Access token の refresh/rotation は SDK の責務外です。token provider (Effect を含む) が最新値を返します。
- Effect で渡す token provider は context-free (要求 service なし) でなければなりません。
- `timeoutMs` は Connect transport の default timeout です。per-call では `Effect.timeout` を合成できます。
  cancellation は Effect の interruption が request の `AbortSignal` に伝わります。
- Server streaming のみ対応します。proto に client/bidi streaming は存在しません。
- Node.js >= 18 が必要です。
- 対応 revision: descriptor SHA-256 `cb6501c7668d8ce69141ffb9f3d9fd92859c95b5b3c8e96e5ecb8c07c1a08c52`
  (123 services / 1155 RPCs, うち server-streaming 4 RPCs)。

## サードパーティとライセンス

本 SDK は MIT です（リポジトリの `LICENSE` を参照）。サードパーティのソースを vendoring はしていません。
依存パッケージのライセンスは `package.json` / `pnpm-lock.yaml` の先の公開パッケージを参照してください
(`effect` は MIT、`@bufbuild/protobuf` は Apache-2.0 AND BSD-3-Clause、
`@connectrpc/*` は Apache-2.0)。唯一のサードパーティ由来のコミット済みファイルは手書き vendoring ではなく
生成物です: `src/gen/buf/validate/validate_pb.ts` は `buf/validate/validate.proto`
(Protovalidate) の protobuf-es 生成物で、Buf Technologies, Inc. の Apache-2.0 ヘッダを持ちます。
`pnpm generate:proto` で他の `src/gen` と同様に再生成されます。

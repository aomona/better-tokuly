# Tokuly TypeScript SDK

Tokuly API を TypeScript から型付きで呼ぶ SDK です。`proto/tokuly` から protobuf-es で生成した message / service type と、Connect RPC client を使います。`any` / `Record` ベースの手書き wrapper ではなく、protobuf schema が一次情報源です。

## 対応範囲

- `proto/tokuly` の generated protobuf type を同梱
- unary RPC: 全 service / 全 RPC を generated service descriptor 経由で型付きに呼び出し可能
- server streaming RPC: Connect client の async iterable として利用可能
- wire format: Connect binary protobuf（既定）/ Connect JSON（debug fallback）

## 使い方

```ts
import { TokulyClient, identity, geo, search as searchApi } from "@tokuly/sdk";

const client = new TokulyClient({
  baseUrl: "https://api.tokuly.com",
  accessToken: process.env.TOKULY_ACCESS_TOKEN,
  clientPlatform: "my-ts-app",
});

// convenience client
const caps = await client.auth.getAuthCapabilities({});

// generated service descriptor + typed request/response
const auth = client.service(identity.AuthService);
const handle = await auth.checkHandle({ handle: "alice" });
```

`client.service(T)` は generated service descriptor から typed client を返します。RPC 名、request type、response type は protobuf-es の生成型でチェックされます。

```ts
const search = client.service(searchApi.SearchService);
const result = await search.search({ query: "tokuly", pageRequest: { pageSize: 20 } });
```

server streaming RPC も Connect client が処理します。

```ts
const locations = client.service(geo.LocationService);
for await (const frame of locations.watchFriendLocations({})) {
  console.log(frame);
}
```

## protoJSON / protobuf

アプリ側では TypeScript の generated type を使います。フィールド名は generated type の lowerCamelCase です。wire 上の JSON 変換、default、oneof、well-known type は protobuf-es の schema に従います。

## エラー

Connect error は `@connectrpc/connect` の `ConnectError` として返り、code/message/details/metadata を保持します。`x-tokuly-error` などの response metadata も ConnectError から確認できます。

## 生成

generated code は commit されています。proto 更新後は次で再生成できます。

```bash
cd sdk/typescript
pnpm install
pnpm generate
```

`buf generate` は repository root の proto tree を入力にし、compiler-validated な protobuf-es TypeScript を `src/gen` に出力します。generated file を手編集しないでください。

## テスト

```bash
cd sdk/typescript
pnpm install
pnpm test
pnpm typecheck
```

## 制限事項

- access token の自動 refresh rotation は SDK 側では行いません。`accessToken` provider で最新 token を返してください
- `timeoutMs` は Connect transport の default timeout に使われます。cancellation は呼び出し側の AbortSignal に従います
- server streaming 4件に対応しています。client/bidi streaming RPC は現行 proto にはありません

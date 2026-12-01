# トクリュ なでしこ SDK (Tier 3 transport bindings)

これは日本語プログラミング言語「[なでしこ3](https://nadesiko3.com/)」から Tokuly API を呼ぶための SDK です。
Tokuly API 全体（現在 123 サービス / 1155 RPC：単発 1151＋逐次受信 4）を
**Tier 3 transport bindings**（Connect JSON / protoJSON、生成された protobuf 型なし）として実装しています。

リポジトリ文書は英語が正本です。英語版は [`README.md`](README.md) を見てください。
この日本語版は同じ内容の対訳です。

## 対応範囲・制約 (Tier 3 の宣言)

- なでしこに成熟した protobuf 生成器・実行時がないため、**型付き SDK を名乗りません**。
- 要求・応答は protoJSON の辞書 (lowerCamelCase) です。int64 は文字列、
  bytes は base64 文字列、時刻は RFC3339 文字列、列挙は名前文字列のまま素通しします。
- サーバ側の記述 (`FileDescriptorSet` 由来の [`sdk/catalog/rpcs.json`](../catalog/rpcs.json)) から
  全サービス・全 RPC の定数・関数を**生成**します。手書きの抜粋ではありません。
- 単発 (unary) と逐次受信 (server-streaming、4 方式) に対応します。
  逐次受信は少しずつ復号します（ためてから返す実装ではありません）。
- 誤りは `TokulyError`（なでしこ側は実行時誤り＋`トクリュ誤情報`辞書）として扱い、
  HTTP 状態・Connect の `code`/`message`/`details`・応答頭（`x-tokuly-error` 含む）・
  非 JSON の生本文を落としません。
- Connect binary には対応しません（JSON のみ）。将来 client/bidi streaming が
  増えた場合は未対応と明示します。

## いるもの

- Node.js 18 以上
- なでしこ3（同梱の `nadesiko3` 依存。`npm install` で入ります）

## 入手・試験

```bash
cd sdk/nadesiko
npm install
npm run generate   # 再生成の確認 (sdk/catalog/rpcs.json が元)
npm test           # 認証不要・地元模擬鯖での契約試験
```

`npm test` は `pretest` で先に `npm run generate` を走らせてから
`node --test test/contract.test.mjs test/nako.test.mjs` を実行します。
`test/mock.mjs` は依存なしの模擬鯖で、`sdk/contract/cases.json` の意味を再現します
（単発・Connect 誤り・非 JSON 誤り・逐次枠・終端誤り）。

## 使い方 (なでしこ)

```nako3
!『nako/tokuly.nako3』を取込
!『nako/generated/services.nako3』を取込

「https://api.tokuly.example」へトクリュ接続してCに代入。
「TOKEN」をCへトクリュ認証設定

Cと{}でidentity_AuthService_GetAuthCapabilitiesしてRに代入。
RをJSONエンコード整形して表示。
```

詳しくは `examples/hello.nako3`（単発・誤り保持）と
`examples/stream.nako3`（一括受信・逐次受信）を見てください。
模擬鯖での実行：

```bash
node test/mock.mjs --port 18080
./node_modules/.bin/cnako3 examples/hello.nako3 http://127.0.0.1:18080
./node_modules/.bin/cnako3 examples/stream.nako3 http://127.0.0.1:18080
```

### 主な命令 (plugin/tokuly.mjs)

| 命令 | 形 | 意味 |
|---|---|---|
| `トクリュ接続` | `「URL」へトクリュ接続` | 接続を作る |
| `トクリュ詳細接続` | `｛辞書｝でトクリュ詳細接続` | token/timeoutMs 等付きで接続 |
| `トクリュ認証設定` | `「TOKEN」をCへトクリュ認証設定` | bearer token 設定 |
| `トクリュ呼出` | `「服務/方式」をREQでCへトクリュ呼出` | 単発呼出→応答辞 |
| `トクリュ一括受信` | `「服務/方式」をREQでCへトクリュ一括受信` | 逐次を全部集めて配列で返す |
| `トクリュ受信開始` | `「服務/方式」をREQでCへトクリュ受信開始` | 受信取っ手 H を返す |
| `トクリュ次受信` | `Hからトクリュ次受信` | 次の 1 件。終わりは文字「終端」 |
| `トクリュ受信終了` | `Hのトクリュ受信終了` | 途中で閉じる |
| `トクリュ誤情報` | `Cのトクリュ誤情報` | 直近の誤り辞（無いときは空辞） |
| `トクリュ対応版` | `トクリュ対応版` | 版・件数の辞 |
| `トクリュ服務一覧` | `トクリュ服務一覧` | 服務名の配列 |
| `トクリュ方式一覧` | `「服務」のトクリュ方式一覧` | 方式の辞の配列 |

誤りの捕捉：

```nako3
エラー監視:
    Cと{"handle":"rate-limited"}でidentity_AuthService_CheckHandle
エラーならば:
    エラーメッセージを表示。
    Cのトクリュ誤情報をJSONエンコード整形して表示。
```

`nako/generated/services.nako3` には全 RPC の関数があります
（例：`identity_AuthService_SignIn`、`geo_LocationService_WatchFriendLocations`）。
命名は `{分野}_{服務}_{方式}` で、分野接頭辞により一意です
（例：`live_ClipService_*` と `notes_ClipService_*`）。

### JS から使うとき（なでしこ実行時がない環境用）

```js
import { TokulyClient } from './src/client.mjs';
const client = new TokulyClient({ baseUrl: 'https://api.tokuly.example', accessToken: 'TOKEN' });
const auth = client.service('tokuly.identity.v1.AuthService');
const res = await auth.signIn({ identifier: 'alice', password: 'secret' });
for await (const m of client.service('tokuly.geo.v1.LocationService').watchFriendLocations({})) {
  console.log(m);
}
```

### CLI から使うとき

```bash
bin/tokuly-nako --service tokuly.identity.v1.AuthService --method GetAuthCapabilities --body '{}'
bin/tokuly-nako --service tokuly.geo.v1.LocationService --method WatchLiveShare --body '{}' --stream
bin/tokuly-nako --service S --method M --body-file req.json --token "$TOKULY_ACCESS_TOKEN"
```

誤り時は誤り辞を標準誤出力に出し、終了状態 3 で終わります。

## 構成

```text
sdk/nadesiko/
  src/client.mjs ............ transport 本体（依存なし）
  src/catalog.mjs ........... 自動生成（git 管理外。`npm run generate` で作る）
  plugin/tokuly.mjs ......... なでしこ3 プラグイン（日本語命令）
  nako/tokuly.nako3 ......... 読込口（プラグインを取込）
  nako/generated/services.nako3 .. 自動生成（git 管理外。全 RPC のなでしこ関数）
  tools/generate.mjs ........ 再生成器（元：sdk/catalog/rpcs.json）
  bin/tokuly-nako ........... CLI（単発・逐次・一覧）
  test/mock.mjs ............. 依存なし模擬鯖
  test/contract.test.mjs .... 契約試験（件数は sdk/catalog/rpcs.json に追従）
  test/nako.test.mjs ........ なでしこ結合試験（cnako3）
  examples/hello.nako3 ...... 最小例（単発・誤り）
  examples/stream.nako3 ..... 逐次受信の例
  examples/hello.mjs ........ 同等の JS 例
```

## 再生成・生成物の扱い

生成物（`src/catalog.mjs`、`nako/generated/`）はコミットしません。
`.gitignore` に登録し、ビルド・試験・配布時に作ります：

```bash
node tools/generate.mjs   # npm run generate（pretest / prepack でも自動実行）
```

生成器は `sdk/catalog/rpcs.json`（protobuf `FileDescriptorSet` 由来。`.proto` テキストは読まない）
だけを読み、決定的（同じカタログからはバイト同一の出力）です。カタログの descriptor SHA-256 を
生成物に刻みます。試験は件数を決め打ちせず、実行時に `sdk/catalog/rpcs.json` を読んで
生成 registry と突き合わせるので、カタログの成長に自動で追従します。

CI は `npm run generate` してから `git diff --exit-code -- sdk/nadesiko` で drift を検出し、
その後 `npm test` を走らせます。生成物を誤ってコミットすると失敗します。
TypeScript SDK の drift 検査（`pnpm generate`＋`git diff --exit-code`）と同じ考えです。

## 試験ベクトル

模擬鯖と契約試験は [`sdk/contract/cases.json`](../contract/cases.json) の意味を再現します：
空の単発要求、bearer token、Connect 頭、protoJSON lowerCamelCase、nested・enum・repeated、
int64 文字列・bytes base64、Timestamp、oneof、Connect 誤り、非 JSON 誤り、逐次受信の成功・終端誤り、
増分復号。

## ライセンス

この SDK は MIT（リポジトリの `LICENSE`）です。`sdk/nadesiko/` に第三者ファイルは同梱していません。
唯一の実行時依存は [`nadesiko3`](https://www.npmjs.com/package/nadesiko3)
（`nadesiko3@3.8.12`、MIT、Copyright (c) 2017 kujirahand）で、`npm install` で入ります。
ライセンス文は導入後の `node_modules/nadesiko3/LICENSE` に同梱されます。

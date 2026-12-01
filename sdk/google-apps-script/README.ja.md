# Google Apps Script 用 Tokuly SDK（Tier 3）

Google Apps Script（GAS）用の Tokuly API クライアントです。GAS には npm も
protobuf ランタイムもなく、`UrlFetchApp` はレスポンス全体をバッファする
ため、この SDK は**Tier 3（transport/bindings）**の位置づけです。型付き SDK
ではありません。リクエスト／レスポンスは protobuf JSON マッピングに従う
素朴な JavaScript オブジェクト（protoJSON）で表現し、サービス・メソッドの
カバレッジはコンパイラ検証済み descriptor 由来の `sdk/catalog/rpcs.json`
から生成したレジストリで保証します（執筆時点で 123 サービス／1156 RPC。
正確な件数は生成ファイルのヘッダに記録しています）。

英語のドキュメントは [README.md](README.md) が正本です。

## 対応範囲 / Support tier

- Tier 3: transport/bindings。`generated protobuf type` ではなく、
  descriptor 由来のラッパー＋protoJSON オブジェクト API を提供します。
- unary RPC（1152 件）: `client.call()`／`client.callDetailed()`／生成済み
  サービスラッパー。
- server-streaming RPC（4 件）: `client.collect()`／`client.forEach()`。
  GAS では増分配信ができないため、受信後に全メッセージを配列（または
  コールバック）で返します。`collectDetailed()` は
  `{ messages, headers }` を返します。
- Connect エラーは `TokulyError` として送出され、HTTP status・Connect
  `code`／`message`／`details`・レスポンスヘッダ・`x-tokuly-error` の
  reason・非 JSON ボディの raw text を保持します。

## 必要条件 / Requirements

- Google Apps Script: V8 ランタイム（`appsscript.json` 同梱、
  `runtimeVersion: V8`）。
- テスト実行のみ: Node.js 18+（依存パッケージなし）。

## インストール / Install

### 方法 A: clasp で push

```bash
npm install -g @google/clasp
cp .clasp.json.example .clasp.json  # scriptId を設定
clasp push
```

`src/TokulyCore.gs` と `generated/ServiceCatalog.gs`、`appsscript.json`
が同じ GAS プロジェクトに入ります。本物の `.clasp.json`（個人の script
ID を含む）は決してコミットしないでください。ディレクトリ内の
`.gitignore` が除外済みです。

### 方法 B: エディタにコピー

Apps Script エディタで `src/TokulyCore.gs` の全文と
`generated/ServiceCatalog.gs` の全文をそれぞれ `.gs` ファイルとして貼り
付けます（全 `.gs` は同一グローバルスコープで連結される前提です。読み
込み順の依存はありません）。

## 使い方 / Usage

```javascript
var client = Tokuly.createClient({
  baseUrl: 'https://api.tokuly.example',
  accessToken: PropertiesService.getScriptProperties().getProperty('TOKULY_ACCESS_TOKEN'),
  clientPlatform: 'gas/1.0',       // 任意: x-tokuly-client ヘッダ
  // headers: { 'x-custom': 'yes' } // 任意: 追加ヘッダ
});

// 生成済みサービスラッパー（PascalCase / camelCase の両名で呼べます）
var auth = client.service('tokuly.identity.v1.AuthService');
var caps = auth.getAuthCapabilities({});           // GAS では同期的
var signIn = auth.signIn({ identifier: 'alice', password: 'secret', addAccount: false });

// 低レベル呼び出し（全 RPC が対象）
var space = client.call('tokuly.spaces.v1.SpaceService', 'UpdateSpace', {
  spaceId: 'space-1',
  title: '勉強会',
  tags: ['study', 'friends'],
  audience: 'SPACE_AUDIENCE_FRIENDS',
  scheduledAt: '2026-12-01T10:00:00Z',
});

// server-streaming（バッファ収集）
var locations = client.collect('tokuly.geo.v1.LocationService', 'WatchFriendLocations', {});
var count = client.forEach('tokuly.geo.v1.LocationService', 'WatchFriendLocations', {},
  function (message) { Logger.log(JSON.stringify(message)); });

try {
  client.call('tokuly.identity.v1.AuthService', 'CheckHandle', { handle: 'taken' });
} catch (e) {
  // TokulyError: e.httpStatus / e.code / e.message / e.details /
  //              e.headers / e.reason (x-tokuly-error) / e.rawBody
  Logger.log(e.httpStatus + ' ' + e.code + ' ' + e.reason);
}
```

`accessToken` には文字列または `function(): string` を渡せます（GAS では
同期関数に限ります。非同期プロバイダは Node.js 実行時のみ対応）。

## protoJSON の約束 / protoJSON conventions

リクエストは呼び出し側が protoJSON 形式で組み立てます（SDK は変換しません）。

| proto の型 | JSON 表現 | ヘルパー |
| --- | --- | --- |
| フィールド名 | lowerCamelCase（`device_name` → `deviceName`） | — |
| enum | 名前文字列（`PLATFORM_ANDROID`） | — |
| int64/uint64 | 文字列（精度保護） | `Tokuly.int64(3600)` → `'3600'` |
| bytes | base64 文字列 | `Tokuly.base64Encode(bytes)`／`Tokuly.base64Decode(b64)` |
| Timestamp | RFC3339 文字列 | `Tokuly.toTimestamp(new Date(...))` |
| oneof | 設定したメンバだけを含める | — |
| repeated | JSON 配列 | — |

## テスト / Tests

依存なし・認証情報なしで実行できます。`test/mock_server.mjs` が言語非依存
contract ベクター（`sdk/contract/cases.json`）をリプレイします。

```bash
node --test test/contract_test.mjs
node examples/node_quickstart.mjs
```

GAS ソースは `vm` で素朴なスクリプトとして読み込むため（GAS の連結モデル
と同一）、モジュール解決や npm なしでパース・実行できることも検証して
います。

## 再生成 / Regeneration

```bash
node tools/generate.mjs            # generated/ServiceCatalog.gs を再生成
node tools/generate.mjs --check    # 新鮮さの検査（CI 向け）
```

生成元は `sdk/catalog/rpcs.json` のみです（自体はコンパイラ検証済み
descriptor である `sdk/ir` から作られます）`.proto` テキストを直接読む
ことはありません。生成ファイルの先頭に `descriptorSha256` を記録して
います。

`generated/ServiceCatalog.gs`（約 170 KB）はコミットします。GAS には
ビルド手順がなく、`clasp push` は作業ツリーをそのままアップロードする
ため、生成物をその場で作れないからです（エディタ貼り付けも同様）。
TypeScript SDK が生成物をコミットしているのと同じ方針で、CI が再生成
して差分があれば落とすため（`.github/workflows/ci.yml` の
`sdk-google-apps-script` ジョブ）、古いまま黙って残ることはありません。

## 制限事項（Tier 3 として文書化）/ Limitations

- 型なし: message 型は生成しません。フィールド名の typo 等は実行時まで
  検出できません。
- ストリーミングは増分受信しません。`UrlFetchApp` が全体をバッファする
  ため、`collect`／`forEach` は全件受信後の配列／コールバック配信です。
- `timeoutMs` は Node.js（fetch + AbortController）でのみ有効です。GAS
  の `UrlFetchApp` にはタイムアウト設定がないため無視されます。
- キャンセル（AbortSignal）は GAS では未対応で、例外になります。
- token の refresh rotation は行いません。固定文字列か自前の token
  provider を渡してください。
- バイナリ Connect（protobuf バイナリ）は未対応です。GAS での実用性を
  優先し、Connect JSON のみを使います。

## ディレクトリ構成 / Layout

```text
sdk/google-apps-script/
  README.md                  # 英語ドキュメント（正本）
  README.ja.md               # 本書（日本語訳）
  .gitignore                 # .clasp.json（個人の script ID）を除外
  appsscript.json            # GAS マニフェスト (V8)
  .clasp.json.example        # clasp 用設定例
  package.json               # generate/test スクリプトのみ（依存なし）
  src/TokulyCore.gs          # 手書きコア（client/transport/error/envelope）
  generated/ServiceCatalog.gs# 生成: 全サービス／RPC のレジストリ
  tools/generate.mjs         # 生成スクリプト（stdlib のみ）
  examples/Quickstart.gs     # GAS 用サンプル
  examples/node_quickstart.mjs # 実行可能な Node デモ（mock 付き）
  test/mock_server.mjs       # 無依存 contract mock サーバ
  test/contract_test.mjs     # contract/smoke テスト
```

## サードパーティのライセンス / Third-party licences

この SDK にベンダーされたサードパーティコードはありません。コア、
ジェネレータ、mock サーバ、テスト、サンプルはすべて本リポジトリ向けの
手書きで、`generated/ServiceCatalog.gs` もリポジトリ自身の
`sdk/catalog` から生成しています。実行時に使う GAS プラットフォーム
API（`UrlFetchApp`、`PropertiesService`、`Logger`）は Apps Script 環境が
提供するもので、同梱していません。

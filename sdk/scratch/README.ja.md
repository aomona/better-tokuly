# Tokuly Scratch SDK（Tier 3: transport binding）

Scratch 3.0 / TurboWarp 用の Tokuly 拡張機能です。依存ライブラリなしの単一スクリプトで、Connect JSON により `sdk/catalog/rpcs.json` が示す Tokuly API 全体（執筆時点で 123 サービス / 1155 RPC）を呼び出せます。protobuf ランタイムを同梱できない環境のため、型付き SDK ではなく **Tier 3 トランスポート binding** として提供します。

英語ドキュメントは [README.md](README.md) が正本です。

## 対応範囲（サポート tier）

- Tier 3（transport/bindings）。「型付き SDK」ではありません。
- unary RPC：全件呼び出し可能（reporter ブロック経由）。
- server-streaming RPC：全 4 件対応（watch ブロック + hat ブロック、Connect frame を逐次 decode）。
- Connect エラーの `code` / `message` / `details` / HTTP status / response headers / `x-tokuly-error` / 非 JSON ボディを保持します。
- リクエスト/レスポンスボディは protoJSON（lowerCamelCase）の plain object です。generated protobuf 型はありません。

## 必要条件

- 実行時：依存なし。`fetch` のあるランタイム（ブラウザ、TurboWarp、Node 18+）。
- 開発時（生成・テストのみ）：Node 18+。

```bash
node --version  # v18 以上
```

## インストール（Scratch / TurboWarp で使う）

1. ビルドした単一バンドルを拡張機能の URL として指定します：`dist/tokuly.scratch.js`（TurboWarp の「URL から拡張機能を追加」／ unsandboxed extensions）。
2. 複数ファイルで読み込む場合は次の順序で読み込みます：`generated/tokuly_catalog.js` → `src/tokuly_core.js` → `src/tokuly.js`。
3. 認証情報なしで試す場合は、付属のモック（`tests/mock_server.mjs`）を起動し、サーバーを `http://localhost:8080` に設定します。

> 注意：Scratch プロジェクトにトークンを書くと平文で保存・共有されます。個人用トークンの扱いに注意してください。

## ビルド・生成

`generated/` と `dist/` は**ビルド時生成物であり commit しません**。`sdk/catalog/rpcs.json`（`python3 sdk/ir/generate.py` により compiler-validated な `FileDescriptorSet` から生成）から再現可能に派生します。`.proto` の正規表現 parse は一切しません。proto 更新時は `python3 sdk/ir/generate.py` の後に以下を実行します。

```bash
cd sdk/scratch
node tools/generate.mjs   # generated/tokuly_catalog.{json,js}, generated/coverage.json
node tools/build.mjs      # dist/tokuly.scratch.js（単一ファイル拡張）
node tools/generate.mjs --check && node tools/build.mjs --check  # drift 検査
```

`npm test` / `npm run build` は generator を先に実行する（`pretest` / `prepack`）ため、fresh checkout でも生成物なしで動作します。CI は `--check` drift モード＋テストを実行します（`npm run test:ci`）。

## テスト（認証情報不要）

```bash
cd sdk/scratch
npm test                    # 生成 + ビルド + contract/coverage テスト
node examples/node_demo.mjs # モック相手のデモ
```

テストは `sdk/contract/cases.json` の全 10 ベクターをローカル mock で検証します（path、Connect header、bearer token、lowerCamelCase、nested/enum/repeated/int64/bytes/Timestamp/oneof、成功 decode、エラー保持、streaming の data/end/error frame）。coverage テストは現行の `sdk/catalog/rpcs.json` との完全一致（件数、descriptor hash、全メソッドの path/kind/request/response type）と、拡張機能の `getInfo`（全サービスメニュー、全ブロック）を検証します。件数は固定値ではなくカタログとの一致で検証するため、API 拡張でもテストは有効です。

## 例

- `examples/node_demo.mjs`：unary 呼び出し、エラー保持、streaming の実行例。
- `examples/hello.html`：ブラウザから `dist` バンドルを使う最小例。
- `examples/project.json`：拡張機能 `tokuly` を使う最小 Scratch プロジェクト。

## 制約（Tier 3 としての明示事項）

- generated protobuf 型なし：request/response は plain object。enum は文字列、int64 は文字列、bytes は base64、Timestamp は RFC 3339 文字列として protoJSON のまま送受します。
- 深い schema validation なし：JSON object であること・カタログ上の service/method 存在のみ検査します。
- 同時に保持できる stream は拡張機能インスタンスあたり 1 本です。
- 全 RPC に個別 opcode は作りません（汎用ブロック + 生成カタログが idiomatic な表現です）。

## 生成コードの方針

- `generated/tokuly_catalog.{json,js}` と `generated/coverage.json` は `sdk/catalog/rpcs.json` から派生し、`dist/tokuly.scratch.js` は `src/tokuly_core.js`＋生成カタログ＋`src/tokuly.js` の連結です。
- いずれも commit しません。package ビルド時（`prepack`）、テスト前（`pretest`）、CI（`--check` drift モード）で生成します。
- 生成物への手書き修正は行いません。出力はバイト単位で決定的です（service/method をソートし、固定インデントの `JSON.stringify`）。

## 第三者コード

このパッケージに第三者コードのベンダーはありません。`src/` は手書きであり、`generated/` と `dist/` は上記の通り `sdk/catalog` から生成します。実行時依存はゼロで、開発時も Node 標準ライブラリのみを使います。

# Tokuly SDK for Nim（日本語）

> English version: [README.md](README.md). 英語版が正本です。

Tokuly API 用の Nim SDK（Tier 2: 生成型 dynamic client）です。`proto/tokuly` の公開 API に対するクライアントであり、`apps/*` には依存しません。`.proto` テキストの正規表現パースは行わず、コンパイラ検証済みの `sdk/ir/api.json` と `sdk/catalog/rpcs.json` だけから生成します。

## 対応範囲

- 123 services / 1155 RPCs の全件カバレッジ（生成テーブル `TokulyRpcs` で検証）
- unary 1151 件: 同期 `proc` + `async` 版（`Future[JsonNode]`）
- server streaming 4 件（`WatchFriendLocations`, `WatchLiveShare`, `WatchAsset`, `DiscoverNearby`）: collect（一括 `seq`）+ callback（逐次）+ async collect
- Nim に成熟した protobuf ランタイムが存在しないため、Tier 2 方式として request/response は protoJSON の `JsonNode`（lowerCamelCase、int64 は文字列、bytes は base64）で扱います。型付き static 生成ではありません（制約の節を参照）

## 必要条件

- Nim >= 2.0.0（開発は 2.4.2 で検証、`choosenim` 推奨）
- 標準ライブラリのみに依存（`httpclient`, `asyncdispatch`, `json` 等）。nimble パッケージ依存なし
- HTTPS エンドポイントを使う場合は `-d:ssl` 付きでコンパイル（OpenSSL が必要）
- テスト・生成スクリプトは追加依存なし（生成は Python 3 標準ライブラリのみ使用）

## インストール

```bash
curl https://nim-lang.org/choosenim/init.sh -sSf | sh
export PATH=$HOME/.nimble/bin:$PATH

cd sdk/nim
nimble install   # またはそのまま `import tokuly`（src/ を path に追加）
```

## 使い方

```nim
import std/json
import tokuly

let client = newTokulyClient(
  "https://api.tokuly.example",   # 末尾の `/` は自動で除去
  accessToken = "token-123",      # または tokenProvider = proc(): string = ...
  clientPlatform = "my-app/1.0", # X-Tokuly-Client として送信
  timeoutMs = 30_000,
)

# 生成 service client + 型ではなく protoJSON(JsonNode) の request/response
let caps = client.authService().getAuthCapabilities()
echo caps["capabilities"]["passkeysAvailable"]

let resp = client.authService().signIn(%* {
  "identifier": "alice",
  "password": "secret",
  "client": {"platform": "PLATFORM_ANDROID", "deviceName": "Pixel 10"},
  "addAccount": false,
})

# server streaming（逐次）
client.locationService().watchFriendLocationsStream(%* {}) do (msg: JsonNode):
  echo msg["location"]["userId"]

# async 版
import std/asyncdispatch
let caps2 = waitFor client.authService().getAuthCapabilitiesAsync()

# 低レベル escape hatch（service/method 名指定）
let caps3 = client.call("tokuly.identity.v1.AuthService",
  "GetAuthCapabilities", %* {})
```

エラーは必ず例外 `TokulyError` になります（戻り値の error ではありません）。HTTP status、Connect の `code`/`message`/`details`、response header、`x-tokuly-error` の reason、非 JSON ボディの raw text を保持します。

## ビルド / テスト / 例

```bash
cd sdk/nim
nimble test            # オフライン contract テスト（認証情報不要）
nim c examples/basic.nim   # 例のコンパイル確認
python3 tools/generate_services.py  # 生成物の再生成 (nimble generate)
```

テストは in-process mock（`std/asynchttpserver`）を立て、`sdk/contract/cases.json` の 10 ベクターを本物の Connect framing で再生します。カバレッジテストは `sdk/catalog/rpcs.json` と突き合わせて全 RPC の path/kind/requestType/responseType を検証します（数千件の assertion）。スキーマテストは `sdk/ir/api.json` と vendored message 数を突き合わせます。

## サポート tier と制約

- **Tier 2（generated dynamic SDK）** です。Nim 用の保守された protobuf generator/runtime が存在しないため、静的型付き message は提供しません（`any`/untyped object の素通しではなく、descriptor 由来の field table による opt-in validation を備えた dynamic client です）。
- `TokulyClient(validateRequests = true)` または呼び出し毎の `validate = true` で、vendored schema（`src/tokuly/schema_data.json`、`sdk/ir/api.json` から生成・`staticRead` で埋め込み）による request validation が有効になります。未知フィールド・型不一致・不正 base64・未知 enum 名を `TokulyValidationError` で報告します。未知 message は将来の descriptor でも失敗しないよう検証を skip します。
- Transport は Connect **JSON** のみです（Connect binary/proto には未対応）。streaming は HTTP ボディを stdlib が buffer した上で envelope を incremental に decode します（巨大ストリームの一括保持が気になる場合は callback 版を使ってください）。
- 各 RPC は新規コネクションで `Connection: close` を送ります（client 側コネクションプールなし）。`AsyncHttpClient` に timeout がない stdlib 仕様上、async 呼び出しには timeout が適用されません。client/bidi streaming は現 API に存在しないため未実装です（`kind` が増えたら `services.nim` の生成拡張が必要です）。

## 生成コード

`src/tokuly/services.nim`（123 service clients + 1155 wrappers + `TokulyRpcs` カタログ）と `src/tokuly/schema_data.json`（slim schema: 3008 messages、244 enums）は commit 済みです。再現可能な stdlib のみの generator で生成します：

```bash
cd sdk/nim
python3 tools/generate_services.py   # == nimble generate
```

generator は `sdk/catalog/rpcs.json` と `sdk/ir/api.json` のみを読み、descriptor SHA-256 と service/RPC 数を assert してから 2 ファイルを書き換えます。再実行は冪等です（hash が一致すれば byte-identical）。

生成物の commit は TypeScript SDK（`sdk/typescript/src/gen`、約 4 MB）にならった意図的な選択です（Nim は合計約 1.9 MB）：

- diff としてレビュー可能なサイズ、
- 追加 fetch なしで `nimble test` が offline 動作する（`staticRead` で schema を埋め込み）、
- CI が両ファイルを再生成し、差分があれば fail します（`.github/workflows/ci.yml` の `sdk-nim` job）。

## サードパーティコード

vendored なサードパーティコードはありません。ランタイムは Nim 標準ライブラリのみに依存し、generator は Python 3 標準ライブラリのみを使用します。commit 済みの `services.nim` / `schema_data.json` はリポジトリ内ソース（`sdk/ir`、`sdk/catalog`、元は `proto/`）から生成されるため、外部帰属表示は不要です。SDK 自体は MIT ライセンスです（リポジトリの `LICENSE` を参照）。

## レイアウト

```text
sdk/nim/
  tokuly.nimble            # package + `nimble test` / `nimble generate`
  README.md                # 英語版（正本）
  README.ja.md             # このファイル（日本語訳）
  src/tokuly.nim           # re-export
  src/tokuly/client.nim    # 設定 + unary/streaming transport（sync/async）
  src/tokuly/connect.nim   # Connect framing・error parse
  src/tokuly/errors.nim    # TokulyError / TokulyValidationError
  src/tokuly/schema.nim    # descriptor 駆動 validation
  src/tokuly/services.nim  # 生成: 123 service clients + 1155 wrappers + RpcInfo
  src/tokuly/schema_data.json  # 生成: slim schema（staticRead で埋め込み）
  tools/generate_services.py   # 再生成スクリプト（stdlib のみ）
  tests/test_contract.nim  # オフライン contract テスト
  examples/basic.nim       # 最小サンプル
```

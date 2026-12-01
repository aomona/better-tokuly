# Tokuly R SDK（日本語）

Tokuly 公開 API のための R クライアントです。`proto/tokuly` に対するクライアントであり、`apps/*` には依存しません。英語のドキュメントは [README.md](README.md) が正本です。

- API 表面全体を生成コードでカバーします。手書きの抜粋ではありません。`sdk/catalog/rpcs.json` にあるすべての service / RPC にレジストリエントリと service ラッパーコンストラクタが生成されます（現在 123 service / 1155 RPC）。
- リクエストは Connect JSON（`POST {baseUrl}/{service}/{Method}`）で送ります。
- `sdk/ir/api.json` + `sdk/catalog/rpcs.json`（protobuf `FileDescriptorSet` 由来）から生成したメタデータで、リクエスト body を descriptor 駆動で検証・変換します（lowerCamelCase / enum 名 / int64 文字列 / bytes base64 / Timestamp RFC3339 / oneof）。
- unary と server streaming の両方に対応します。stream は行単位に incremental に decode し、`on_message` コールバックで逐次受け取れます。
- 失敗は `tokuly_error` コンディションとして送出され、HTTP status / Connect `code`・`message`・`details` / response header / `x-tokuly-error` の reason / 非 JSON body の raw text を保持します。

サポート tier: **Tier 2 (generated dynamic SDK)**。R には maintained な protobuf binary runtime が標準でないため、Connect binary ではなく Connect JSON を使います。型付き binary を使う場合は `RProtoBuf` と記述子が必要で、本 SDK の範囲外です（詳細は「制約」）。

## インストール

```r
# 依存: jsonlite（必須）、httr2 または httr（実通信時）、testthat（テスト時）
install.packages(c("jsonlite", "httr2", "testthat"))

# checkout からインストール（生成物の入力を更新した場合は先に tools/generate.py を実行）
# R CMD INSTALL sdk/r
```

## 使い方

```r
library(tokuly)

client <- tokuly_client(
  base_url = "https://api.tokuly.example",
  access_token = Sys.getenv("TOKULY_ACCESS_TOKEN"),  # または function() ...
  client_platform = "my-r-app"
)

# 生成済み service wrapper（service ごとに 1 コンストラクタ）
auth <- identity_auth_service(client)
caps <- auth$get_auth_capabilities(list())

# 任意の RPC を直接呼ぶ escape hatch
resp <- tokuly_call(client, "tokuly.identity.v1.AuthService", "CheckHandle",
  body = list(handle = "alice"))  # snake_case / lowerCamelCase の両方OK

# server streaming
locations <- geo_location_service(client)
frames <- locations$watch_friend_locations(list(), on_message = function(m) {
  cat("frame:", m$location$userId, "\n")
})

# エラー
err <- tryCatch(auth$check_handle(list(handle = "rate-limited")),
  error = function(e) e)
if (is_tokuly_error(err)) {
  tokuly_status(err)  # HTTP status
  tokuly_code(err)    # "resource_exhausted" など
  tokuly_reason(err)  # x-tokuly-error の reason
  tokuly_details(err) # Connect details
}
```

`tokuly_services()` で全 service 一覧、`tokuly_service_methods("tokuly.identity.v1.AuthService")` で RPC 一覧が見られます。オフラインで動く end-to-end デモは `examples/basic.R` を参照してください。

## ビルド / テスト / 再生成

```bash
cd sdk/r
python3 tools/generate.py   # sdk/ir + sdk/catalog から再生成（stdlib のみ）
python3 tools/smoke_test.py # R 不要の構造/網羅性チェック
mkdir -p .Rlib
R CMD INSTALL -l .Rlib .
R_LIBS="$PWD/.Rlib" Rscript -e 'library(tokuly); testthat::test_dir("tests/testthat")'
R_LIBS="$PWD/.Rlib" Rscript examples/basic.R
```

testthat スイートは注入した mock transport により実ネットワーク・認証情報なしで動きます。contract テスト（`tests/testthat/test-contract.R`）は `sdk/contract/cases.json` の言語非依存 vector を再生し、coverage テスト（`tests/testthat/test-coverage.R`）はレジストリの全 RPC を service オブジェクト経由で呼び、`sdk/catalog/rpcs.json` とエントリ単位で突合します。

`proto/` 更新時は `python3 sdk/ir/generate.py` で IR/catalog を更新してから上記を実行し、`TOKULY_DESCRIPTOR_SHA` と差分を確認してください。

## 生成コードのポリシー

以下はジェネレータの出力であり、手編集しません。

- `R/generated_services.R` — service/method レジストリ + service ごとのクライアントコンストラクタ
- `inst/tokuly/ir.json` — 実行時の protoJSON 検証用に圧縮した message/enum メタデータ
- `NAMESPACE` — 手書き export + service コンストラクタの生成 `export()`
- `man/<domain>_<service>.Rd` — 生成コンストラクタごとのリファレンスページ

これらは意図的にコミットしています。R はソースツリーからパッケージをインストールするため、`R CMD INSTALL` 時点で `R/` と `NAMESPACE` に生成済みの service 表面が含まれている必要があり、インストール時のコード生成はあえて行いません。ジェネレータは決定的で、clean なツリーで `python3 tools/generate.py` を実行しても差分は出ません。CI は再生成して差分があれば失敗します（`.github/workflows/sdk-r.yml`）。

## サードパーティコードとライセンス

本パッケージはサードパーティコードを vendoring していません。依存はすべて CRAN 由来です。

- [jsonlite](https://cran.r-project.org/package=jsonlite)（MIT）— 必須。JSON エンコード/デコードと base64
- [httr2](https://cran.r-project.org/package=httr2)（MIT）— 推奨 HTTP トランスポート
- [httr](https://cran.r-project.org/package=httr)（MIT）— httr2 がない場合のフォールバック
- [testthat](https://cran.r-project.org/package=testthat)（MIT）— テストのみ（Suggests）

パッケージ自体は MIT ライセンスです。[LICENSE](LICENSE) を参照してください。

## 対応範囲・制約（サポート tier: Tier 2）

- 全 RPC（unary / server streaming）を service オブジェクト経由で呼べます。
- `access_token` は固定文字列または provider 関数です。refresh/rotation は SDK の範囲外です。
- `timeout`（秒）を設定できます。stream の cancel はコールバックからの脱出（`stop`/`break` 的な制御）で行います。
- Connect binary（`application/proto` / `application/connect+proto`）の encode/decode はしません。binary frame を受け取った場合は JSON プロトコルを使うよう明示的にエラーにします。`RProtoBuf` を使う binary 対応は将来の拡張余地として残しています。
- R に maintained な protobuf codegen がないため、request/response は型付き S4/R6 クラスではなく descriptor 検証済みの named list です（Tier 2 として README に明示する例外）。
- `google.protobuf.Timestamp` は `POSIXct` / RFC3339 文字列を受け付け、RFC3339（`Z`）で送ります。現在の RPC 表面が参照する well-known type はこれだけです。

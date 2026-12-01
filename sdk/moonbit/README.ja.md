# Tokuly MoonBit SDK（日本語）

Tokuly API の MoonBit SDK です。`proto/tokuly` に対する Connect RPC クライアントとして実装されています。
`sdk/ir/api.json` と `sdk/catalog/rpcs.json`（どちらも protobuf コンパイラが出力した `FileDescriptorSet`
由来）から生成した descriptor 駆動の dynamic クライアントであり、MoonBit に実用的な protobuf
ランタイムが存在しないため **Tier 2 (generated dynamic SDK)** として位置付けています。

英語版ドキュメントは [README.md](README.md) を参照してください（リポジトリの正本は英語です）。

## 対応範囲

- 全 **123 services / 1156 RPCs** をカバーします（unary 1152 件 + server-streaming 4 件）。
  `tools/gen_moonbit.py` がすべての非同期ラッパー関数を生成します。
- リクエスト/レスポンスは protoJSON の lowerCamelCase ドキュメントです。送信前に descriptor
  由来のテーブルで検証します（unknown field の拒否、scalar/enum/int64-string/bytes-base64/
  Timestamp/oneof 相互排他の検査）。
- Unary は `Client::call`、server-streaming は `Client::call_stream` → `StreamReader::next_message`
  で、Connect envelope を増分デコードします（完了までバッファリングしません）。
- エラーは `SdkError::Api(TokulyError)` として送出され、HTTP status・Connect `code`/`message`/
  `details`・response metadata・`x-tokuly-error` の reason・非 JSON body の raw text をすべて保持します。

## 必要条件

- MoonBit toolchain（`moon`）— 動作確認は `moon 0.1.20261126` です。
  インストール: `curl -fsSL https://cli.moonbitlang.com/install/unix.sh | bash`
- Contract runner と mock server には Python 3（標準ライブラリのみ）を使います。

外部パッケージ依存はありません（MoonBit 標準の `core` のみ）。

## インストール

```sh
cd sdk/moonbit
python3 tools/gen_moonbit.py   # IR/catalog から gen_*.mbt を生成（ビルド時生成物）
moon check                     # 依存解決と型検査（ネットワーク不要、初回は core の取得のみ）
```

## 使い方

```moonbit
let client = @tokulysdk.Client::new(@tokulysdk.ClientOptions::{
  base_url: "https://api.tokuly.example",
  access_token: Some("tokuly-access-token"),
  token_provider: None,           // または動的に取るクロージャ
  client_platform: Some("my-moon-app"),
  timeout_ms: None,               // connect-timeout-ms ヘッダとして送出
  extra_headers: Map([]),
  validate_requests: true,
})

// 生成ラッパー（生成される per-RPC 関数のひとつ）
let caps = @tokulysdk.identity_v1_auth_service_get_auth_capabilities(
  client,
  @json.Json::object(Map([])),
)

// 任意の RPC（escape hatch）
let resp = client.call(
  "tokuly.search.v1.SearchService",
  "Search",
  must_parse("{\"query\":\"tokuly\"}"),
)

// server-streaming（増分デコード）
let reader = client.call_stream(
  "tokuly.geo.v1.LocationService",
  "WatchFriendLocations",
  @json.Json::object(Map([])),
)
while reader.next_message() is Some(msg) {
  println(msg.stringify())
}
```

エラー処理:

```moonbit
try {
  client.call(svc, method_name, body) |> ignore
} catch {
  @tokulysdk.SdkError::Api(api) => {
    // api.http_status / api.code / api.message / api.details /
    // api.reason (x-tokuly-error) / api.raw_body / api.headers
    eprintln(api.describe())
  }
  @tokulysdk.SdkError::Transport(msg) => eprintln("transport: \{msg}")
  @tokulysdk.SdkError::Validation(msg) => eprintln("request: \{msg}")
  _ => eprintln("unexpected failure")
}
```

最小例は `examples/basic/main.mbt` を参照してください（mock に対して実行できます）。

## ビルド・テスト

```sh
cd sdk/moonbit
python3 tools/gen_moonbit.py   # moon コマンドの前に必須（gen_*.mbt はコミットしません）

moon check                      # 型検査（警告ゼロを維持）
moon test                       # MoonBit ユニットテスト 24 件（wasm）
moon test --target native       # 同上（native）
moon build --target native cmd/tokuly examples/basic

python3 tests/mock_server.py 18098 &   # contract 用 mock（stdlib のみ）
TOKULY_BASE_URL=http://127.0.0.1:18098 moon run examples/basic

python3 tests/contract_runner.py  # E2E: CLI 実バイナリ駆動で 10 vector + coverage + 再現性
```

`tests/contract_runner.py` は `sdk/contract/cases.json` の 10 vector すべてを、
実際にビルドした MoonBit バイナリで検証します。外部の Tokuly 認証情報は不要です。

再生成（proto 更新時）:

```sh
python3 ../../ir/generate.py   # IR/catalog を descriptor から再生成
python3 tools/gen_moonbit.py   # sdk/moonbit/gen_*.mbt を再生成（末尾で moon fmt を実行）
```

生成の再現性は contract runner が自動検査します（regen 前後の全ファイルハッシュ比較）。

## 生成物ポリシー

- `gen_*.mbt` はビルド時生成物でありコミットしません。`tools/gen_moonbit.py` が
  `sdk/ir/api.json` + `sdk/catalog/rpcs.json` から生成します。コミットするのは生成器と
  手書きソース（`client.mbt`、`connect.mbt`、`validate.mbt`、`error.mbt`、`catalog.mbt`、
  `json_util.mbt`、`cmd/`、`examples/`、` *_test.mbt`）および stdlib のみのテスト
  ハーネス（`tests/`）だけです。
- `.gitignore` は `_build/`、`pkg.generated.mbti`（toolchain の出力）、`gen_*.mbt` を除外します。
- 生成は再現可能です。詳細は英語版 [README.md](README.md) の "Generated-output policy" を参照してください。

## サポート範囲と制限

- **Tier 2** です。Typed な protobuf struct は提供しません（MoonBit に保守された protobuf
  generator/runtime が存在しないため）。全 RPC を descriptor ベースの動的ラッパーで提供する
  Tier 2 としては完全なカバレッジです。
- Well-known 型は `google.protobuf.Timestamp` のみ使用されており、RFC 3339 文字列として検証します。
  `Struct`/`Any`/`FieldMask` 等は Tokuly API に存在しません。
- Client-streaming / bidi-streaming RPC は現状存在しません（将来 IR の `kind` 拡張で対応）。
- `timeout_ms` は `connect-timeout-ms` ヘッダとして送出します（サーバ側強制）。クライアント側の
  打ち切りは MoonBit の構造化並行処理（`@async.with_timeout` 等）でラップしてください。
- Token refresh rotation は行いません（固定 token または `token_provider`）。
- `Int` はツールチェーンの canonicalize により生成コード・整形後コードでは `Int32` と表記
  されます（このツールチェーンでは同一型です）。

## 構成

```text
sdk/moonbit/
  moon.mod moon.pkg        モジュール定義（tokuly/tokulysdk, MIT, 0.1.0）
  client.mbt              Client/ClientOptions/StreamReader（unary + streaming）
  connect.mbt             Connect ヘッダ/envelope/end-frame/エラー変換
  catalog.mbt             RpcInfo/RpcKind + 検索・命名ユーティリティ
  validate.mbt            descriptor 駆動バリデータ
  error.mbt               TokulyError/SdkError/ConnectCode
  json_util.mbt           Json アクセサ
  tools/gen_moonbit.py    生成器（入力は IR/catalog のみ、.proto 直読なし）
  gen_*.mbt               ビルド時生成物（コミット対象外：123 services / 1156 wrappers + 全 message・enum 表）
  cmd/tokuly/             CLI（contract runner が駆動する実バイナリ）
  examples/basic/         最小実行例
  tests/                  mock_server.py + contract_runner.py（stdlib のみ）
  README.md               英語ドキュメント（正本）
  README.ja.md            このファイル
```

## ライセンス

- この SDK は MIT ライセンスです（`moon.mod` およびリポジトリの `LICENSE` を参照）。
- ベンダードされたサードパーティコードはありません。実行時依存は MoonBit 標準の `core`
  ライブラリのみであり、追加のライセンス表記は不要です。

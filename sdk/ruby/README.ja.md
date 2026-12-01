# Tokuly Ruby SDK（日本語）

Tokuly API のための Tier 1 型付き Ruby クライアントです。`proto/tokuly` 由来のコンパイラ検証済み descriptor set（`sdk/ir/descriptors.bin`）から `google-protobuf` の型付きメッセージクラスを構築し、Connect プロトコル（unary + server-streaming）で通信します。`.proto` テキストの正規表現パースは行いません。

- Services: **123** / RPCs: **1155**（unary 1151 件 + server-streaming 4 件）をすべて生成カバー
- 英語ドキュメントは [README.md](README.md) を参照してください。

## 必要条件

- Ruby >= 3.0（開発環境 3.0.2 で検証）
- `google-protobuf` gem >= 3.24, < 5（3.25.1 と 4.30.2 で検証）
- Transport は標準ライブラリのみ（`net/http`）。テストは `minitest` + `webrick`（標準添付）を使用

## インストール

```bash
gem install google-protobuf
```

gemspec から読む場合:

```bash
gem build tokuly.gemspec
gem install ./tokuly-0.1.0.gem
```

開発用（bundler 不要）:

```bash
gem install google-protobuf rake minitest
rake test
```

## 使い方

```ruby
require "tokuly"

client = Tokuly::Client.new(
  base_url: "https://api.tokuly.example",
  access_token: ENV["TOKULY_ACCESS_TOKEN"], # または -> { refresher.call }
  client_platform: "my-app/1.2.3",          # x-tokuly-client ヘッダ
  timeout: 30,                               # read timeout（秒）
  use_binary_format: true                    # false で Connect JSON (protoJSON)
)

# 型付き service client
auth = client.service("tokuly.identity.v1.AuthService")
res = auth.sign_in(
  identifier: "alice",
  password: "secret",
  client: { platform: :PLATFORM_ANDROID, device_name: "Pixel 10" }
)
puts res.access_token        # 型付きレスポンス
puts res.session_id

# Hash（snake_case / lowerCamelCase どちらも可）や生成済みメッセージも可
auth.get_auth_capabilities({})
client.call("tokuly.identity.v1.AuthService", "GetAuthCapabilities", {})

# Server streaming: Enumerator（逐次デコード）
client.service("tokuly.geo.v1.LocationService")
      .watch_friend_locations({})
      .each { |msg| puts msg.location.user_id }

# 抜けるときは block 形を推奨
svc.watch_friend_locations({}) { |msg| break if msg.location.user_id == "user-1" }
```

### エラー

Connect エラーは例外として送出され、wire 情報が保持されます:

```ruby
begin
  auth.check_handle(handle: "taken")
rescue Tokuly::ConnectError => e
  e.http_status # => 429
  e.code        # => "resource_exhausted" (Connect code, snake_case)
  e.message     # => raw server message
  e.details     # => Array of Hash (e.g. google.protobuf.StringValue)
  e.headers     # => 小文字化した response headers
  e.reason      # => x-tokuly-error の値
  e.raw_body    # => 非 JSON gateway 応答の生 body
  e.to_s        # => "message (http_status=..., code=..., reason=...)"
end
```

`Tokuly::TransportError` は接続・タイムアウト失敗用です（`cause` に元の例外）。

### フィールド規則

- リクエストは `型付きメッセージ | Hash | キーワード引数`。Hash キーは snake_case / lowerCamelCase の両対応（ネスト含む）
- enum は `Symbol`/`String`/`Integer`、int64 は `Integer`（送受信とも protoJSON 文字列表現に適合）、bytes はバイナリ String、Timestamp は `Time`/`DateTime`/`Integer`/`String`(RFC3339)/`Timestamp` を受付
- 値の検証・oneof・デフォルトは protobuf schema に従います

### Binary / JSON

- 既定は Connect binary（`application/proto`、streaming は `application/connect+proto`）
- `use_binary_format: false` で Connect JSON（lowerCamelCase の protoJSON）

## テスト

実認証情報は不要です。`sdk/contract/cases.json` の全 10 ベクターを、binary モードと JSON モードの両方でインポセス mock（`test/support/contract_mock.rb`、正規の Connect framing を話します）に対して実行します。

```bash
rake test
# または:
ruby -Ilib -Itest test/contract_test.rb
ruby -Ilib -Itest test/coverage_test.rb   # 123 services / 1155 RPCs の完全性
ruby -Ilib -Itest test/transport_test.rb  # envelope / error / coercion の unit test
```

## 例

```bash
ruby -Ilib examples/basic.rb   # mock に対して unary + streaming + error を実演
```

## 再生成

`lib/tokuly/generated/` 以下の生成コードは commit 対象で、手書き修正を入れません。CI（`.github/workflows/ci.yml` の `SDK: Ruby` ジョブ）が再生成して差分があれば失敗します。proto 更新時は次の順で再生成します。

```bash
python3 ../ir/generate.py          # まず IR/catalog を再生成（buf が必要）
ruby codegen/generate.rb           # lib/tokuly/generated/ を再生成
rake test                          # contract + coverage + transport テスト
```

`codegen/generate.rb` は `sdk/catalog/rpcs.json` のみを読み（`.proto` 非依存）、service 別ファイル 123 件 + `services_registry.rb` + `metadata.rb` を出力し、`sdk/ir/descriptors.bin` を sha256 検証の上で vendoring します。再実行は byte-identical です。

サイズ注記: `lib/tokuly/generated/` は約 1.6 MB（123 service ファイル + 約 630 KB の descriptor set）です。SDK の実行時サーフェスであるため意図的に commit しており、ドリフトは TypeScript SDK（`sdk/typescript/src/gen`）と同様に CI でガードしています。

## サポート範囲と制約

- **Tier 1（typed）**: `google-protobuf` の実メッセージクラス + 型付き service client + unary/streaming + Connect binary/JSON。
- 同期（blocking）I/O のみ。async/eventmachine 対応は含みません。Streaming はチャンク到着ごとに逐次デコードします（完了まで buffer しません）。
- Client-streaming / bidi-streaming は現行 proto（4 件とも server-streaming）に存在しないため未実装。将来 IR の `kind` 拡張に追従します。
- 初回ロード時に約 3000 のメッセージクラスを具体化します（生成済み `_pb.rb` と同等、1 回限り・高速）。`generated_pool` を共有するため、`grpc` gem 等と同居させる場合は先に require した側の登録が優先されます。
- `message`/`headers`/`timeout` という名前の proto フィールドは現在存在しないため、per-call オプション（`headers:`/`timeout:`）との衝突はありません。将来追加された場合は Hash/メッセージ形式を使ってください。

## サードパーティライセンス

この SDK にサードパーティコードの vendoring はありません。`lib/tokuly/generated/descriptors.bin` は本リポジトリの `proto/` 定義から `sdk/ir` 経由で生成したものです。

ランタイム・開発依存（RubyGems から導入、vendoring なし）:

- `google-protobuf` — BSD-3-Clause
- `minitest`（開発/テストのみ） — MIT
- `rake`（開発/テストのみ） — MIT

SDK 自体は MIT ライセンスです（リポジトリの `LICENSE` を参照）。

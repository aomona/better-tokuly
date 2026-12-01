# Tokuly SDK for Elixir（日本語）

Tokuly API の Elixir 向け SDK です。Connect プロトコル（JSON）で Tokuly API 全面
（123 サービス / 1156 RPC）を呼び出せます。Hex 依存はゼロで、Erlang/OTP 標準ライブラリ
（`:inets`/`:httpc`、`:ssl`、`:crypto`）のみで動作します。

> 英語のドキュメント（正本）は [README.md](README.md) にあります。

## サポート tier

**Tier 2（generated dynamic SDK）** です。Elixir 向けの maintained な protobuf
コード生成ランタイムが事実上ないため、static な typed struct ではなく
**descriptor 駆動の動的 SDK** として実装しています。

- 全 1156 RPC の wrapper は `sdk/catalog/rpcs.json` から生成します（手書きの抜粋なし）。
- メッセージは protoJSON の `lowerCamelCase` キーを持つ **plain map** です。
  `snake_case` の atom/string キーは `sdk/ir/api.json` 由来の descriptor
  （`Tokuly.Descriptors`）で自動正規化されます。
- `int64`/`uint64`（10進文字列化）、`bytes`（base64）、`google.protobuf.Timestamp`
  （`DateTime` からの RFC 3339 化）、enum、repeated、map、oneof（複数設定はエラー）を
  descriptor に従って処理します。
- 型付き struct が必要な場合は `protobuf`（elixir-protobuf）等の生成コードと
  本 SDK の transport を組み合わせてください。

## 必要条件

- Elixir `~> 1.12`（動作確認: Elixir 1.17.3 / OTP 27）
- Hex パッケージ依存なし（`mix deps.get` は何も取得しません）

## インストール

```elixir
# mix.exs（Hex 公開後はバージョン指定に置き換え）
def deps do
  [{:tokuly, path: "../sdk/elixir"}]
end
```

```bash
mix deps.get
mix compile
```

## 使い方

```elixir
client = Tokuly.new(
  base_url: "https://api.tokuly.example",
  access_token: "tokuly-token",          # 文字列 or 0-arity fun（都度解決）
  client_platform: "my-app/1.0",         # x-tokuly-client として送信
  timeout_ms: 30_000
)

# Unary RPC（service 別モジュール）
alias Tokuly.Services.Identity.V1.AuthService
{:ok, caps} = AuthService.get_auth_capabilities(client, %{})
# => %{"capabilities" => %{"passkeysAvailable" => true}}

# snake_case の atom も OK（protoJSON lowerCamelCase に正規化される）
{:ok, resp} = AuthService.sign_in(client, %{
  identifier: "alice",
  password: "secret",
  client: %{platform: "PLATFORM_ANDROID", device_name: "Pixel 10"},
  add_account: false
})

# 汎用呼び出し（service 名・method 名の文字列指定も可）
{:ok, resp} = Tokuly.call(client, "tokuly.identity.v1.AuthService", "CheckHandle", %{handle: "alice"})
{:ok, resp} = Tokuly.call(client, AuthService, :check_handle, %{handle: "alice"})

# Bang 版（失敗時は Tokuly.Error を raise）
caps = AuthService.get_auth_capabilities!(client, %{})
```

### Server streaming

```elixir
alias Tokuly.Services.Geo.V1.LocationService

{:ok, locations} = LocationService.watch_friend_locations(client, %{})

# 遅延 Enumerable（frame 単位で incremental に decode）
Enum.each(locations, &IO.inspect/1)

# end frame の error は列挙時に Tokuly.Error として raise される
```

### エラー

```elixir
case AuthService.check_handle(client, %{handle: "rate-limited"}) do
  {:ok, response} -> response
  {:error, %Tokuly.Error{} = error} ->
    error.http_status  # HTTP ステータス
    error.code         # Connect の code（例 "resource_exhausted"）
    error.message      # Connect の message
    error.details      # Connect の details（map のリスト）
    error.headers      # レスポンス header
    error.reason       # x-tokuly-error の machine-readable reason
    error.raw_body     # 非 JSON ボディの raw text
end
```

### Transport の差し替え

`:http_adapter` に `(request -> {:ok, response} | {:error, reason})` 関数を
渡せます。テストのモック、プロキシ、Finch/Mint ベースの真の incremental
streaming などに使います。

```elixir
client = Tokuly.new(base_url: url, http_adapter: fn request ->
  {:ok, %{status: 200, headers: [{"content-type", "application/json"}], body: "{}"}}
end)
```

## ビルド・テスト・再生成

```bash
mix compile
mix test                                   # 依存なし・認証情報なしで実行可
mix run examples/get_auth_capabilities.exs # サンプル（stub 内蔵）
mix run examples/watch_friend_locations.exs

mix tokuly.generate          # sdk/catalog + sdk/ir から再生成
mix tokuly.generate --check  # drift 検査（CI 用）
mix format --check-formatted # フォーマット検査
```

## 生成コードの方針

`lib/tokuly/generated/`（`Tokuly.Catalog`、`Tokuly.Descriptors`、
service ごとの `Tokuly.Services.*` モジュール）は、パッケージのビルド時生成ではなく
コミットしています。

- Hex 公開パッケージは自己完結でなければなりません。インストール時には
  モノレポの `sdk/catalog` / `sdk/ir` が存在しないため、
  `mix deps.get` 時の生成はできません。
- 出力は完全に再現可能です。`mix tokuly.generate` は
  `sdk/catalog/rpcs.json` と `sdk/ir/api.json`
  （いずれもコンパイラ検証済み `FileDescriptorSet` 由来。`.proto` テキストは読まない）のみを、
  依存ゼロ・pure Elixir の `Tokuly.Generator` で読みます。ネットワークも Hex も不要です。
- CI が最新性を保証します。`mix tokuly.generate --check` は一時ディレクトリに
  再生成して差分があれば失敗します（TypeScript SDK の `src/gen` と同じ drift 検査方針）。

## 対応範囲

- Unary RPC: 1152 件すべて（service 別モジュール + `Tokuly.call/5`）。
- Server-streaming RPC: 4 件すべて（`LocationService.WatchFriendLocations` /
  `WatchLiveShare`、`MediaService.WatchAsset`、`FriendService.DiscoverNearby`）。
  `Tokuly.Client.stream/5` が frame 単位 decode の遅延 `Enumerable` を返します。
- `Tokuly.Catalog`（全 service/RPC metadata）、`Tokuly.Descriptors`
  （3011 message / 245 enum の descriptor）は生成コミット済みです。

## 制限

- Connect **JSON** のみ対応。Connect binary（protobuf wire format）には未対応です。
- デフォルト transport（`:httpc`）は HTTP ボディ全体を一度に受信してから
  frame を decode します（decode 自体は `Stream` で incremental）。
  真の incremental 受信には `:http_adapter` を差し替えてください。
- メッセージは型付き struct ではなく plain map です（Tier 2 の意図的選択）。
- `access_token` の refresh rotation は SDK 外で行い、0-arity fun で渡してください。
- `google.protobuf.Struct` / `Value` 等の WKT は検証せず透過します。
- 最小ランタイムは `~> 1.12` を謳います（長期安定の言語機能のみ使用）。
  実行確認は Elixir 1.17.3 / OTP 27 です。

## 依存・ライセンス

- ランタイムは Hex 依存ゼロ。Erlang/OTP 標準ライブラリのみです。
- ベンダー third-party コードはありません。`Tokuly.Json` コーデックを含む
  `lib/` 配下の全ファイルは本リポジトリのオリジナルコードであり、
  リポジトリの [LICENSE](../../LICENSE)（MIT）が適用されます。

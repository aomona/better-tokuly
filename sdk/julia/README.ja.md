# Tokuly SDK for Julia（日本語）

Tokuly 公開 API 全面（123 service / 1156 RPC）を、Julia らしいパッケージとして提供する Julia 用 SDK です（Tier 2: 生成型 dynamic SDK）。実行時依存は [HTTP.jl](https://github.com/JuliaWeb/HTTP.jl) と [JSON3.jl](https://github.com/quinnj/JSON3.jl) のみです。英語のドキュメントは [README.md](README.md) が正本です。

> **Tier 2 の注意（型なしの言い訳にしません）**: Julia には proto3 の well-known type / protoJSON / Connect に対応した成熟 protobuf ランタイム（`ProtoBuf.jl` は proto2 中心でメンテナンス停滞）がないため、静的生成メッセージ型ではなく **descriptor 駆動の dynamic メッセージ** を採用しています。ただし全 RPC の wrapper・サービス定数・validation・streaming は `sdk/catalog/rpcs.json` / `sdk/ir/api.json` から**生成**しており、手書きの抜粋クライアントではありません。詳細は「サポート範囲と制限」参照。

## インストール / セットアップ

```bash
julia --project=sdk/julia -e 'using Pkg; Pkg.instantiate()'
```

Julia 1.10 以上が必要です（1.10 で開発・検証）。

## 生成ファイルと再現性

`src/Generated.jl`（123 service module・1156 関数、約 1.0 MB）と `src/ir_compact.json`（validation 用 index、約 0.6 MB）は**生成物をコミット**しています。TypeScript SDK の `src/gen` コミットと同じ方針です。理由: Julia パッケージは単体で `using` できる必要があり、インストール時に `sdk/ir` へ到達するコード生成ステップがないこと、そして TypeScript の生成物（4.2 MB）より十分小さいことです。手編集は禁止です。proto 更新時はリポジトリの最新状態から再生成します:

```bash
cd sdk/julia
python3 gen/generate.py
```

`gen/generate.py` が読むのはコンパイラ検証済みの `sdk/catalog/rpcs.json` と `sdk/ir/api.json` のみで、先に両者の descriptor ハッシュ一致を assert します（`.proto` テキストの regex 解析はしません）。CI が generator を再実行して diff を検出したら失敗（`git diff --exit-code -- sdk/julia/src`）するため、コミット済みファイルは常に最新であることが保証されます。

## 使い方

```julia
using Tokuly
using Tokuly.Services: IdentityV1_AuthService as Auth

client = TokulyClient(base_url="https://api.tokuly.example",
                      access_token="tok",            # 文字列 or () -> token
                      client_platform="my-app/1.0", # x-tokuly-client
                      timeout=30.0)

# サービス別クライアント（生成済み・全 RPC）
resp = Auth.check_handle(client, Dict("handle" => "alice"))

# 汎用呼び出し（1156 RPC すべて到達可能）
resp = call(client, "tokuly.identity.v1.AuthService", "CheckHandle",
            Dict("handle" => "alice"))

# Server streaming（incremental。collect も可）
using Tokuly.Services: GeoV1_LocationService as Locations
for msg in Locations.watch_friend_locations(client, Dict())
    println(msg["location"]["userId"])
end
```

リクエスト/レスポンスは protoJSON の `Dict`（lowerCamelCase キー）です。`int64` は `Integer` または文字列、`bytes` は `Vector{UInt8}` または base64 文字列、`Timestamp` は `DateTime` または RFC 3339 文字列、`enum` は `Symbol`/`String`/整数が使え、送信時に wire 形へ変換・検証されます。受信側ヘルパー：`as_int64` / `as_bytes` / `as_time`。

エラーは例外です（`ConnectError`: code・message・details・HTTP status・metadata・`x-tokuly-error` の reason を保持、`GatewayError`: 非 JSON ゲートウェイ応答の status と raw body を保持）。

## 例

```bash
julia --project=sdk/julia sdk/julia/examples/quickstart.jl
```

`TOKULY_BASE_URL` 未設定時は内蔵モックで動きます。実サーバー向けは `TOKULY_BASE_URL`（+ `TOKULY_ACCESS_TOKEN`）を設定してください。

## テスト

認証情報なし・ローカルのみで実行できます：

```bash
julia --project=sdk/julia sdk/julia/test/runtests.jl
```

内容：カバレッジ（123/1156/4 件の server-streaming + descriptor ハッシュ一致）、`sdk/contract/cases.json` の contract 10 ケース相当（unary 成功・headers・lowerCamelCase・nested・enum・repeated・int64・bytes・Timestamp・oneof・Connect エラー・非 JSON エラー・streaming 成功/エラー）、validation（oneof 違反・strict 未知フィールド・不正 enum/bytes/timestamp）、envelope codec の incremental decode、設定系。`test/mock_server.jl` のモックは `sdk/contract/cases.json` の言語非依存 vector に対応しています。

## サポート範囲と制限

- 対象：unary 1152 件 + server streaming 4 件（`LocationService/WatchFriendLocations`・`WatchLiveShare`、`MediaService/WatchAsset`、`FriendService/DiscoverNearby`）= 全 1156 RPC。client/bidi streaming は現行 proto に存在しません（IR の `kind` 拡張で対応予定）。
- Transport は **Connect JSON**（unary: `application/json`、streaming: `application/connect+json`）。Connect binary（proto）は Julia 側ランタイムがないため未対応——サーバーは JSON も受け付けるため機能差はありません。
- メッセージは descriptor 検証つき `Dict`（静的型なし）。`ProtoBuf.jl` が proto3/protoJSON に対応次第、Tier 1 化を検討します。
- `strict_validation=true` で未知フィールドを拒否できます（既定は通過＝フォワード互換優先、ただし型不一致・oneof 違反は常に拒否）。

## ライセンス

この SDK 自体のコードはリポジトリの [LICENSE](../../LICENSE)（MIT）の下で提供されます。サードパーティのコードはベンダリングしていません：`sdk/julia/` 配下はすべてこの SDK のための手書きファイルか、リポジトリ自身の `sdk/catalog` / `sdk/ir` から生成されたファイルです（上記「生成ファイルと再現性」参照）。

実行時依存（Julia レジストリから解決、`Manifest.toml` に固定）：

- [HTTP.jl](https://github.com/JuliaWeb/HTTP.jl) 2.16.0 — MIT License。
- [JSON3.jl](https://github.com/quinnj/JSON3.jl) 1.14.4 — MIT License。

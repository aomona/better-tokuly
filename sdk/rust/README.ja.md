# Tokuly Rust SDK（日本語）

> This is the Japanese translation. The authoritative, English-first
> document is [`README.md`](README.md); if they differ, the English version
> wins.（本ドキュメントは日本語訳です。正本は英語の
> [`README.md`](README.md) であり、差異がある場合は英語版が優先されます。）

Tokuly API のための型付き Rust SDK (Tier 1) です。Connect プロトコル
(unary + server-streaming) で `proto/tokuly` の API 全体
(123 services / 1156 RPCs) を呼び出せます。

- リクエスト/レスポンス型: コンパイラ検証済みの `sdk/ir/descriptors.bin`
  から生成した `prost` メッセージ型 (`gen/tokuly/...`)
- サービスクライアント: 全 RPC の型付き async メソッド (`gen/services.rs`)
- トランスポート: Connect binary が既定、Connect JSON は切替式
- エラー: `TokulyError` に HTTP status / Connect code・message・details /
  レスポンスメタデータ / `x-tokuly-error` / 非 JSON ボディを保持

## 必要条件 / Requirements

- Rust 1.82+ (`cargo --version` で確認; 開発は 1.99 で検証)
- ビルド時の crates.io アクセス (依存クレート取得用)
- 生成コードの再生成にのみ Python 3 + `protobuf` パッケージが必要

## 使い方 / Usage

`Cargo.toml` に追加します (0.x の間は path または git 指定を推奨):

```toml
[dependencies]
tokuly-sdk = { path = "../sdk/rust" }
tokio = { version = "1", features = ["rt-multi-thread", "macros"] }
futures-util = "0.3"
```

```rust
use tokuly::{TokulyClient, gen::tokuly::identity::v1::GetAuthCapabilitiesRequest};

#[tokio::main]
async fn main() -> Result<(), tokuly::TokulyError> {
    let client = TokulyClient::builder("https://api.tokuly.com")
        .access_token("tok_...")            // 固定トークン / static token
        // .access_token_provider(|| std::env::var("TOKULY_TOKEN").ok())
        .client_platform("my-app/1.0")     // x-tokuly-client ヘッダー
        .build()?;

    // Unary RPC (型付き / typed)
    let response = client
        .auth_service()
        .get_auth_capabilities(GetAuthCapabilitiesRequest {})
        .await?;
    println!("{:?}", response.capabilities);

    // Server-streaming RPC (メッセージを逐次受信 / incremental stream)
    let mut stream = client
        .location_service()
        .watch_friend_locations(
            tokuly::gen::tokuly::geo::v1::WatchFriendLocationsRequest {},
        )
        .await?;
    while let Some(message) = futures_util::StreamExt::next(&mut stream).await {
        println!("{:?}", message?); // 最後の Err が end-frame のエラー
    }
    Ok(())
}
```

エラーの扱い:

```rust
match client.auth_service().check_handle(request).await {
    Ok(response) => println!("available: {}", response.available),
    Err(error) => {
        eprintln!("code={} http={:?} reason={:?}",
            error.code, error.http_status, error.tokuly_reason);
        eprintln!("details={:?} raw={:?}", error.details, error.raw_body);
    }
}
```

低レベル API として `call_unary` / `call_streaming` (サービス名・メソッド名指定)
と `call_unary_json` (protoJSON の動的呼び出し) もあります。型付きクライアントを
推奨します。

## ビルド / テスト / 例

```sh
cargo build            # ライブラリのビルド
cargo test             # 単体 + contract テスト (資格情報不要、ローカル完結)
cargo run --example basic  # 最小サンプル (TOKULY_BASE_URL/TOKULY_ACCESS_TOKEN)
cargo clippy --all-targets # Lint (警告ゼロを維持)
cargo fmt --check      # フォーマット検査
```

テストは `sdk/contract/cases.json` の全 10 ベクターを axum 製モックサーバで
検証します: パス、Connect ヘッダー、Bearer トークン、lowerCamelCase、
nested/enum/repeated/int64/bytes/Timestamp/oneof、成功デコード、
code・message・details・reason の保持、非 JSON エラー、ストリームの
data/end/error フレーム。外部の Tokuly 資格情報は不要です。

## サポート tier と制約 / Support tier and limitations

- **Tier 1 (typed protobuf SDK)**: 生成 prost 型 + 型付きサービスクライアント +
  unary/streaming + Connect binary/JSON。`any` ラッパーだけの SDK ではありません。
- 対応 RPC: カタログ 1156 件すべて (unary 1152 + server-streaming 4)。
  現時点で client/bidi streaming RPC は API に存在しません (IR の `kind` 拡張で対応予定)。
- `use_binary_format(false)` で Connect JSON トランスポートに切替可能
  (デバッグ・軽量ランタイム向け)。ストリーミングは `connect+proto` / `connect+json`。
- 自動 refresh-token rotation は行いません。`access_token_provider` で
  呼び出し毎のトークン解決が可能です。
- proto3 の暗黙 presence フィールドは、既定値がワイヤ上で省略されます
  (Connect/proto3 仕様通り)。明示的に既定値を送る必要がある場合は
  `optional` フィールドとして定義されたものを使ってください。
- Rust の予約語と衝突するフィールド名は `r#type` のように raw identifier 化し、
  `self` (`r#self` が使えないため) のみ `self_` に改名しています。ワイヤ互換性に
  影響はありません (JSON 変換は descriptor 駆動です)。
- 未知の Connect code は `ConnectCode::Unrecognized` に原文のまま保持されます。

## 再生成 / Regeneration

生成物 (`src/gen/*.rs`、`src/gen/descriptors.bin`、約 3.5 MB) はコミット済みです
(TypeScript SDK のコミット済み `src/gen` と同じ方針)。正本は
`sdk/ir/descriptors.bin` (コンパイラ検証済み FileDescriptorSet) で、
`sdk/ir/api.json` と `sdk/catalog/rpcs.json` と突合します (同一 descriptor hash)。
proto 更新時は `sdk/rust` から次を実行し、差分と descriptor hash を確認します:

```sh
pip install -r codegen/requirements.txt  # 初回のみ: `protobuf` パッケージをピン留め
python3 codegen/generate.py   # `protobuf` pip パッケージが必要
cargo fmt                      # 生成直後は未整形のためフォーマットする
```

生成器は descriptor hash とカタログ自体の service/RPC 合計
(`sdk/catalog/rpcs.json` から生成時に導出、ハードコードなし) を突合するため、
ドリフトは大きな失敗として検出されます。CI
(`.github/workflows/sdk-rust.yml`) は再生成して差分があれば失敗します。

## サードパーティのコードとライセンス

- 本 SDK はサードパーティのソースをベンダリングしていません。`src/gen`
  は Tokuly 自身の protobuf 定義から生成したもので、外部からのコピーではありません。
- ランタイム/ビルド依存は crates.io から取得し、`Cargo.lock` にピン留めしています
  (直接依存は `Cargo.toml` 参照: `prost`、`prost-types`、`prost-reflect`、
  `reqwest`、`serde`、`serde_json`、`thiserror`、`bytes`、`futures-core`、
  `tokio`、開発用に `axum`、`futures-util`)。いずれも permissive ライセンス
  (MIT / Apache-2.0 / BSD / ISC / Unicode-DFS) です。
- SDK 自体は MIT です。リポジトリの [`LICENSE`](../../LICENSE) を参照してください。

## 関連 / See also

- [`README.md`](README.md) — 正本 (英語)。
- [`codegen/generate.py`](codegen/generate.py) — 生成器。
- [`../contract/cases.json`](../contract/cases.json) — `tests/contract.rs`
  が使用する wire ベクター。

# Tokuly Zig SDK（日本語）

Tokuly API 全体（123 サービス / 1156 RPC）を Zig から呼ぶための SDK です。英語版は [README.md](README.md) が正本です。

## サポート tier と位置づけ

**Tier 2: generated dynamic SDK（型付きではない旨を明記）** です。

- Zig には、メンテナンスされている実用的な protobuf generator / runtime が存在しません（`protobuf-es` や `prost` に相当するものがない）。そのため、メッセージ型を Zig の struct として静的生成せず、**protoJSON ドキュメント（`[]const u8` ⇄ パース済み JSON）** でリクエスト/レスポンスを運びます。
- ただし「型なしラッパーで全 RPC を呼べるだけ」の下書きではありません。`sdk/catalog/rpcs.json`（protobuf `FileDescriptorSet` 由来の compiler-validated なカタログ）から **全 1156 RPC の service/method ラッパー** を生成しており、手書きのサービス名・メソッド名文字列をユーザーが書く必要はありません。service 名・メソッド名・パス・unary/streaming 種別・request/response 型名はすべて生成物として固定されています。
- 将来 Zig 向けの成熟した protobuf 実装が現れた場合は、この SDK の transport/error/stream 層を残したまま、生成メッセージ型に置き換える設計です。

## 必要条件

- Zig 0.15.x（`zig version` で確認。開発・検証は 0.15.2）
- 外部依存なし（stdlib のみ: `std.http.Client`、`std.json`、`std.net`）
- 実 API を叩く場合のみ Bearer token が必要です。テストはローカル mock のみで実行できます。

## install / build / test / example

```bash
cd sdk/zig
zig build            # 静的ライブラリをビルド
zig build test       # 全テスト（ローカル mock server のみ。認証情報不要）
zig build run-basic  # example 実行（引数で base URL を指定可）
python3 tools/generate.py   # 生成コードの再生成（後述）
python3 tests/smoke.py       # Zig 不要のオフライン smoke チェック
```

生成コードの更新（proto 変更時）:

```bash
python3 ../../sdk/ir/generate.py  # 上位で IR/catalog を再生成（repo 共通手順）
python3 tools/generate.py         # src/generated/*.zig を再生成
git diff --stat src/generated/    # 差分を確認（手書き修正は禁止）
```

## 使い方

```zig
const std = @import("std");
const tokuly = @import("tokuly");

var client = try tokuly.TokulyClient.init(allocator, .{
    .base_url = "https://api.tokuly.example",
    .access_token = "tok_...",
    .client_platform = "my-app/1.0 (zig)",
});
defer client.deinit();

// 生成済みラッパー（unary）: サービス名・メソッド名の手書き文字列は不要。
var auth = client.service(tokuly.services.tokuly.identity.v1.AuthService);
var caps = try auth.get_auth_capabilities("{}");
defer caps.deinit();

// 低レベル escape hatch: 任意の service/method を直接呼ぶ。
var doc = try client.callUnary(
    "tokuly.identity.v1.AuthService",
    "GetAuthCapabilities",
    "{}",
);
defer doc.deinit();

// server-streaming: メッセージ到着ごとに逐次 yield（全件 buffer しない）。
var locations = client.service(tokuly.services.tokuly.geo.v1.LocationService);
var stream = try locations.watch_friend_locations("{}");
defer stream.deinit();
while (try stream.next()) |*message| {
    defer message.deinit();
    // message.value: std.json.Value
}
```

トークンは静的文字列（`accessToken`）または同期コールバック（`tokenProvider`、優先）で渡します。初版では refresh token rotation は行いません（他 SDK と同じ）。

## transport / エラー仕様

- unary: `POST {baseUrl}/{service}/{Method}`、`Content-Type: application/json`。
- streaming（4 RPC）: `Content-Type: application/connect+json`、Connect envelope（5byte ヘッダ + payload）を到着順に decode。end-frame の `{"error": {...}}` はエラーとして返します。
- 全 RPC で `connect-protocol-version: 1` を送信。`Authorization: Bearer <token>`、`x-tokuly-client`（設定時のみ）を付与。
- 失敗は `error.TokulyApiError` として返り、`client.lastError()` で次を取得できます。
  - HTTP status、`code` / `message` / `details`（Connect error）、全レスポンスヘッダ、`x-tokuly-error` の reason、非 JSON gateway の raw body。
- Connect binary（`application/proto`）は未対応です。Zig に protobuf runtime がないため JSON のみです。制限事項として明記します。

`sdk/contract/cases.json` の全 10 ベクター（unary、ヘッダ、protoJSON 規約、エラー、streaming 成功/失敗）はローカル mock に対する `src/contract_tests.zig` で検証し、さらに全 RPC を生成パス経由で呼び出す sweep でカバレッジを保証します。

## 生成コードの方針

`src/generated/catalog.zig` と `src/generated/services.zig` はコミットする生成物です。

- 一次情報は `sdk/catalog/rpcs.json`（`sdk/ir/api.json` 経由）で、protobuf `FileDescriptorSet` から `sdk/ir/generate.py` で作られます。`.proto` テキストを直接 parse しません。
- 生成器は `tools/generate.py`（stdlib のみ）で、出力は決定的（catalog 順を保持）なため再生成は byte-identical です。
- `src/generated/` 以下は手書き修正禁止です。必ず `python3 tools/generate.py` で再生成します。
- 鮮度は `python3 tests/smoke.py`（Zig 不要。件数・descriptor SHA・ラッパー有無・再生成の再現性を検査）と CI（再生成して差分があれば失敗。`.github/workflows/sdk-zig.yml`）で保証します。
- 現時点のサイズは合計約 900 KB（123 サービス / 1156 RPC）で、TypeScript SDK の生成物（約 4.2 MB）より小さく、Python を実行せずにビルドできるようコミットしています。

現行の descriptor SHA は `src/generated/catalog.zig` の `descriptor_sha256` に記録され、`src/contract_tests.zig` と `tests/smoke.py` で検証されます。

## 制約・既知の制限

1. **メッセージ型は生成しません**（Tier 2）。リクエストは protoJSON 文字列、レスポンスは `std.json.Value` です。int64 は文字列、bytes は base64、Timestamp は RFC 3339、enum は文字列、oneof は単一メンバという規約は `src/protojson.zig` の helper と contract test で検証しますが、schema による厳密な validation（必須 field の有無など）は行いません。
2. **Connect binary 未対応**（JSON のみ）。
3. **redirect**: unary は `std.http.Client` の既定に従います。streaming では redirect を追いません。
4. **`timeout_ms` は予約項目**です。現行 Zig の `std.http.Client` に timeout 設定がなく、OS 既定に依存します。API 互換のため項目だけ保持しています。
5. クライアント 1 インスタンスは同時 1 call までです。並行利用はインスタンスを分けてください（`lastError` スロット共有のため）。

## ディレクトリ構成

```text
sdk/zig/
  build.zig / build.zig.zon   Zig パッケージ（依存なし）
  tools/generate.py            rpcs.json → src/generated/*.zig（決定的生成）
  src/tokuly.zig               公開 root（再 export）
  src/config.zig               base URL / token / platform
  src/connect.zig              Connect 定数・error 解析・envelope framing
  src/protojson.zig            protoJSON 規約 helper（int64/bytes/enum/Timestamp）
  src/client.zig               std.http.Client ベース transport + Stream
  src/generated/catalog.zig    生成: 123 service / 1156 RPC descriptor
  src/generated/services.zig   生成: 全 RPC ラッパー（nested namespace）
  src/test_server.zig          テスト専用 HTTP/1.1 mock（test 時のみ）
  src/contract_tests.zig       contract test + 全件 sweep
  tests/smoke.py               Zig 不要の coverage/再現性チェック
  examples/basic.zig           unary + streaming の最小例
```

## サードパーティのライセンス

この SDK はサードパーティのコードを vendoring していません。Zig 標準ライブラリのみを使い、生成時にリポジトリ内の `sdk/ir` / `sdk/catalog` / `sdk/contract` を入力として読むだけです。リポジトリ全体は MIT ライセンスです（ルートの `LICENSE` を参照）。

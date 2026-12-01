# Tokuly C++ SDK（日本語）

[English](README.md) が正本です。この文書はその日本語訳です。

Tokuly API 用の依存ゼロな C++17 クライアントです。型付き API は
`sdk/ir/api.json`（protobuf `FileDescriptorSet` から生成された言語非依存
IR）から生成され、**全 123 サービス / 1156 RPC** をカバーします。

- サポートティア: **Tier 1（typed）相当** — 生成されたメッセージ型・型付き
  サービスクライアント・unary + server-streaming。ただしトランスポートは
  Connect **JSON** のみです（バイナリ protobuf は未対応。後述の「制約」を参照）。
- 対応プロトコル: Connect unary（`application/json`）+ Connect streaming
  （`application/connect+json`、エンベロープを逐次デコード）。

## 必要条件

- g++（C++17） / clang++、`make`（または CMake 3.16+）
- python3（ビルド時の `tools/generate.py` と、テスト用モックサーバーのみ）
- 実行時の依存ライブラリなし。`libcurl` は任意（https 用。後述）。

## ビルド

```bash
cd sdk/cpp
make all        # libtokuly.a + tests + examples (build/ 以下)
make check      # unit tests + contract tests（ローカルモック、認証情報不要）
make clean
```

`include/tokuly/generated/` 以下の型付きヘッダは**コミットしません**。
`make` がコンパイル前に `sdk/ir/api.json` + `sdk/catalog/rpcs.json` から
再生成するため、フレッシュな checkout でも常に最新の protobuf
surface と一致します。明示的に再生成する場合は `make generate` を使います。

CMake で使う場合:

```bash
cmake -S . -B build-cmake && cmake --build build-cmake
# https が必要なら: -DTOKULY_USE_CURL=ON (libcurl にリンク)
```

```cmake
add_subdirectory(sdk/cpp)
target_link_libraries(myapp PRIVATE tokuly)
```

CMake ビルドでも生成器がビルドの一部として実行されます
（`tokuly` ターゲットは `tokuly_generate` ステップに依存）。

## 使い方

```cpp
#include "tokuly/tokuly.hpp"
// または必要なドメインだけ: e.g. #include "tokuly/generated/services_identity.hpp"

tokuly::ClientOptions options;
options.base_url = "https://api.tokuly.com";   // 末尾の / は自動で除去
options.access_token = "tokuly-access-token";  // または token_provider
options.client_platform = "myapp/1.0";         // x-tokuly-client ヘッダ
options.timeout_ms = 30000;

tokuly::Client client(options);
tokuly::identity::v1::AuthServiceClient auth(client);

tokuly::identity::v1::SignInRequest req;
req.identifier = "alice";
req.password = "secret";
auto info = std::make_unique<tokuly::identity::v1::ClientInfo>();
info->platform = tokuly::common::v1::Platform::PLATFORM_ANDROID;

try {
  tokuly::identity::v1::AuthResponse resp = auth.signIn(req);
} catch (const tokuly::ConnectError& error) {
  // HTTP ステータス、Connect code/message/details、x-tokuly-error を保持。
}
```

サーバーストリーミング:

```cpp
tokuly::geo::v1::LocationServiceClient locations(client);
tokuly::geo::v1::WatchFriendLocationsRequest req;
locations.watchFriendLocations(req, [](auto&& message) {
  // フレーム到着ごとに呼ばれる（全件バッファしない）。
  return true;  // false を返すと読み取りを早期終了
});
// または全件回収: auto all = locations.watchFriendLocations_all(req);
```

動的呼び出し（escape hatch）:

```cpp
tokuly::Json resp = client.call_unary_raw(
    "/tokuly.identity.v1.AuthService/GetAuthCapabilities", tokuly::Json::object());
```

`toJsonValue` / `fromJsonValue` は ADL で解決されるカスタマイゼーション
ポイントです。非修飾で呼ぶか、メッセージの名前空間で完全修飾してください
（`tokuly::toJsonValue(msg)` と書くと見つかりません）。

## エラー

失敗した RPC は例外 `tokuly::ConnectError`（`std::runtime_error` 派生）に
なります。成功時の半端なレスポンスは返しません。以下を保持します:

- `http_status()` — HTTP ステータス
- `code()` / `code_string()` / `what()` — Connect の `code` / `message`
- `details()` — Connect の `details`（`Json` 配列）
- `headers()` / `header(name)` — レスポンスメタデータ（小文字化済み）
- `tokuly_reason()` — `x-tokuly-error` ヘッダーの machine-readable reason
- `raw_body()` — JSON でないゲートウェイエラーの生ボディ

## protoJSON マッピング

| proto | C++ | wire |
|---|---|---|
| `int32/uint32/bool/double/string` | 同型（`int32_t` 等） | 同値 |
| `int64/uint64` | `int64_t` / `uint64_t` | 文字列 |
| `bytes` | `tokuly::Bytes`（`data` が生バイト） | base64 文字列 |
| `enum` | `enum class : int32_t` | 名前文字列（数値も受付） |
| `message`（単数） | `std::unique_ptr<T>`（null = absent） | オブジェクト |
| `repeated` | `std::vector<T>`（message は `unique_ptr` 要素） | 配列 |
| `map<K,V>` | `std::map<K,V>` | オブジェクト |
| `google.protobuf.Timestamp` | `tokuly::Timestamp` | RFC 3339 文字列 |
| proto3 `optional` | `std::optional<T>` | 設定時のみ送信 |
| `oneof` | `std::variant<std::monostate, Oneof_…>` + `<Name>Case` enum + `<name>_case()` | 設定メンバーのみ |

暗黙 presence のスカラー/bytes/enum/Timestamp は canonical protoJSON に従い、
ゼロ値・空値は送信時に省略されます（省略と明示的デフォルト値は同じ
メッセージにデコードされます）。

## 生成コード

生成器は `tools/generate.py`（標準ライブラリのみ）です。
`sdk/ir/api.json` + `sdk/catalog/rpcs.json` を読み、`.proto`
ファイルごとに `include/tokuly/generated/types_<proto>.hpp` /
`services_<proto>.hpp` を、`types.hpp` / `services.hpp` /
`catalog.hpp` の umbrella と共に出力します。現在は 29 `.proto`
ファイル由来の 3011 メッセージ（map entry 含む）+ 245 enum、全 123
サービス（1156 メソッド、うち server-streaming 4 件）の型付きクライアントです。

生成物は**コミットしません**（`.gitignore` 参照）。パッケージのビルド時に
`sdk/ir` + `sdk/catalog` から生成するため、チェックイン済みツリーは小さく
保たれ、ビルドは常に最新の protobuf surface を反映します。生成は再現可能
（同じ IR からは常に同じヘッダが得られる）で、CI は毎回ゼロから再生成して
ビルドします。チェックイン済みのスモークテストは
`tests/unit_tests.cpp`（`generated_catalog_counts`）で、サービス/RPC 件数、
streaming 件数、descriptor SHA-256（`catalog.hpp` の `kDescriptorSha256`）を
固定しています。

## テスト

```bash
make check
```

- `tests/unit_tests.cpp` — JSON/base64/Timestamp/エラーモデル/カタログ件数/
  serde round-trip（ネットワーク不要）
- `tests/contract_tests.cpp` — `sdk/contract/cases.json` の全 11 ベクターを
  `tests/mock_server.py`（Python 標準ライブラリのみ）相手に検証
- `tests/run_tests.sh` — モックの起動→テスト→終了を自動化
- オフライン unit tests と、ローカルの stdlib-only モック相手の contract
  suite。認証情報は不要です。

## 制約

1. **トランスポートは Connect JSON のみ**です。Connect バイナリ
   （`application/proto`）は送信しません（受信の `application/proto` も
   未対応）。Tokuly サーバーは Connect JSON を受け付けるため実用上の問題は
   ありませんが、protobuf ランタイムを同梱しない設計上の制約です。バイナリ
   対応は `HttpTransport` 越しに追加可能です。
2. **デフォルトトランスポートは `http://` のみ**です。本番の `https://` には
   `-DTOKULY_USE_CURL=ON`（CMake）または自前の `HttpTransport` 実装を使って
   ください。テスト・開発時は `http://127.0.0.1` のモックで動作します。
3. 生成メッセージ型は move-only です（`std::unique_ptr` メンバのため）。
   コピーには `tokuly::clone_message(x)`（protoJSON 経由の deep copy）を
   使ってください。
4. C++ キーワードと衝突するフィールド・メソッド名は末尾 `_` で回避されます
   （生成器が検出）。

## バージョニング

`0.x`（`tokuly/version.hpp`）。`0.x` の間は API を必要に応じて変更します。
対応する Tokuly proto リビジョンは（ビルド時に生成される）
`tokuly/generated/catalog.hpp` の `kDescriptorSha256` に記録されています。

## サードパーティコード

ベンダー品はありません。SDK 自体は C++ 標準ライブラリと POSIX ソケットのみに
依存します。`libcurl` は `TOKULY_USE_CURL=ON` 時のみ使う任意の*システム*
ライブラリで、ベンダー（同梱）はしていません。contract-test 用モック
サーバー（`tests/mock_server.py`）は Python 標準ライブラリのみを使います。

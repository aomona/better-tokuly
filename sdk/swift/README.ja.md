# Tokuly Swift SDK（日本語）

Tokuly 公開 API のための Swift クライアントです。`proto/tokuly` 由来の
コンパイラ検証済みカタログ（`sdk/catalog/rpcs.json`）から生成した、
**全 123 サービス / 全 1156 RPC** をカバーする typed client を提供します。
`.proto` テキストの正規表現パースは行いません。

英語のドキュメント（正本）は [README.md](README.md) を参照してください。

## 要件 / Requirements

- Swift 5.9+ / Xcode 15+（`async`/`await`、`AsyncThrowingStream` 使用）
- macOS 13+ / iOS 16+（Linux の swift-corelibs-foundation でも動作するよう
  `FoundationNetworking` ガード付き）
- 依存ライブラリなし（`Foundation` + `URLSession` のみ）。
  `Package.swift` のみで完結します。

## インストール / Install

```swift
// Package.swift
dependencies: [
    .package(url: "<this-repo-url>", branch: "swift-sdk"), // またはローカルパス
],
targets: [
    .target(name: "MyApp", dependencies: [
        .product(name: "Tokuly", package: "swift-sdk"),
    ]),
]
```

## ビルド / Build

```bash
cd sdk/swift
swift build
```

## 使い方 / Usage

```swift
import Tokuly

let client = TokulyClient(
    baseURL: "https://api.tokuly.example",
    accessToken: ProcessInfo.processInfo.environment["TOKULY_ACCESS_TOKEN"],
    clientPlatform: "my-swift-app/1.0"
)

// 生成済みサービス別クライアント（全123サービス）
let caps = try await client.authService.getAuthCapabilities().value
print(caps["capabilities"]?["passkeysAvailable"] as Any)

// 任意のサービスへのエスケープハッチ
let result = try await client
    .service(named: "tokuly.search.v1.SearchService")
    .call("Search", request: ["query": "tokuly"])
print(result.value)

// サーバーストリーミング（到着順に逐次 yield、バッファリングしない）
for try await message in client.locationService.watchFriendLocations() {
    print(message["location"]?["userId"] as Any)
}
```

トークンは固定文字列のほか、リクエストごとに呼び出されるクロージャでも
渡せます（SDK 自体は refresh-token rotation を行いません）:

```swift
let client = TokulyClient(
    baseURL: "https://api.tokuly.example",
    accessTokenProvider: { try await MyKeychain.currentToken() }
)
```

リクエスト本文・応答は protoJSON（lowerCamelCase、`int64` は文字列、
`bytes` は base64、`Timestamp` は RFC 3339、enum は名前）のまま透過的に
送受信されます。`TokulyValue`（`.bool` / `.number` / `.string` / `.array` /
`.object` / `.null`）が型の曖昧さを吸収し、`"3600"` が `3600` に強制変換
されることはありません。

エラーは例外（`TokulyError`）として送出され、以下がすべて保持されます:

- HTTP ステータス（`httpStatus`）
- Connect の `code` / `message` / `details`
- 応答ヘッダ（`headers`、小文字キー）
- `x-tokuly-error` の機械可読 reason（`tokulyReason`）
- JSON でないゲートウェイエラーの本文（`rawBody`）

## テスト / Test

認証情報なし・ローカルのみで実行できます（`URLProtocol` スタブ + ローカル
mock サーバ）:

```bash
cd sdk/swift
swift test                                  # XCTest（macOS/Xcode または Swift toolchain）
python3 Tests/contract_check.py             # toolchain不要の契約チェッカー
```

`Tests/contract_check.py` は次を検証します（全42項目）:

1. 生成コードがカタログの 123 サービス / 1156 RPC（unary 1152 +
   server-streaming 4）を漏れなく含み、Connect パス・種別・記述子 SHA-256
   が一致すること
2. `Scripts/generate_services.py` の再実行がバイト同一であること（再現性）
3. `sdk/contract/cases.json` 相当の mock サーバに対する wire 振る舞い
   （パス、Connect ヘッダ、bearer、lowerCamelCase、
   nested/enum/repeated/int64/bytes/Timestamp/oneof、Connect エラー、
   非 JSON エラー、ストリーミング data/end/error フレーム）
4. ソースの静的検査（エラー保持、逐次ストリーミング）
5. `sdk/contract/cases.json` の全パスが mock サーバでカバーされていること

## 例 / Example

```bash
TOKULY_BASE_URL=https://api.tokuly.example TOKULY_ACCESS_TOKEN=... swift run HelloTokuly
```

`Examples/HelloTokuly/main.swift` を参照（unary + 汎用クライアント +
ストリーミングの最小例）。

## 生成物ポリシー / Generated output policy

`Sources/Tokuly/Generated/` 配下（`ServiceCatalog.swift`、
`ClientServices.swift`、`Services/*.swift`、約1.2 MB・125ファイル）は、
サイズが妥当でジェネレータ実行なしにパッケージを使えるようにするため
**コミット済み**です（TypeScript SDK の `src/gen` コミットと同様）。
手編集は禁止で、全ファイルに `DO NOT EDIT` ヘッダがあります。

- 唯一の情報源: `sdk/catalog/rpcs.json`（および `sdk/ir/api.json`。
  いずれも `buf` 由来の `FileDescriptorSet` から生成。`.proto`
  テキストの直接パースは一切行いません）
- 再生成: `python3 Scripts/generate_services.py`（stdlib のみ、決定的、
  バイト同一）
- CI での鮮度保証: `sdk-swift` ジョブが再生成し
  `git diff --exit-code -- sdk/swift` で差分があれば失敗します
  （`.github/workflows/sdk-swift.yml` 参照）

`Scripts/generate-protos.sh` は Tier-1 化（`buf` + `protoc-gen-swift` による
静的メッセージモデル）の手順書で、CI では実行せず、出力もコミットしません。

## サードパーティライセンス / Third-party licenses

本 SDK にサードパーティ依存・ベンダードコードはありません
（`Foundation` / `URLSession` + stdlib のみのジェネレータ）。
将来ベンダーコードを追加した場合はここにライセンスを記載します。

## サポート tier と制約 / Support tier and limitations

- **Transport tier: 完全 RPC カバレッジの動的 SDK** — 123 サービス /
  1156 RPC のすべてが、サービス別の生成クライアント（unary は `async`、
  server-streaming は `AsyncThrowingStream`）または汎用クライアントから
  呼び出せます。unary と server-streaming をサポートし、Connect JSON
  （protoJSON）を使用します。Connect binary（proto）は未対応です。
- **メッセージ型は動的（Tier 2 相当）** — リクエスト/応答ペイロードは
  `ProtoJSONObject`（`[String: TokulyValue]`）で受け渡しします。約3000
  メッセージに対する `swift-protobuf` 静的生成型は未同梱です。Tier 1 化の
  手順は `Scripts/generate-protos.sh` に記載しており、生成後は同じ
  transport 上で型付きメッセージに置き換え可能です。
- `client/bidi streaming` は proto 側に存在しないため未実装です。
  `TokulyMethodKind` の拡張点として予約しています。
- Swift toolchain のない環境では `swift build` / `swift test` は実行
  できません。その場合は `python3 Tests/contract_check.py` が契約検証の
  代替手段です。

# Tokuly Java SDK（日本語）

Tokuly API の型付き Java SDK です。Connect プロトコル上で動作し、protoc 生成の
protobuf 型とサービス単位の型付きクライアントを提供します。対象 issue: #1273。

本文書は英語版 [README.md](README.md) の日本語訳です。内容に差異がある場合、
英語版を正とします。

- **API カバレッジ**: 123 サービス / 1156 RPC（unary 1152 件 + server-streaming 4 件）をすべて生成カバー
- **生成型**: `protoc` 生成の protobuf メッセージ型（`tokuly.*` パッケージ）をそのまま公開
- **トランスポート**: Connect binary（`application/proto`）既定、Connect JSON（protoJSON・lowerCamelCase）切替可。ストリーミングは `application/connect+proto` / `+json` のエンベロープを逐次デコード
- **エラー保持**: HTTP ステータス、Connect `code` / `message` / `details`、レスポンスメタデータ、`x-tokuly-error` リーズン、非 JSON ゲートウェイエラーの raw text を `TokulyApiException` に保持
- **サポート tier**: Tier 1（typed protobuf SDK）。Java 17+、`java.net.http` のみで追加トランスポート依存なし

## 必要条件

- Java 17 以上（`javac` / `java`）
- Python 3 と `protobuf` パッケージ（生成器の実行のみに使用）
- protoc 29 以上（生成器の実行のみに使用。`protoc` が `PATH` にない場合、`build.sh` がピン留め済み 29.3 リリースを自動取得します）
- 依存 jar（ビルド時に Maven Central から取得、または Maven が解決）:
  - `com.google.protobuf:protobuf-java:4.29.3`
  - `com.google.protobuf:protobuf-java-util:4.29.3`
  - `com.google.code.gson:gson:2.11.0`
  - `com.google.guava:guava:32.0.1-jre`（`protobuf-java-util` のランタイム）
  - テストのみ: `junit:junit:4.13.2`、`org.hamcrest:hamcrest-core:1.3`

## 生成コードの方針

生成物（`protoc` メッセージ型 `tokuly.*`・`build.buf.validate`、サービス別クライアント
`dev.tokuly.sdk.client.*`、`dev.tokuly.sdk.ServiceRegistry`）は**コミットしません**。
`tools/generate.py` がコンパイラ検証済みの `sdk/ir/descriptors.bin` からビルド時に生成し、
`.gitignore` で除外しています。リポジトリが保持するのは生成器、手書きトランスポート
（`dev.tokuly.sdk.*`）、コントラクトテスト、example のみです。

生成は再現可能で、ドリフト検証付きです:

```bash
cd sdk/java
python3 tools/generate.py --check   # 高速ゲート: protoc 不要
python3 tools/generate.py --protoc /path/to/protoc --wkt-include /path/to/include
```

記述子（descriptors）が `sdk/ir/api.json` / `sdk/catalog/rpcs.json` と件数ドリフトした場合や、
`sdk/contract/cases.json` が参照する RPC パスが API に存在しない場合、生成器はビルドを失敗させます。
`tools/thirdparty/buf/validate/validate.proto` はコード生成時の import 解決専用です。由来は
[tools/THIRDPARTY.md](tools/THIRDPARTY.md) を参照してください。

## インストール / ビルド / テスト

Maven がない環境（`javac` / `java` のみ）では同梱の `build.sh` が生成→依存取得→
コンパイル→テスト→example 実行まで行います:

```bash
cd sdk/java
./build.sh
```

Maven が使える環境（生成済みソースが前提）:

```bash
cd sdk/java
python3 tools/generate.py --protoc /path/to/protoc   # または build.sh に任せる
# 生成コードが大きいため javac にヒープを与えてください
export MAVEN_OPTS="-Xmx4g"
mvn package
```

テストはインメモリのモック HTTP サーバ（`src/test/java/dev/tokuly/sdk/`）に対して実行され、
実際の Tokuly 認証情報は不要です。言語非依存ベクタ `sdk/contract/cases.json`
（成功、ヘッダ、lowerCamelCase、well-known 型、int64・bytes・oneof、Connect エラー、
ゲートウェイエラー、ストリーミングの data・end・error フレーム）を再現するほか、
123 サービス / 1156 RPC 全面が実生成型に解決されることをレジストリテストで検証します。

## 使い方

```java
import dev.tokuly.sdk.TokulyClient;
import dev.tokuly.sdk.TokulyClientOptions;
import dev.tokuly.sdk.TokulyStream;
import dev.tokuly.sdk.client.identity.v1.AuthServiceClient;
import tokuly.identity.v1.Identity;

TokulyClient client = TokulyClientOptions.baseUrl("https://api.tokuly.example")
        .accessToken("token")              // または .accessTokenProvider(() -> ...)
        .clientPlatform("my-app/1.0")
        .buildClient();

// 同期 unary
AuthServiceClient auth = new AuthServiceClient(client);
Identity.AuthResponse res = auth.signIn(
        Identity.SignInRequest.newBuilder().setIdentifier("alice").build());

// 非同期 unary
auth.signInAsync(req).thenAccept(r -> System.out.println(r.getSessionId()));

// server-streaming（逐次デコード・for-each 可）
LocationServiceClient geo = new LocationServiceClient(client);
try (TokulyStream<Geo.WatchFriendLocationsResponse> s =
        geo.watchFriendLocations(Geo.WatchFriendLocationsRequest.getDefaultInstance())) {
    for (Geo.WatchFriendLocationsResponse msg : s) {
        System.out.println(msg.getLocation().getUserId());
    }
}
```

低レベル escape hatch（protoJSON 文字列のまま呼ぶ）:

```java
String json = client.invokeJson("/tokuly.identity.v1.AuthService/GetAuthCapabilities", "{}");
```

エラー処理:

```java
try {
    auth.checkHandle(Identity.CheckHandleRequest.newBuilder().setHandle("alice").build());
} catch (TokulyApiException e) {
    e.getHttpStatus();   // 429
    e.getCode();         // ConnectCode.RESOURCE_EXHAUSTED
    e.getCodeName();     // "resource_exhausted"
    e.getDetailsJson();  // details の protoJSON（Any）を文字列で保持
    e.getTokulyReason(); // x-tokuly-error（例: "RATE_LIMITED"）
    e.getRawBody();      // 非 JSON ゲートウェイエラーの本文
}
```

最小 example は `examples/Example.java`（オフライン実行可。引数に baseUrl と token を渡すとライブ呼び出し）。

## サードパーティのライセンス

- `tools/thirdparty/buf/validate/validate.proto`（ベンダード、ビルド時のみ）:
  Apache License 2.0、copyright 2023-2026 Buf Technologies, Inc.
  （ファイルヘッダおよび [tools/THIRDPARTY.md](tools/THIRDPARTY.md) 参照）。
- ビルド / ランタイム依存は Maven Central から解決されます。上流が宣言するライセンスは:
  `protobuf-java` / `protobuf-java-util` は BSD-3-Clause、`gson` / `guava`
  （および `failureaccess`、`listenablefuture`、`jsr305`、`j2objc-annotations`、
  `error_prone_annotations`）は Apache-2.0、`junit` は EPL-1.0、`hamcrest-core` は BSD です。
  全文は配布物および Maven Central の POM メタデータに付属します。

## サポート tier と制約

- Tier 1（typed）: 生成 protobuf 型、型付きサービスクライアント、unary + server-streaming、Connect binary/JSON に対応。
- 現時点で client-streaming / bidi-streaming RPC は proto 側に存在しません（将来 IR の `kind` 拡張で対応）。
- `details` は `google.protobuf.Any` の protoJSON を文字列で保持します（型付き `Any` への復元は行いません）。
- SDK 自体は refresh-token ローテーションを行いません。`accessTokenProvider` で呼び出し側が供給してください。
- リトライ／サーキットブレーカは含みません。呼び出し側で実装してください。

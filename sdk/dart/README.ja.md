# Tokuly Dart SDK（日本語）

> English-first のドキュメントは [README.md](README.md) です。このファイルは日本語訳です。

Tokuly API を Dart / Flutter から使うためのクライアント SDK です。Connect プロトコル
（unary + server streaming、binary / JSON）で、API 全体を型付き protobuf メッセージで
呼び出せます。protobuf descriptor が唯一の source of truth であり、`.proto` テキストの
正規表現解析は行いません。最新のサービス / RPC 件数は `sdk/catalog/rpcs.json` を
参照してください。

## 要件

- Dart SDK `^3.0.0`
- 依存: `http`, `protobuf`, `fixnum`, `meta`（`dart pub get` で解決）
- Tokuly の認証情報は不要です。テストは同梱のインメモリ mock サーバで完結します。

## インストール

`pubspec.yaml` に追加します（ローカルパス参照の例）。

```yaml
dependencies:
  tokuly:
    path: sdk/dart
```

取得と生成:

```bash
sdk/dart/tool/generate.sh
cd sdk/dart
dart pub get
```

## 使い方

```dart
import 'package:tokuly/src/proto/tokuly/identity/v1/identity.pb.dart' as identity_pb;
import 'package:tokuly/tokuly.dart';

Future<void> main() async {
  final client = TokulyClient(
    baseUrl: 'https://api.tokuly.com',
    accessToken: 'tok_...', // または accessTokenProvider: () async => token
    clientPlatform: 'my-app/1.0.0',
  );
  try {
    final response = await client.authService.checkHandle(
      identity_pb.CheckHandleRequest(handle: 'alice'),
    );
    print('available: ${response.available}');

    await for (final update in client.locationService.watchFriendLocations(
      geo_pb.WatchFriendLocationsRequest(),
    )) {
      print(update);
    }
  } on TokulyApiException catch (e) {
    // HTTP status / Connect code / message / details / metadata /
    // x-tokuly-error を保持します。
    print('code=${e.codeName} reason=${e.reason} message=${e.message}');
  } finally {
    client.close();
  }
}
```

サービスの一覧は `client.services`（descriptor のレジストリ）、型付きクライアントは
`client.<service>` getter（例: `client.authService`、`client.liveClipService`）で
取得します。全サービスはビルド時に生成されます（下記参照）。

主なオプション（`TokulyClientOptions`）:

| 項目 | 内容 |
| --- | --- |
| `baseUrl` | API のベース URL（必須） |
| `accessToken` / `accessTokenProvider` | 固定トークンまたはリクエスト毎の provider。`Authorization: Bearer` で送信 |
| `timeout` | 既定の per-call タイムアウト（既定 30 秒） |
| `clientPlatform` | `x-tokuly-client` ヘッダ |
| `headers` | 毎回付与する追加ヘッダ |
| `useBinaryFormat` | `true`（既定）で Connect binary、`false` で Connect JSON（protoJSON） |

ストリーミングは `Stream` を incremental に decode します。購読の cancel で
消費を止められます。`Stream.timeout()` で deadline を付けてください。

## 生成コードと再現性

生成ファイルはコミットしません。protobuf メッセージ型（`lib/src/proto/**.pb.dart`、
`buf generate` による）とサービスラッパー（`lib/src/generated/*.g.dart`、
`tool/generate_services.py` による）は、`sdk/ir` + `sdk/catalog` の
コンパイラ検証済み descriptor からビルド時に生成され、git-ignored です。
カタログと IR の descriptor SHA が一致しないと生成は失敗するため、SDK が
`proto/` から黙って乖離することはありません。

```bash
# リポジトリルートから実行
sdk/dart/tool/generate.sh
git status --short -- sdk/dart   # 手書きソースのみ差分が出るはず
```

`tool/generate.sh` は `buf generate --template sdk/dart/buf.gen.yaml`
（`dart pub global activate protoc_plugin` で導入する `protoc-gen-dart` が必要）と
`python3 sdk/dart/tool/generate_services.py`（Python 標準ライブラリのみ）を実行します。
リリース時は `dart pub publish` の前に同じスクリプトを実行し、常に最新の
descriptor からビルドしたものを公開します。

## ビルド / テスト / 例

```bash
sdk/dart/tool/generate.sh   # 新規 checkout 時や proto 変更後に一度実行
cd sdk/dart
dart pub get
dart analyze lib test tool example
dart test
dart run example/main.dart                      # オフライン表示のみ
dart run example/main.dart --base-url <url> --token <token>  # 実送信
```

テストは `sdk/contract/cases.json` の 10 ベクターを Dart 製 mock サーバで再現し、
binary / JSON の両モードで実行します（認証情報不要）。カバレッジテストは生成
レジストリと `sdk/catalog/rpcs.json` の完全一致（件数はカタログから動的に読み取り、
ハードコードしません）と、全サービスの factory 構築を検証します。

参考実装（connect-node 製 mock）との相互運用は、Node が使える環境で次で
確認できます（コミット済みテストには含めません）。

```bash
# 別ターミナルで sdk/contract のリファレンス mock を起動
dart run tool/verify_against_reference.dart --base-url http://127.0.0.1:28399 --mode json
```

## サポート tier と制約

- **Tier 1（typed protobuf SDK）**: 生成 protobuf 型、型付きサービスクライアント、
  unary + server streaming、Connect binary/JSON の完全対応です。
- Connect エラーは `TokulyApiException` に集約します。`details` は decode 済み
  JSON（`{type, value, debug}`）のまま保持します。`google.protobuf.Any` の型
  レジストリ解決は行いません。
- client/bidi streaming は現行 API に存在しないため未対応です（IR の `kind` が
  拡張されたら transport に追加します）。
- `package:protobuf` の旧来 `writeToJson`/`fromJson`（タグ番号キー）はワイヤに
  出しません。JSON モードは必ず proto3 JSON（lowerCamelCase）です。
- `timeout` は unary のみ適用されます。stream の deadline は利用側で
  `Stream.timeout()` を使ってください。

## サードパーティコード

`sdk/dart` にサードパーティのソースはベンダリングしていません。全依存は
`pubspec.yaml` に宣言し、ビルド時に pub.dev から取得します（runtime: `http`、
`protobuf`、`fixnum`、`meta`。dev: `test`、`lints`。いずれも BSD 系ライセンスで、
詳細は各パッケージの pub.dev ページ参照）。その他の入力は Tokuly の protobuf
descriptor とそこから派生した IR / カタログのみです。リポジトリ自体のライセンスは
ルートの [LICENSE](../../LICENSE) を参照してください。

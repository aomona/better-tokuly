# Tokuly Pascal SDK（日本語）

English documentation: [`README.md`](README.md).

Connect JSON プロトコルで Tokuly API を呼び出す Free Pascal / Delphi 互換クラ
イアント。公開 API 全体（`sdk/catalog/rpcs.json` に列挙される全 service /
RPC。執筆時点で 123 service / 1156 RPC / server-streaming 4 件。正確な数はテ
スト実行時に毎回検証されるため、ここでは固定値として扱わない）をカバーします。

> Tier 2 (generated dynamic) SDK です。Pascal 向けに保守された protobuf ラン
> タイムが存在しないため、リクエスト/レスポンスは protoJSON（`TJSONObject` /
> JSON 文字列）で扱い、フィールドメタデータはコンパイラ検証済み
> `FileDescriptorSet` 由来の `generated/descriptors.json` で検証します。型付き
> メッセージクラスは生成しません。詳細は「制限事項」を参照ください。

## 必要条件

- Free Pascal 3.2.2 以上 (`fpc`)
- RTL のみ使用 (`fphttpclient`, `fpjson`, `opensslsockets`)。サードパーティ依存なし
- `{$mode objfpc}` で記述。Delphi でも同等にコンパイルできる想定です
- 生成スクリプトとテスト実行用に Python 3（標準ライブラリのみ）

## ディレクトリ構成

```text
sdk/pascal/
  src/                    手書きランタイム
    tokulyerrors.pas      ETokulyError / ETokulyValidationError / ETokulyConfigError
    tokulyjson.pas        protoJSON スカラーヘルパー (int64/bytes/Timestamp/enum)
    tokulyenvelope.pas    Connect ストリーミングフレームの逐次パーサ
    tokulytransport.pas   HTTP トランスポート抽象 + fphttpclient 実装
    tokulydescriptors.pas descriptors.json によるリクエスト検証
    tokulyclient.pas      TTokulyClient (unary + server streaming)
  tools/gen_pascal.py     生成スクリプト (入力は rpcs.json / api.json のみ)
  tests/
    tokuly_contract_tests.pas  契約テスト (FPC)
    mock_server.py             ローカル mock サーバ (標準ライブラリのみ)
    run_contract_tests.py      オーケストレータ (再生成→coverage→compile→実行)
  examples/example.pas    最小サンプル
```

## 生成コードの方針

`generated/` (`tokulycatalog.pas`、`tokulyservices.pas`、`descriptors.json`)
は**コミットしません**。`tools/gen_pascal.py` が `sdk/ir/api.json` と
`sdk/catalog/rpcs.json` から（`.proto` テキストからではなく）ビルド/テスト時
に生成し、`.gitignore` で除外しています。テストスイートは最初のステップで再
生成し、CI も再生成後に `git diff --exit-code -- sdk/pascal` がクリーンであ
ることを確認するため、数千行の生成物を抱えずに最新性が保証されます。

## ビルド

```bash
cd sdk/pascal
python3 tools/gen_pascal.py   # 先に生成物を生成 (上記参照)
# SDK ユニットのコンパイル
fpc -Mobjfpc -Sh -Fu./src -Fu./generated tests/tokuly_contract_tests.pas
# サンプル
fpc -Mobjfpc -Sh -Fu./src -Fu./generated examples/example.pas
```

## 使い方

```pascal
uses tokulyclient, tokulyservices, tokulyerrors;

var
  Options: TTokulyClientOptions;
  Client: TTokulyClient;
  Auth: TAuthServiceClient;
  Resp: string;
begin
  Options := DefaultTokulyClientOptions('https://api.tokuly.example');
  Options.AccessToken := 'YOUR_ACCESS_TOKEN';   // または OnGetAccessToken
  Options.ClientPlatform := 'my-app/1.0';
  Options.TimeoutMs := 30000;
  Client := TTokulyClient.Create(Options);
  try
    Auth := TAuthServiceClient.Create(Client);
    try
      Resp := Auth.SignIn('{"identifier":"alice","password":"secret"}');
      WriteLn(Resp);
    finally
      Auth.Free;
    end;
    { 低レベル API (escape hatch): service 名の手書きは不要だが、
      カタログにない将来の RPC にも使える }
    Resp := Client.CallUnary('tokuly.identity.v1.AuthService', 'GetAuthCapabilities',
      '/tokuly.identity.v1.AuthService/GetAuthCapabilities', '{}');
  finally
    Client.Free;
  end;
end;
```

トークンプロバイダ (関数で都度取得) を使う場合:

```pascal
Client.OnGetAccessToken := @MyTokenProvider;  // function: string of object
```

### Server streaming

```pascal
procedure TMy.Watcher(const AMessageJson: string);  // 1 メッセージ毎に呼ばれる
begin
  ...
end;

Geo.WatchFriendLocations('{}', @Watcher, @OnDone);
```

フレームはソケットから届く順に逐次デコードされます (完了までバッファする実
装ではありません)。エラー終了時は end フレームの error が `ETokulyError` とし
て送出されます。

### protoJSON マッピング

| proto | JSON |
| --- | --- |
| `int64/uint64/...` | 文字列 (`"3600"`)。読み取り時は数値も許容 |
| `bytes` | base64 文字列 |
| `google.protobuf.Timestamp` | RFC 3339 (`"2026-12-01T10:00:00Z"`) |
| `enum` | 名前 (`"PLATFORM_ANDROID"`)。読み取り時は数値も許容 |
| `repeated` | 配列 |
| `oneof` | 設定したメンバのみ送る (厳格検証で複数設定を拒否) |
| フィールド名 | `jsonName` (lowerCamelCase) |

### エラー

失敗した RPC は値ではなく例外 `ETokulyError` で返ります。以下を保持します。

- `HttpStatus`: HTTP ステータス
- `ErrorCode` / `Message`: Connect の `code` / `message`
- `Details`: `details` 配列 (クローン)
- `Reason`: `x-tokuly-error` ヘッダ
- `RawBody`: 非 JSON ゲートウェイエラーの本文
- `Metadata`: レスポンスヘッダ

### リクエスト検証

```pascal
Index := TTokulyDescriptorIndex.LoadFromFile('generated/descriptors.json');
Index.Validate('tokuly.social.v1.UpdateFollowPrefsRequest', ReqObj, True); // 厳格
```

厳格モードは未知フィールド・oneof 重複・型不正 (base64/Timestamp/enum/int64 等) を
`ETokulyValidationError` で拒否します。ネストされた message は再帰的に検証します
(再帰定義用の深さ制限付き)。レスポンス検証には非厳格モードを使います
(サーバが新しいフィールドを返しても壊れません)。

## テスト

実クレデンシャル不要でローカル完結します。

```bash
cd sdk/pascal
python3 tests/run_contract_tests.py
```

内容: 生成物の再生成と coverage 検証（`tokulycatalog.pas` /
`tokulyservices.pas` / `descriptors.json` が `sdk/catalog/rpcs.json` と
`sdk/ir/api.json` の全量を含むこと）、FPC コンパイル、mock トランスポートス
イート（ネットワークなし）、ローカル mock サーバに対する live スイート（実
HTTP + 逐次フレームデコード）、サーバ側でのリクエスト記録の検証 (path /
Connect ヘッダ / bearer)。あわせて `sdk/contract/cases.json` の言語非依存ベ
クタ (lowerCamelCase、ネスト、enum、repeated、int64 文字列、bytes base64、
Timestamp、oneof、Connect エラー、非 JSON エラー、stream 成功/end エラー) を
カバーします。

個別実行:

```bash
fpc -Mobjfpc -Sh -Fu./src -Fu./generated -FE./tests/.build -FU./tests/.build \
  tests/tokuly_contract_tests.pas
./tests/.build/tokuly_contract_tests            # mock スイートのみ
python3 tests/mock_server.py                    # 別端末。URL を表示
TOKULY_MOCK_URL=<url> ./tests/.build/tokuly_contract_tests   # live 追加
```

サンプルの実行:

```bash
python3 tests/mock_server.py                    # 別端末。URL を表示
fpc -Mobjfpc -Sh -Fu./src -Fu./generated examples/example.pas
TOKULY_BASE_URL=<url> ./examples/example
```

## 再生成

proto 更新時:

```bash
cd sdk/pascal
python3 tools/gen_pascal.py
```

入力は `sdk/catalog/rpcs.json` と `sdk/ir/api.json` のみ (`.proto` テキストの
直接 parse や正規表現は不使用)。スクリプトが出力する件数
(`services=… rpcs=… streaming=… messages=… enums=… sha=…`) と descriptor SHA-256
(`TokulyDescriptorSha256`) がカタログと一致することを確認してください。

## 制限事項

- Tier 2 dynamic SDK のため、リクエスト/レスポンスに静的型付きメッセージクラスは
  ありません。型安全が必要な場合は `TTokulyDescriptorIndex.Validate` を使います。
- ストリーミングは同期的コールバック (`of object` ハンドラ) で提供します。
  スレッドを使った非同期購読は行いません。
- client/bidi streaming は現行 IR に存在しない (non-unary は server streaming のみ)
  ため未実装です。将来 IR の `kind` が増えたら `TTokulyClient` に追加します。
- `TTokulyClient` インスタンスはスレッドセーフではありません。スレッド毎に
  インスタンスを作成してください。
- 圧縮エンベロープ (`flags $01`) は未対応で `ETokulyValidationError` になります
  (SDK は `identity` のみ送信するため通常は現れません)。

## サードパーティライセンス

このディレクトリにサードパーティコードのベンダリングはありません。ランタイ
ムは Free Pascal RTL ユニット (`fphttpclient`、`fpjson`、`opensslsockets`)
のみ、生成スクリプト・mock サーバ・テストオーケストレータは Python 標準ライ
ブラリのみを使います。SDK 自体にはリポジトリの [`LICENSE`](../../LICENSE)
が適用されます。

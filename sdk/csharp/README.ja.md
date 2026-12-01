# Tokuly .NET SDK (C#) — 日本語ドキュメント

> English version: [README.md](README.md). 英語版が正本です。

Tokuly API のための型付き .NET クライアントです。`protoc` 生成のメッセージ型と
Connect プロトコルのトランスポートを組み合わせています。protobuf スキーマが
唯一の真実であり、`any` や `object` のラッパーでごまかす実装ではありません。

- 全サービス/全 RPC を生成された型付きクライアントから呼べます (Tier 1)。
  現在 123 サービス / 1156 RPC に対応しています。
- Unary RPC は `Task<TResponse>`、server streaming RPC は
  `IAsyncEnumerable<TResponse>` を返し、逐次デコードします。
- Wire 形式: 既定で Connect binary protobuf (`application/proto` /
  `application/connect+proto`)、デバッグ用に Connect JSON へ切替可能。
- エラーは `TokulyException` に集約され、Connect の `code` / `message` /
  `details`、HTTP ステータス、レスポンスヘッダー/トレーラー、
  `x-tokuly-error`、非 JSON ボディの raw text を保持します。

## 必要条件

- .NET 8 SDK 以降 (`global.json` が 8.0 系に固定。ライブラリは `net8.0` を
  ターゲット)。マシン固有のパスはビルドから参照しません。
- NuGet.org へのアクセス (初回の `dotnet restore` 時のみ。
  `Google.Protobuf`、xUnit、テスト SDK を復元します)。
- 再生成時のみ: `python3` と `protoc` (「生成コード」を参照)。

## インストール

NuGet パッケージとして参照します (バージョン `0.1.0` から開始):

```xml
<PackageReference Include="Tokuly.Sdk" Version="0.1.0" />
```

ソースから使う場合:

```bash
cd sdk/csharp
bash tools/generate.sh   # 生成コードはコミットされないため先に生成する
dotnet restore
dotnet build
```

## 使い方

```csharp
using Tokuly.Identity.V1;
using Tokuly.Geo.V1;
using Tokuly.Sdk;

using var client = new TokulyClient(new TokulyClientOptions
{
    BaseUrl = "https://api.tokuly.example",
    AccessToken = Environment.GetEnvironmentVariable("TOKULY_ACCESS_TOKEN"),
    ClientPlatform = "my-dotnet-app",
});

// 便利クライアント (typed)
var caps = await client.Identity.AuthService.GetAuthCapabilitiesAsync(
    new GetAuthCapabilitiesRequest());

// 任意のサービス (生成済みクライアント)
var handle = await client.Identity.AuthService.CheckHandleAsync(
    new CheckHandleRequest { Handle = "alice" });

// server streaming (逐次デコード)
await foreach (var frame in client.Geo.LocationService.WatchFriendLocationsAsync(
                    new WatchFriendLocationsRequest()))
{
    Console.WriteLine(frame.Location?.UserId);
}

// 低レベル escape hatch (サービス名・メソッド名指定)
var search = await client.CallUnaryAsync(
    "tokuly.search.v1.SearchService", "Search",
    new Tokuly.Search.V1.SearchRequest { Query = "tokuly" },
    Tokuly.Search.V1.SearchResponse.Parser);
```

RPC 名・リクエスト/レスポンス型は生成型でチェックされます。フィールド名は
生成された PascalCase プロパティ (`DeviceName` など) を使い、JSON 変換・
デフォルト値・`oneof`・well-known 型は `Google.Protobuf` のスキーマ情報に
従います。

非同期トークン取得、`Timeout` (期限。`connect-timeout-ms` としても送信)、
追加ヘッダー、カスタム `HttpMessageHandler` (テスト・プロキシ用) は
`TokulyClientOptions` で設定します。SDK 自体は refresh token の自動
ローテーションを行いません。

エラーの扱い:

```csharp
try
{
    await client.Identity.AuthService.CheckHandleAsync(new CheckHandleRequest { Handle = "x" });
}
catch (TokulyException ex)
{
    Console.WriteLine($"{ex.Code.ToWireName()} http={ex.HttpStatus} reason={ex.Reason}");
    // ex.Details (type/value/valueBytes)、ex.Headers、ex.RawBody も保持
}
catch (OperationCanceledException)
{
    // Timeout / CancellationToken による取り消し
}
```

成功時のレスポンスヘッダーが必要な場合は `CallUnaryWithHeadersAsync` が
`TokulyResult<T>` (Value + Headers) を返します。`ServiceDescriptors`
クラスに全サービス名・パス・メソッド名の定数があります。

## 生成コード

`src/Tokuly.Sdk/Generated/` は**コミットしません** (`.gitignore` 参照)。
コンパイラが検証したソースからビルド時に生成するため、チェックアウトが
古くなることはありません。

- `Generated/Messages/*.g.cs` — `proto/tokuly/**` に対する
  `protoc --csharp_out` の出力 (下記の vendored `buf/validate` 入力を含む)。
  スキーマの全メッセージ・全 enum をカバーします。
- `Generated/Services/*.g.cs`、`ServiceDescriptors.g.cs`、
  `TokulyClient.Services.g.cs` — `sdk/catalog/rpcs.json`
  (`sdk/ir/generate.py` が生成した descriptor 由来) に対する
  `tools/generate-services.py` の出力。123 サービスクライアント /
  1156 メソッドをカバーします。

再生成 (リポジトリルートまたは `sdk/csharp` から):

```bash
bash sdk/csharp/tools/generate.sh
# または個別に:
python3 sdk/csharp/tools/generate-services.py   # サービスクライアント (python3 のみ)
bash sdk/csharp/tools/generate-messages.sh      # protobuf メッセージ (protoc が必要)
```

再現性: `.proto` テキストの手書きパースは行いません。サービスクライアントは
`FileDescriptorSet` 由来のカタログから、メッセージは protobuf コンパイラ
から生成します。`generate-services.py` は `sdk/catalog/rpcs.json` と
`sdk/ir/api.json` の descriptor hash 不一致、カタログ件数の不整合、
リクエスト/レスポンス型の IR 不在があれば大きなエラーで失敗します。
`Generated/` が無い状態で `dotnet build` すると手順付きのエラーで失敗する
ため、生成忘れが大量の型不足エラーとして現れることはありません。

CI (`.github/workflows/sdk-csharp.yml`) は固定バージョンの protoc
を入れ、`tools/generate.sh` 実行後に生成ファイルが git 管理されていない
ことを確認してからビルド・テスト・オフライン example を実行します。

`Generated/` は手で編集しません。

## ビルド・テスト

```bash
cd sdk/csharp
bash tools/generate.sh
dotnet build TokulySdk.sln
dotnet test test/Tokuly.Sdk.Tests/Tokuly.Sdk.Tests.csproj
dotnet run --project examples/Quickstart
```

テストは in-process の mock (`HttpMessageHandler`) に対して実行し、実
ネットワークも Tokuly の認証情報も不要です。`sdk/contract/cases.json`
(10 ベクター) と `sdk/catalog/rpcs.json` を埋め込みリソースとして読み込む
ため、常に現行の contract とカタログに対して検証します。内容:

- request path が `{service}/{method}`、POST、`content-type`、Bearer
  token、`connect-protocol-version` の検証
- protoJSON lowerCamelCase の保持 (snake_case 混入は失敗)
- nested message、enum、repeated、int64 (string)、bytes (base64)、
  Timestamp、oneof の round-trip
- Connect error の code/message/details/`x-tokuly-error` の保持
- 非 JSON gateway error (HTTP status + raw body)
- server streaming の data frame/end frame/error frame の処理 (3 バイトずつ
  読む stream で逐次デコードを検証)
- 生成クライアントの API coverage 検証 (123 サービス / 1156 RPC を
  `rpcs.json` と照合。unary → `Task<T>`、streaming →
  `IAsyncEnumerable<T>`。27 ドメインアクセサー。`ServiceDescriptors` が
  全 RPC をカバー)

## サポート tier と制約

- **Tier 1 (typed protobuf SDK)**: 生成型、型付きサービスクライアント、
  unary + server streaming、Connect binary/JSON に対応。
- `.proto` に client/bidi streaming は存在しないため、SDK も unary +
  server streaming のみを実装しています (IR の `kind` で将来拡張可能)。
  未知の streaming kind は生成時にエラーとなり、RPC を黙って落としません。
- クライアント側のタイムアウトは `Timeout` で設定し、
  `connect-timeout-ms` ヘッダーとしても送信します。取り消しは
  `CancellationToken` に従い、`OperationCanceledException` として表面化
  します (標準の .NET 動作)。
- 成功レスポンスのヘッダーは `CallUnaryWithHeadersAsync` で取得して
  ください。stream の end frame に `metadata` が含まれる場合のみエラー時
  にマージされます。成功時のトレーラーは公開しません。
- 対象フレームワークは `net8.0` です (.NET 8 以降のランタイムで動作)。

## サードパーティ表示

- `tools/third_party/buf/validate/validate.proto` は
  [protovalidate](https://github.com/bufbuild/protovalidate)
  (`proto/protovalidate/buf/validate/validate.proto`) からの vendored
  ファイルです。Copyright 2023–2026 Buf Technologies, Inc.、Apache License
  2.0 ([LICENSE](https://www.apache.org/licenses/LICENSE-2.0))。
  オフライン再生成のための `protoc` 入力としてのみ使い、第三者生成コード
  を別依存として同梱するものではありません。
- ビルド/テスト依存 (vendored ではなく NuGet.org から復元):
  `Google.Protobuf` (protobuf ランタイム)、`xunit` /
  `xunit.runner.visualstudio` / `Microsoft.NET.Test.Sdk` (テスト)。

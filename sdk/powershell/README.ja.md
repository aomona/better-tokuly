# Tokuly PowerShell SDK（日本語）

Tokuly API 用の PowerShell クライアントです。Connect JSON トランスポートで
全 123 service / 1156 RPC を呼び出せます。英語の正本は
[`README.md`](README.md) です。この日本語版はその翻訳です。

生成カタログ（`sdk/catalog/rpcs.json` 由来）から service 定数と RPC
ラッパーを生成します。`.proto` テキストの直接 parse は行いません。

## サポート tier

**Tier 2（generated dynamic SDK）** です。PowerShell 向けに保守されている
protobuf ランタイムが事実上存在しないため、typed な generated message 型
ではなく、protoJSON `hashtable` ベースの dynamic client を提供します。全
RPC ラッパーは生成され、service 名・method 名の存在検証は descriptor 由来
カタログで行います。フィールド単位の型検証はサーバー側で行われます。詳細
は「制約」を参照してください。

## 必要条件

- PowerShell 7.0 以上（`pwsh`）
- 外部モジュール依存なし（`System.Net.Http.HttpClient` のみ使用）
- テスト・mock は実 Tokuly 認証情報なしで動きます

## インストール

レジストリ公開はしていません。リポジトリから直接 import します。

```powershell
Import-Module ./sdk/powershell/Tokuly.psd1 -Force
```

## 使い方

```powershell
$client = New-TokulyClient -BaseUrl 'https://api.tokuly.example' `
  -AccessToken 'YOUR_TOKEN' -ClientPlatform 'powershell/windows'

# 生成ラッパー（タブ補完が効きます）
$caps = Invoke-TokulyIdentityAuthGetAuthCapabilities -Client $client

# 汎用エスケープハッチ（全 1156 RPC）
$res = Invoke-TokulyRpc -Client $client `
  -Service 'tokuly.identity.v1.AuthService' -Method 'SignIn' -Body @{
    identifier = 'alice'
    password   = 'secret'
    client     = @{ platform = 'PLATFORM_ANDROID'; deviceName = 'Pixel 10' }
  }

# サービス単位のプロキシ
$auth = New-TokulyServiceClient -Client $client -Service 'tokuly.identity.v1.AuthService'
$auth.SignIn(@{ identifier = 'alice'; password = 'secret' })

# protoJSON の約束: lowerCamelCase、int64 は文字列、bytes は base64、
# Timestamp は RFC3339、enum は文字列名で渡します
Invoke-TokulyRpc -Client $client `
  -Service 'tokuly.social.v1.FollowService' -Method 'UpdateFollowPrefs' -Body @{
    userId = 'user-1'; muted = $true; muteSeconds = '3600'
  }

# server streaming は1フレームずつパイプラインに流します（全件bufferしません）
Invoke-TokulyGeoLocationWatchFriendLocations -Client $client | ForEach-Object {
  $_.location.userId
}

# エラーは TokulyConnectException として送出され、HTTP status / Connect code・
# message・details / response header / x-tokuly-error / 非JSON raw body を保持します
try {
  Invoke-TokulyRpc -Client $client `
    -Service 'tokuly.identity.v1.AuthService' -Method 'CheckHandle' `
    -Body @{ handle = 'x' }
} catch {
  $err = $_.Exception  # 型名 'TokulyConnectException' で判定してください
  "$($err.HttpStatusCode) $($err.ConnectCode) $($err.Reason) $($err.Message)"
}

# トークンプロバイダ（文字列の代わりに scriptblock も可）
$client2 = New-TokulyClient -BaseUrl $url -AccessToken { (Get-Secret TokulyToken -AsPlainText) }

# カタログ探索
Get-TokulyService
Get-TokulyRpc -Service 'tokuly.geo.v1.LocationService'
```

`examples/Example.ps1` に実行可能な例があります。オフラインモック相手に
動かせます。

## ビルド / 生成

生成ファイルは言語中立カタログから作られます。カタログ自体は protobuf
の `FileDescriptorSet` からビルドされます。

```powershell
pwsh -NoProfile -File sdk/powershell/tools/Generate.ps1
```

生成の流れ:

1. `proto/**` — protobuf 定義。
2. `sdk/ir/generate.py`（`buf` が必要）が `sdk/ir/descriptors.bin`、
   `sdk/ir/api.json`、`sdk/catalog/rpcs.json` をコンパイル済み
   `FileDescriptorSet` から作ります。`.proto` ソーステキストの parse は
   行いません。
3. `sdk/powershell/tools/Generate.ps1` は `sdk/catalog/rpcs.json` のみを
   読み、次の2ファイルを出力します。
   - `Generated/TokulyCatalog.ps1` — 全 service/RPC の
     `$Script:TokulyCatalog` hashtable（123 service / 1156 RPC、
     descriptor `42e2621c…f63f5d`）。
   - `Generated/TokulyMethods.ps1` — RPC ごとの薄い `Invoke-Tokuly*`
     ラッパー（1156 件）。

### 生成物の扱い

`Generated/` 配下はリポジトリにコミットします（合計約 775 KB。TypeScript
SDK の 4.2 MB より十分小さいです）。手編集は禁止で、全行が
`sdk/catalog/rpcs.json` から上記コマンドで再現できます。CI（`.github/
workflows/ci.yml` の `sdk-powershell` ジョブ）が再生成して差分があれば
失敗するので、コミット済みの生成物がカタログから黙って乖離することはあり
ません。カタログが更新されたら（RPC 追加・descriptor hash 変更など）、
ジェネレーターを再実行して結果を一緒にコミットしてください。

## テスト

オフライン契約テストです。Pester 不要、認証情報も不要です。

```powershell
pwsh -NoProfile -File sdk/powershell/tests/Contract.Tests.ps1
```

`tests/MockServer.ps1`（`sdk/contract/cases.json` のワイヤ挙動を再現する
`HttpListener` モック: unary、Connect JSON エラー、非 JSON ゲートウェイ
エラー、終了フレームエラー込みの Connect エンベロープ streaming）を起動
し、unary/streaming 輸送、エラー保持、header/path、カタログカバレッジ
（123 service / 1156 RPC / 4 server-streaming）、生成ラッパー、
service プロキシ、未知 service/method の拒否、scriptblock トークン
プロバイダ、応答型バリアント、逐次 streaming 到達を検証します。終了
コード 0 が全緑です。

同じ mock に対する end-to-end の実行例:

```powershell
pwsh -NoProfile -File sdk/powershell/tests/MockServer.ps1 -Port 18523 &
pwsh -NoProfile -File sdk/powershell/examples/Example.ps1 -BaseUrl http://127.0.0.1:18523
```

## 制約

- Tier 2 であり Tier 1 ではありません。payload は protoJSON hashtable
  のため静的な message 型はなく、フィールド単位の検証はサーバー側です。
  service/method の存在と streaming 種別は descriptor 由来カタログで
  ローカル検証します。
- Connect **JSON のみ** です。Connect binary protobuf には対応しません
  （encode するランタイムがありません）。
- Client/bidi streaming: IR は現在未定義です。追加された場合は輸送層の
  新規対応が必要です（未対応として明記し、黙って無視はしません）。
- `TokulyConnectException` はモジュールスコープから .NET 例外として
  throw されます。`catch [TokulyConnectException]` 型リテラルではなく
  `$_.Exception.GetType().Name` で判定してください（PowerShell モジュール
  の型可視性ルールによるものです）。

## サードパーティコード

この SDK はサードパーティコードをベンダーしておらず、外部モジュール依存
もありません。輸送層の依存は `System.Net.Http.HttpClient` のみで、これは
PowerShell 7 に付属の .NET ランタイムに含まれます。`Generated/` 配下は
上記のリポジトリ内ジェネレーターの出力です。したがって記載すべきベンダー
済みサードパーティライセンスはありません。

# Tokuly Perl SDK（日本語）

Tokuly Connect API の Perl クライアントです。**Tier 2: generated dynamic
SDK** として実装されています。`proto` テキストを直接読むことはせず、
protobuf compiler が検証した成果物（`sdk/ir/api.json`、
`sdk/catalog/rpcs.json`）だけからコード生成します。

この文書は英語版 `README.md` の日本語訳です。内容に差異がある場合、
英語版が正となります。

## 対応範囲

- **`sdk/catalog/rpcs.json` の全サービス / 全 RPC**をカバーします。代表的
  な RPC だけの手書きラッパーではありません。件数は API の現状に追従
  します（`perl script/generate.pl` がサービス数 / メソッド数を表示）。
- サービスごとに生成クラス
  （`Tokuly::Services::<Domain>::<V1>::<Service>`）があり、RPC ごとに
  `snake_case` メソッドが生えます（例: `$auth->sign_in({...})`）。
  `camelCase` / `PascalCase` 綴りでも呼べます。
- transport は Connect JSON（unary は `application/json`、streaming は
  `application/connect+json`）。`Content-Type` /
  `Connect-Protocol-Version: 1` / `Authorization: Bearer <token>` / 任意の
  `X-Tokuly-Client` を送信します。
- エラーは `Tokuly::Error` 例外として送出され、HTTP status・Connect
  `code` / `message` / `details`・response headers・`x-tokuly-error` の
  machine-readable reason・非 JSON ゲートウェイエラーの raw body を保持
  します。
- server-streaming は Connect envelope（1byte flags + 4byte big-endian
  length + payload）を **incremental に decode** し、`on_message`
  コールバックで逐次配送します。end-stream frame の構造化エラーも
  `Tokuly::Error` になります。
- 依存は Perl コアモジュールのみ（`HTTP::Tiny`、`JSON::PP`、
  `Test::More`、`IO::Socket::INET`、`File::Temp` 等）です。Perl に
  maintained な protobuf runtime/generator が存在しないため、リクエスト/
  レスポンスは protoJSON の hashref として扱い、**型付き message クラス
  は提供しません**（Tier 2 の dynamic 方式）。送信前の構造 validation は
  descriptor 由来のメタデータ（`Tokuly::Schema` +
  `Tokuly::Validation`）で行えます。

## インストール / ビルド / テスト

```bash
cd sdk/perl
perl script/generate.pl     # クライアントツリーを再生成（下記参照）
perl Makefile.PL && make    # ビルド（Makefile.PL が先に再生成します）
make test                   # = prove -Ilib -It/lib t/
# または直接:
prove -Ilib -It/lib t/
perl examples/basic.pl      # 資格情報なしで動作する最小例（内蔵 mock 使用）
perl examples/streaming.pl  # server-streaming の例（同上）
```

`script/generate.pl` は Perl コアモジュールだけで動作します。この SDK
のビルドやテストに `protoc`、`buf`、CPAN からのダウンロードは不要です。

テストは実 Tokuly サーバも認証情報も不要です。`t/lib/ContractMock.pm`
が `sdk/contract/cases.json` のベクターで駆動する fork 型の mock HTTP
サーバを立て、`t/contract.t` が path・header・token・protoJSON 往復・
error 保持・stream frame を検証します。`t/catalog.t` は生成物の surface
全体を `sdk/catalog/rpcs.json` / `sdk/ir/api.json` と照合します（サー
ビス/RPC 件数、path、kind、descriptor SHA）。`t/validation.t` は
descriptor 駆動 validation を検査します。

## 例

英語版 `README.md` の Example と `examples/` を参照してください。API
は同一です。

```perl
use Tokuly::Client;
use Tokuly::Error;

my $client = Tokuly::Client->new(
    base_url        => 'https://api.tokuly.example',
    access_token    => $ENV{TOKULY_ACCESS_TOKEN},  # 文字列または sub { ... } も可
    client_platform => 'my-app/1.0 perl',
    timeout         => 10,                        # 秒。Connect-Timeout-Ms としても送信
    validate        => 1,                         # 送信前に descriptor 由来の検証を行う
);

my $auth = $client->service('tokuly.identity.v1.AuthService');
my $res  = $auth->sign_in({ identifier => 'alice', password => 'secret' });
```

## サポート tier と制約

- Tier 2（generated dynamic SDK）。Perl に maintained な protobuf
  generator/runtime がないため、generated protobuf 型・Connect binary に
  は対応しません。
- リクエスト/レスポンスのキーは protoJSON（lowerCamelCase）のまま透過し
  ます。`int64` は文字列、`bytes` は base64、`enum` は名前文字列（数値も
  可）、`Timestamp` は RFC3339 文字列として扱います。
- `validate => 1` の検証は構造的（未知フィールド・型・repeated・map・
  enum 値）であり、値域や `oneof` の排他までは見ません。サーバが最終的
  な正とします。
- compression 付き envelope は未対応（受信したら protocol error）。
  現状の API に client-streaming / bidi-streaming RPC は存在しません
  （将来 IR の `kind` が増えたら拡張点）。
- 同期 I/O のみです。timeout は送信・受信全体に適用されます
  （cancellation API はありません）。

## 再生成と生成コードの方針

クライアントツリー（`lib/Tokuly/Catalog.pm`、`lib/Tokuly/Schema.pm`、
`lib/Tokuly/Services/...` のサービス別クラス群）は**ビルド時に生成さ
れ、git には commit しません**。monorepo 内では `perl Makefile.PL` が
`script/generate.pl` を自動実行し、CI もテスト前に再生成します。

```bash
cd sdk && python3 ir/generate.py   # IR / catalog を proto から更新
cd perl && perl script/generate.pl  # Catalog.pm / Schema.pm / Services/* を再生成
```

生成は reproducible です。同一入力からは常にバイト単位で同一の出力が
得られ（generator を2回実行して同一性を検証済み）、入力は compiler が
検証した `sdk/ir/api.json` / `sdk/catalog/rpcs.json` のみ（`.proto` テ
キストは読みません）で、両 spec の descriptor SHA 一致を generator が
検査します。生成物が catalog と食い違えば `t/catalog.t` が失敗します。

## サードパーティコードとライセンス

この SDK はサードパーティコードを vendoring していません。依存はすべ
て Perl コアモジュールです。SDK 自体はリポジトリルートの `LICENSE`
ファイル記載の MIT ライセンスで配布されます。

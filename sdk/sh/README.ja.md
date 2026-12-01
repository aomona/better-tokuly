# Tokuly sh SDK（日本語）

POSIXシェル（`sh` / `dash` / `bash`）向けのTokuly APIクライアントです。
依存するのは `curl`・`jq` のみで、server-streamingの受信にだけ `python3` を使います。

> **サポートTier: Tier 3（transport/bindings）**
> シェルに実用的なprotobuf生成器・ランタイムは存在しないため、本SDKは
> **型付きSDKではありません**。リクエスト/レスポンスはprotoJSONオブジェクト
> （lowerCamelCase、[`sdk/ir/api.json`](../ir/api.json)の命名に従う）をそのまま
> 送受信します。Tier 1のような生成型・typed service clientは提供しません。
> 全service/RPCのカバレッジとwire互換性はTier 1と同等であることを目指します。

- 対象: `sdk/catalog/rpcs.json` の **123 service / 1156 RPC** をすべて呼び出せます
  （生成テーブル `generated/rpcs.sh` が機械的にカバー）。
- transport: Connect **JSON**（unary: `application/json` / streaming:
  `application/connect+json`）。Connect binary（proto）はシェルでは扱いません。
- unaryとserver-streaming（4件）に対応。client/bidi streamingは現行protoに
  存在しません（将来増えた場合はIRの`kind`拡張に追従します）。
- エラーは例外ではなく**JSONエラーメッセージ＋非ゼロexit**で返します。
  HTTP status・Connect `code`/`message`/`details`・response metadata・
  `x-tokuly-error`・非JSON bodyのraw textをすべて保持します。

英語の説明は [README.md](README.md) が正本です。

## 必要条件 / Requirements

- POSIX `sh`（`dash`・`bash`で動作確認）、`curl`、`jq`
- `python3`（server-streamingのエンベロープ復号のみに使用。unaryのみなら不要）
- ビルド不要。`protoc`/`buf`/Node.js不要。

## インストール / Install

```sh
# このディレクトリをそのまま使う（コピーでも可）
export PATH="$PWD/sdk/sh/bin:$PATH"
chmod +x sdk/sh/bin/tokuly
```

## 設定 / Configuration

```sh
export TOKULY_BASE_URL="https://api.tokuly.example"  # 必須
export TOKULY_TOKEN="..."                            # Bearer token（または TOKULY_ACCESS_TOKEN）
export TOKULY_TIMEOUT="30"                           # 秒（curl --max-time）
export TOKULY_CLIENT_PLATFORM="my-cli/1.0"           # X-Tokuly-Client（省略時は sh-sdk/0.1.0）
export TOKULY_EXTRA_HEADERS="X-Foo: bar"             # 改行区切りで追加ヘッダ
```

## 使い方 / Usage

```sh
# サービス・メソッドの列挙（生成カタログから）
tokuly list-services
tokuly list-methods tokuly.identity.v1.AuthService
tokuly describe tokuly.identity.v1.AuthService/CheckHandle

# unary 呼び出し（bodyはJSONリテラル / @file / -（stdin））
tokuly call tokuly.identity.v1.AuthService GetAuthCapabilities
tokuly call tokuly.identity.v1.AuthService CheckHandle '{"handle":"alice"}'
tokuly call tokuly.identity.v1.AuthService CheckHandle --field handle=alice --pretty
echo '{"handle":"alice"}' | tokuly call tokuly.identity.v1.AuthService CheckHandle -

# server-streaming（各メッセージをJSON 1行ずつ、到着順に逐次出力）
tokuly stream tokuly.geo.v1.LocationService WatchFriendLocations '{}'
```

ライブラリとして自スクリプトから使う場合：

```sh
TOKULY_LIB_DIR=/path/to/sdk/sh/lib
. "$TOKULY_LIB_DIR/tokuly.sh"
export TOKULY_BASE_URL=... TOKULY_TOKEN=...

tokuly_call tokuly.identity.v1.AuthService GetAuthCapabilities '{}'
tokuly_stream tokuly.geo.v1.LocationService WatchFriendLocations '{}' |
  while IFS= read -r line; do printf '%s\n' "$line"; done
```

## protoJSONの約束 / protoJSON conventions

フィールド名はprotoのsnake_caseではなく**lowerCamelCase**で送受信します
（例: `deviceName`、`passkeysAvailable`）。SDKは名前変換や検証をせず、
オブジェクトを透過的に送ります。主要な型の表現は共通仕様どおりです：

| 型 | 表現 |
| --- | --- |
| `int64`/`uint64` | JSON文字列（例: `"3600"`） |
| `bytes` | base64文字列（例: `"AQID"`） |
| `Timestamp` | RFC 3339文字列（例: `"2026-12-01T10:00:00Z"`） |
| `enum` | シンボル名文字列（例: `"PLATFORM_ANDROID"`） |
| `repeated` | JSON配列、`map`はJSONオブジェクト |
| `oneof` | 設定したメンバだけを含む（契約テストでは`questionId`など） |

## エラー / Errors

失敗時はexit 1（使い方・設定ミスはexit 2）で、stderrに次のエンベロープを
1行で出します。`reason`は`x-tokuly-error`ヘッダーの値です。

```json
{"httpStatus":429,"code":"resource_exhausted","message":"too many handle checks",
 "details":[{"type":"google.protobuf.StringValue","value":"RATE_LIMITED"}],
 "reason":"RATE_LIMITED","headers":{"content-type":"application/json", "...": "..."},
 "rawBody":"{\"code\": ...}"}
```

- Connectエラー（非2xxのJSON body）: `code`/`message`/`details`を保持。
- ゲートウェイ異常（非JSON body）: `code`/`message`はnull、`rawBody`に原文。
- streaming終端エラー: end frameの`error`を同じ形でstderrに出しexit 1。
- transport異常（接続失敗・壊れたframe）: `code`はnull、`message`に理由、exitは
  1（curl失敗）または2（frame異常）。

## テスト / Tests

実クレデンシャル不要。`sdk/contract/cases.json`のベクターをPython標準
ライブラリ製モックで再現し、46項目を検証します。

```sh
sh sdk/sh/tests/test.sh        # bash / dash でも可
```

検証内容：カタログ完全性（123 service / 1156 RPC・全RPC種別）、空unary・bearer・
Connectヘッダ・lowerCamelCase、nested・enum・repeated・int64・bytes・
Timestamp・oneof、Connectエラー（code/message/details/`x-tokuly-error`）、
非JSONゲートウェイエラー、streaming成功（2件・incremental性の実証含む）と
終端エラー、未知service/method・不正JSONのexit 2、CLIの`--field`/
`--body-file`/`--pretty`。

## 例 / Examples

```sh
sh sdk/sh/examples/example.sh   # unary（内蔵モックで自走、クレデンシャル不要）
sh sdk/sh/examples/stream.sh    # server-streaming
```

## 再生成 / Regeneration

`generated/rpcs.sh`は`sdk/catalog/rpcs.json`からのみ生成します
（`.proto`の正規表現読みは禁止、という共通規則どおり）。コミット済みなのは、
シェルにインストール時生成フェーズがなく、素のcheckoutで動く必要があるためです。
サイズは約550KBで、CI（`.github/workflows/ci.yml`の`sdk-sh`）が再生成して
差分を検出するので、カタログとの乖離は起こりません。

```sh
cd sdk/sh && sh tools/generate.sh
```

`sdk/ir/generate.py`でproto更新後にcatalogが変わったら再実行してください。
生成物の先頭にdescriptor SHAが記録されます。再実行はバイト同一です。

## サードパーティコード / Third-party code

本SDKにベンダーされたサードパーティコードはありません。`tokuly.sh`、
`decode_stream.py`、`generate.sh`、`mock_server.py`、`test.sh`、examplesは
すべて本リポジトリのために書かれたもので、実行時に必要なのはシステムの
`curl`・`jq`（streamingのみ`python3`）だけです。列挙すべきベンダーライセンスは
ありません。`generated/rpcs.sh`は`tools/generate.sh`が`sdk/catalog/rpcs.json`
から作った機械出力であり、サードパーティのソースではありません。

## 制約・Tier注記 / Limitations (Tier 3)

- 型付きメッセージ・typed clientなし。フィールドの検証・デフォルト・
  `oneof`排他などは行いません（サーバがConnectエラーで応答します）。
- Connect binary（`application/proto`）非対応。JSON transportのみです。
- streamingは`application/connect+json`のdata/end frameを復号します。
  圧縮frame（flag 0x01）は未対応でtransportエラーになります。
- トークンリフレッシュ回転はSDK外（呼び出し側で`TOKULY_TOKEN`を更新）。
- キャンセルは`TOKULY_TIMEOUT`（秒）。`--max-time`未満の個別キャンセルAPIなし。

## ディレクトリ構成 / Layout

```text
sdk/sh/
  bin/tokuly            CLI（POSIX sh）
  lib/tokuly.sh         ライブラリ本体（sourceして使う）
  lib/decode_stream.py  Connect streamingエンベロープ復号（逐次出力）
  generated/rpcs.sh     生成カタログ（123 service / 1156 RPC）
  tools/generate.sh     再生成スクリプト（python3標準ライブラリのみ）
  examples/             最小例（内蔵モックで自走）
  tests/test.sh         smoke/contractテスト（46項目）
  tests/mock_server.py  契約モック（Python標準ライブラリのみ）
```

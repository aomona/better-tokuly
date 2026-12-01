# Tokuly Brainfuck SDK（Tier 3: transport/bindings）

> 型付き protobuf SDK ではありません。Brainfuck に protobuf runtime・ソケット・JSON が存在しないため、
> 本 SDK は **transport/bindings** として「Brainfuck プログラムがリクエストを組み立て、ホストブリッジが Connect 送受信する」構成を取ります。
> 対応範囲（123 サービス / 1156 RPC、unary + server-streaming、エラー保持）は Tier 1 と同等です。
>
> This document is the Japanese translation. English is the primary
> documentation: see [README.md](README.md).

## 構成

```text
sdk/brainfuck/
  src/tokuly.b          Brainfuck コア: リクエストエンベロープを出力する純粋 Brainfuck プログラム
  src/empty_body.b      空 protoJSON ボディ `{}` を出力する Brainfuck プログラム
  interpreter/bf.py     依存ゼロの Brainfuck インタプリタ（テスト・ブリッジ内蔵）
  host/client.py        Connect JSON クライアント（unary + server-streaming、stdlib のみ）
  host/errors.py        TokulyError（status / code / message / details / headers / reason / raw）
  host/bridge.py        Brainfuck 実行→リクエストボディ化（Brainfuck を呼び出し経路に入れる）
  host/framing.py       Connect streaming エンベロープの増分配信デコード
  generated/clients.py  123 サービスクラス × 1156 メソッド（rpcs.json から生成）
  generated/services.b  全 RPC 表（実行可能な Brainfuck として有効なカタログ）
  generated/manifest.json 生成スナップショット（descriptor SHA・件数）
  tools/generate.py     再生成スクリプト（入力は descriptor 由来の sdk/catalog/rpcs.json のみ）
  examples/hello.b      最小 Brainfuck 例（エンベロープ出力）
  examples/hello.py     hello.b を実行して unary RPC を呼ぶ例
  examples/streaming.py server-streaming を逐次受信する例
  tests/                インタプリタ単体・contract・coverage テスト＋stdlib モック
  cli.py                シェルバインディング（call / stream）
```

## 動作モデル

1. Brainfuck プログラムの stdout が UTF-8 の JSON（protoJSON リクエストボディ）、
   または 2 行エンベロープ `<service>/<method>\n<json>` になります。
2. `host/bridge.py` がバンドルしたインタプリタで `.b` を実行し、stdout を JSON として解釈します。
3. `host/client.py`（Python 標準ライブラリのみ）が `POST {baseUrl}/{service}/{method}` を送ります。
   - unary: `content-type: application/json` + `connect-protocol-version: 1`
   - server-streaming: `content-type: application/connect+json`、エンベロープを逐次デコード（全件バッファ後に yield しません）
   - `Authorization: Bearer <token>`（固定文字列または provider 関数）、`X-Tokuly-Client` も送信可
   - protoJSON は lowerCamelCase・int64 文字列・bytes base64・enum 名・Timestamp をそのまま透過させます
4. 失敗は例外 `TokulyError` になります（通常値として返しません）。
   HTTP status・Connect `code`/`message`/`details`・response headers・`x-tokuly-error`（`reason`）・非 JSON の raw ボディを保持します。

## 必要条件

- Python 3.10+（標準ライブラリのみ、追加パッケージ不要）
- Brainfuck 処理系の別途インストールは不要（`interpreter/bf.py` 内蔵）
- 実サーバ通信には Tokuly の base URL と access token が必要。テストは認証不要のローカルモックで行います

## インストール・ビルド・テスト

```bash
cd sdk/brainfuck
python3 tools/generate.py          # 再生成（descriptor 由来カタログからのみ生成）
python3 tools/generate.py --check # ドリフト検査（CI でも実行）
python3 run_tests.py               # 全テスト（stdlib のみ、認証不要）
python3 examples/hello.py          # 最小例（未設定時はローカルモックを使用）
python3 examples/streaming.py      # ストリーミング例
```

## 使い方（抜粋）

```python
from host.client import TokulyClient
from host.bridge import execute_file, parse_envelope
from generated import clients as gen

client = TokulyClient("https://api.tokuly.example", access_token="TOKEN")

# 低レベル API（全 RPC 到達可能）
client.call("tokuly.identity.v1.AuthService", "GetAuthCapabilities", {})
for msg in client.stream("tokuly.geo.v1.LocationService", "WatchFriendLocations", {}):
    print(msg)

# 生成サービス API
auth = gen.SERVICES["tokuly.identity.v1.AuthService"](client)
auth.get_auth_capabilities({})

# Brainfuck プログラムがボディを組み立てる
service, method, body = parse_envelope(execute_file("examples/hello.b"))
client.call(service, method, body)
```

```bash
# シェルから
python3 cli.py --base-url https://api.tokuly.example --token TOKEN \
  call tokuly.identity.v1.AuthService GetAuthCapabilities '{}'
python3 cli.py --base-url ... stream tokuly.geo.v1.LocationService WatchFriendLocations '{}'
```

## 生成物の扱い（方針）

`generated/`（`clients.py`・`services.b`・`manifest.json`）および小さな `.b`
エミッタ（`src/*.b`・`examples/hello.b`）は、インストール時に作るのではなく
**コミット**しています。

- 合計約 370 KB であり、差分としてレビュー可能な大きさです。
- すべて単一の source of truth（descriptor 由来カタログ）から Python 標準
  ライブラリのみで再現できます（`python3 tools/generate.py`）。`.proto`
  テキストの parse や正規表現は使いません。生成チェーンは
  `proto/tokuly -> sdk/ir/descriptors.bin -> sdk/ir/api.json ->
  sdk/catalog/rpcs.json -> tools/generate.py` です。
- CI が最新であることを保証します。`sdk-brainfuck` ジョブは
  `python3 sdk/brainfuck/tools/generate.py --check` を実行し、ドリフトが
  あれば失敗します（TypeScript SDK の `src/gen` と同じ方式です）。
- coverage テストも毎回カタログと生成物を突き合わせます（サービス件数・
  メソッド件数・descriptor SHA・全 RPC 到達可否・streaming 種別・リクエスト
  パス）。件数をハードコードしていないため、古い生成物はローカルでも失敗
  します。

## サポート tier と制限（明示）

- **Tier 3 transport/bindings**。`generated protobuf 型`・`typed service client`・`Connect binary` は提供しません。
  理由: Brainfuck 言語に protobuf generator・runtime・ソケット・非同期が存在せず、純粋 Brainfuck だけで
  TLS/HTTP・バイナリ protobuf・Connect エンベロープを実装することは現実的に不可能です。
- リクエスト/レスポンスボディは protoJSON オブジェクト（dict）として扱い、バリデーションは
  descriptor 由来カタログの service/method/kind 照合＋透過転送で行います。フィールド単位の型検証はしません。
- streaming は同期イテレータです。cancellation は `close()` 的 API ではなく反復の中断で行います。
  refresh-token 自動更新はしません（provider 関数で注入可能）。
- 純粋 Brainfuck のみで完結するスタンドアロン SDK は不可能であり、本 SDK の Brainfuck 部分は
  リクエスト組み立て（`.b`）＋カタログ（`services.b`）＋実行エンジン（`bf.py`）です。wire 送受信はホストブリッジが担います。

## サードパーティコードとライセンス

本 SDK に**ベンダー同梱のサードパーティコードはありません**。インタプリタ・
ホストブリッジ・テスト・モックサーバ・サンプル・ジェネレータはすべて本リ
ポジトリのために書かれたもので、Python 標準ライブラリのみを使います（イ
ンストールすべき依存も、追跡すべき推移ライセンスもありません）。
`generated/` 配下は本リポジトリ自身の protobuf descriptor から
`tools/generate.py` で生成したものです。リポジトリ自体は MIT ライセンスで
す（ルートの `LICENSE` を参照）。

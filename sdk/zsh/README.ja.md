# Tokuly SDK for zsh（日本語）

Tokuly API 用の zsh SDK（Tier 3: transport/bindings）です。`zsh`・`curl`・
`jq`・`python3`（標準ライブラリのみ）に依存し、Connect JSON プロトコルで
全 123 service / 1156 RPC を呼び出せます。生成ラッパーは
`sdk/catalog/rpcs.json`（protobuf compiler 由来の descriptor から生成）から
作られ、`.proto` テキストの独自パースは行いません。

英語ドキュメント（正本）は [README.md](README.md) です。

## 要件 / Requirements

- zsh 5.8+（開発・テストは 5.8.1）
- `curl`、`jq`、`python3`（標準ライブラリのみ使用）
- ネットワークは `https://api.tokuly.example`（環境変数で変更可）

## インストール / Install

コピーするだけで使えます。利用側のスクリプトの先頭で次を読み込みます：

```zsh
source /path/to/sdk/zsh/lib/tokuly.zsh
source /path/to/sdk/zsh/generated/services.zsh

export TOKULY_BASE_URL="https://api.tokuly.example"
export TOKULY_TOKEN="tok_..."        # または --token / tokuly::configure
```

## 使い方 / Usage

```zsh
# 汎用ディスパッチャ（unary）
tokuly::call tokuly.identity.v1.AuthService GetAuthCapabilities '{}'

# 生成済みラッパー（全 1156 RPC 分。unary は tokuly::call に委譲）
tokuly__tokuly_identity_v1_AuthService__SignIn '{"identifier":"alice","password":"secret"}'

# ファイル・標準入力からのボディ
tokuly::call tokuly.spaces.v1.SpaceService UpdateSpace @body.json
echo '{"handle":"alice"}' | tokuly__tokuly_identity_v1_AuthService__CheckHandle

# サーバー発見
tokuly::services                                   # 全 service 名
tokuly::methods tokuly.geo.v1.LocationService      # Method・kind・型の一覧

# 設定
tokuly::configure --base-url https://api.tokuly.example --token tok_... --timeout 10
```

単発の呼び出しには `--token`、`--base-url`、`--timeout`、`--header`、
`--output`、`--raw` で設定を上書きできます。

### サーバーストリーミング / Server streaming

レスポンスは Connect envelope（`0x00` data / `0x02` end）を `curl | python3`
のパイプで増分デコードし、1 メッセージずつ compact JSON を1行で出力します
（全件バッファしません）。

```zsh
# 到着順に表示
tokuly__tokuly_geo_v1_LocationService__WatchFriendLocations '{}'

# メッセージごとにコールバック（現在のシェルで eval される）
tokuly::call_stream tokuly.geo.v1.LocationService WatchFriendLocations '{}' \
  --each 'jq -r .location.userId'
```

## エラー / Errors

zsh に例外はないため、失敗時は終了コード + 標準エラー出力 + グローバル変数
で伝えます：

| 終了コード | 意味 |
| --- | --- |
| 0 | 成功（応答ボディを stdout に出力） |
| 1 | 通信エラー（curl 失敗、タイムアウト、不正な JSON ボディ、未知の RPC） |
| 10 | Connect/ゲートウェイエラー（HTTP status 付き） |
| 11 | ストリーミング end-frame エラー |

`TOKULY_LAST_STATUS`（HTTP status）、`TOKULY_LAST_CODE` / `TOKULY_LAST_MESSAGE`
/ `TOKULY_LAST_DETAILS`（Connect の `code` / `message` / `details`）、
`TOKULY_LAST_REASON`（`x-tokuly-error` ヘッダ）、`TOKULY_LAST_RAW`（非 JSON
エラーの生ボディ）、`TOKULY_LAST_PATH`（要求パス）が設定されます。
`TOKULY_LAST_*` はコマンド置換のサブシェル内では親に伝搬しないため、エラー
詳細を読む場合は置換なしで呼び出してください。`tokuly::reset_last` で
クリアできます。

## テスト / Tests

実認証情報は不要です。`tests/mock_server.py`（Python 標準ライブラリのみ）が
`sdk/contract/cases.json` の全 10 ケースを再生します。

```zsh
zsh tests/smoke_test.zsh      # 構文・カバレッジ数・envelope往復・generate --check
zsh tests/contract_test.zsh   # mock に対する wire 検証
```

## 再生成 / Regeneration

```bash
python3 sdk/zsh/tools/generate.py          # generated/services.zsh を再生成
python3 sdk/zsh/tools/generate.py --check  # ドリフト検出（CI 用）
```

生成物ポリシー：`generated/services.zsh`（約 900 KB。RPC ごとの薄いラッパー
+ カタログメタデータ）は TypeScript SDK と同じ方針でコミットしています。
CI（`.github/workflows/ci.yml` の `SDK: zsh` ジョブ）が再生成して差分が
あれば失敗します。ジェネレータはコンパイラ由来のカタログ
`sdk/catalog/rpcs.json`（`sdk/ir/generate.py` の出力）のみを読み、標準
ライブラリの `python3` だけで再現できます。

## サードパーティ / Third-party software

この SDK にベンダードされたサードパーティコードやバンドル依存はありません。
必要なのはシステムツールの `zsh`・`curl`・`jq`・`python3` のみです。
`sdk/zsh/` 以下のファイルはすべて Tokuly のオリジナルコードか上記
ジェネレータの出力であり、追加の帰属表示は不要です。

## 対応範囲と制約 / Support tier notes

- Tier 3（transport/bindings）。「型付き SDK」ではありません：
  リクエスト/レスポンスは protoJSON オブジェクト（lowerCamelCase のまま透過）
  で扱い、descriptor 由来の型検証は行いません。
- Unary 1152 件 + server-streaming 4 件の全 RPC に生成ラッパーがあります
  （`TOKULY_RPC_KIND` で種別を保持）。
- Connect binary（proto バイナリ）は未対応で、Connect JSON のみを使用します。
- 認証は Bearer token（固定文字列）のみで、refresh token rotation は行いません。
- ストリーミングの frame decode は増分ですが、transport 自体は `curl` に
  依存します。
- zsh の予約語に注意：`path`・`status` は特殊変数のため SDK 内部では
  `rpc_path`・`http_status` を使います。同様の名前を自作関数で `local`
  しないでください。

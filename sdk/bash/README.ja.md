# Tokuly Bash SDK

Tokuly 公開 API 用の Bash クライアント (Tier 3 トランスポート・バインディング)。
`curl` + `jq` (+ ストリーミング受信用の `python3` 標準ライブラリのみ) で
Connect JSON プロトコルを話します。

> Tier 3 の位置づけ: bash に静的 protobuf ランタイムは存在しないため、
> この SDK は「型付き SDK」を名乗りません。リクエスト/レスポンスボディは
> protoJSON オブジェクト (フィールド名は lowerCamelCase、int64 は文字列、
> bytes は base64、Timestamp は RFC 3339、enum は名前文字列、oneof は単一
> メンバ) として扱います。API 全面 (123 サービス / 1156 RPC) の呼び出しと、
> Connect エラー情報の保持がこの SDK の責務です。

## 必要条件

- `bash` 4 以上 (`assoc` 配列を使用)
- `curl`
- `jq`
- `python3` (標準ライブラリのみ使用。server-streaming の受信に必要。unary のみなら不要)

## インストール

コピーするだけです。依存パッケージの取得は不要です。

```bash
git clone <tokuly-repo-url>   # または既存 checkout を使用
export TOKULY_SDK_BASH=/path/to/sdk/bash
source "$TOKULY_SDK_BASH/lib/tokuly.sh"
```

## 使い方

```bash
source sdk/bash/lib/tokuly.sh

export TOKULY_BASE_URL="https://api.tokuly.example"  # 末尾スラッシュなし
export TOKULY_TOKEN="your-access-token"               # 未設定なら Authorization は送らない
export TOKULY_TIMEOUT=30

# unary 呼び出し (レスポンス protoJSON を stdout に出力)
tokuly_call "tokuly.identity.v1.AuthService" "SignIn" \
  '{"identifier":"alice","password":"secret","client":{"platform":"PLATFORM_ANDROID"}}'

# ファイル / stdin からボディを読む
tokuly_call "tokuly.spaces.v1.SpaceService" "UpdateSpace" @body.json
cat body.json | tokuly_call "tokuly.spaces.v1.SpaceService" "UpdateSpace" -

# server-streaming (1 メッセージ = 1 行の JSON を逐次出力。最後まで溜めない)
tokuly_call_stream "tokuly.geo.v1.LocationService" "WatchFriendLocations" '{}' \
  | while IFS= read -r msg; do echo "$msg" | jq -r '.location.userId'; done

# コールバック形式 (各メッセージを標準入力に受け取るコマンドを実行)
tokuly_call_stream "tokuly.geo.v1.LocationService" "WatchFriendLocations" '{}' \
  'jq -r .location.userId'
```

カタログ照会 (全サービス/メソッドは `generated/services.sh` から生成):

```bash
tokuly_list_services                                   # 123 件
tokuly_list_methods "tokuly.identity.v1.AuthService"   # メソッド一覧
tokuly_method_info "tokuly.geo.v1.LocationService" "WatchFriendLocations"
```

CLI (`bin/tokuly`) も同等に使えます:

```bash
bin/tokuly --base-url https://api.tokuly.example --token "$TOKEN" \
  tokuly.identity.v1.AuthService/SignIn '{"identifier":"alice"}'
bin/tokuly --list-services
bin/tokuly --describe tokuly.geo.v1.LocationService/WatchFriendLocations
bin/tokuly --stream tokuly.geo.v1.LocationService/WatchFriendLocations '{}'
```

より完全な例は [`examples/minimal.sh`](examples/minimal.sh) と
[`examples/streaming.sh`](examples/streaming.sh) を参照してください。

## テスト

実クレデンシャル不要。stdlib のみのモックサーバ (`tests/mock-server.py`、
`sdk/contract/cases.json` のベクターを配信) に対して実行します。

```bash
bash sdk/bash/tests/contract-test.sh
```

46 アサーション: 空 unary・bearer token・Connect ヘッダ・パス・lowerCamelCase・
nested・enum・repeated・int64(文字列)・bytes(base64)・Timestamp・oneof・
Connect エラー (status/code/message/details/`x-tokuly-error`)・
非 JSON ゲートウェイエラー (status + raw body)・
ストリーミング成功 (2 メッセージ + end frame)・
ストリーミング end-frame エラー・カタログ件数・CLI スモーク。

## 生成コードの再生成

`.proto` を直接読まず、protobuf コンパイラ由来の `sdk/catalog/rpcs.json`
から生成します。proto 更新後は:

```bash
python3 sdk/ir/generate.py        # IR / カタログの再生成 (repo 共通)
python3 sdk/bash/tools/generate.py  # sdk/bash/generated/services.sh の再生成
```

`generated/services.sh` はコミットします。手書き修正は禁止です。
コミットする方針の理由: `generated/services.sh` は唯一の生成ファイルであり、
約 520 KB の参照テーブルでビルド手順を必要としないため、
意図的にコミットしています (`bash`/`curl`/`jq` のみで source でき、
パッケージの取得は不要です)。`sdk-bash` CI ジョブが現行カタログから再生成し、
差分があれば失敗するため、古い生成物の混入は検出されます。

サードパーティ製コードのベンダリングはありません。`lib/tokuly.sh`、
`lib/tokuly-stream-decode.py`、`tests/mock-server.py`、`bin/tokuly`、
`tools/generate.py` はすべて本リポジトリのために書かれたものです。
リポジトリの他部分と同様、本 SDK にはトップレベルの
[`LICENSE`](../../LICENSE) が適用されます。
ランタイムに取得すべきパッケージ依存はありません
(`bash` 4+、`curl`、`jq`、ストリーミング用の標準ライブラリのみの `python3`)。

## エラー

Connect エラーは例外ではなく、終了ステータス + 構造化 JSON で返します
(レスポンスメタデータ/`x-tokuly-error`/非 JSON raw body を失いません)。

| 終了コード | 意味 |
| --- | --- |
| 0 | 成功 |
| 2 | 使い方エラー / カタログ検証エラー (未知の service/method など) |
| 10 | トランスポート失敗 (curl エラー、タイムアウト、フレーム破損) |
| 20 | Connect エラー応答 (unary) |
| 21 | 非 JSON ゲートウェイエラー |
| 30 | ストリーミング end-stream エラー |

エラー JSON (stderr と `$TOKULY_LAST_ERROR_JSON` に設定):

```json
{"httpStatus":429,"code":"resource_exhausted","message":"too many handle checks",
 "details":[{"type":"google.protobuf.StringValue","value":"RATE_LIMITED"}],
 "reason":"RATE_LIMITED","rawBody":"..."}
```

直近呼び出しの状態: `$TOKULY_LAST_STATUS` / `$TOKULY_LAST_CODE` /
`$TOKULY_LAST_MESSAGE` / `$TOKULY_LAST_REASON` (`x-tokuly-error`) /
`$TOKULY_LAST_RAW_BODY` / `$TOKULY_LAST_RESPONSE_HEADERS`。

注意: コマンド置換 `$(tokuly_call ...)` はサブシェルになるため
`TOKULY_LAST_*` は親シェルに残りません。変数が必要な場合は
リダイレクト形式 (`tokuly_call ... >out 2>err`) で呼んでください。

## 対応範囲と制約 (Tier 3)

- 対応: 全 1156 RPC (unary 1152 + server-streaming 4)。Connect JSON。
  Connect binary (proto バイナリ) は bash に適したランタイムがないため非対応。
- client/bidi streaming: 現行 proto に存在しないため、`kind` 拡張時に
  `generated/services.sh` の再生成で追従する設計です (現状は catalog 検証で弾きます)。
- 認証: `Authorization: Bearer` 固定トークン。refresh token rotation は
  SDK 外 (呼び出し側) で行ってください。
- キャンセル/タイムアウト: `TOKULY_TIMEOUT` (curl `--max-time`)。
  ストリーミング中の協調キャンセルは `kill` / パイプ切断で行います。
- 将来 proto に追加された RPC は `TOKULY_ALLOW_UNKNOWN=1`
  (または `--allow-unknown`) でカタログ検証を迂回して呼べます。
  例外ではなく縮退動作であり、README に明示しています。
- proto 由来の descriptor ハッシュは `generated/services.sh` 先頭
  (`TOKULY_DESCRIPTOR_SHA256`) に記録し、`sdk/catalog/rpcs.json` と照合できます。

English version: [`README.md`](README.md).

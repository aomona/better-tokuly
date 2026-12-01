# Tokuly Lua SDK（日本語）

> This is the Japanese translation. [README.md](README.md) (English) is the
> authoritative document; if they disagree, the English version wins.

Lua 向け Tokuly API クライアント（Connect JSON / Tier 2 generated dynamic SDK）。
`proto/tokuly` の公開 API 全体（123 services / 1156 RPCs: unary 1152 件、server streaming 4 件）をカバーします。

> **Tier 2: generated dynamic SDK** — Lua には保守された protobuf ランタイムが存在しないため、
> 静的生成メッセージ型ではなく、コンパイラ検証済み descriptor（`sdk/ir/api.json`）由来の
> 生成スキーマでリクエストを検証・正規化する dynamic message 方式を取ります。
> 型付き公開 SDK の完成形（Tier 1）ではありません。この制限は意図的なもので、以下に明記します。

## 要件

- Lua 5.1 以降（5.1 / 5.3 で動作確認。LuaJIT を含む 5.1+ 向けに記述）
- 依存ライブラリなし（pure Lua のみ）。任意:
  - `luasocket`（デフォルト HTTP transport。用がなければ `perform` を注入）
  - `curl` CLI（`transport.curl_adapter()` 用、E2E 検証用）

## インストール / ビルド

```bash
cd sdk/lua
# そのまま使う（src/ を package.path に追加）
lua5.4 -e "package.path='src/?.lua;src/?/init.lua;'..package.path" examples/main.lua

# luarocks がある場合
luarocks make tokuly-0.1.0-1.rockspec
```

生成コードの再生成（`sdk/ir/api.json`・`sdk/catalog/rpcs.json` が正本。`.proto` テキストは読みません）:

```bash
python3 sdk/lua/tools/generate.py          # catalog.lua + schema.lua を再生成
python3 sdk/lua/tools/generate.py --check  # ドリフト検査（CI 用）
```

## 生成コードの方針

`src/tokuly/catalog.lua`（サービス/RPC 索引）と `src/tokuly/schema.lua`
（検証用スキーマ）は機械生成ですがリポジトリにコミットしています。
rock に同梱することで、Lua だけがあればインストール直後に動作するためです。
luarocks のインストール時には Python 生成器を実行できず、`sdk/ir` /
`sdk/catalog` にも手が届きません。TypeScript SDK も同じ方式です
（`src/gen` をコミット＋ CI ドリフト検査）。

鮮度は機械的に保証します。`generate.py --check` はドリフトがあれば失敗し、
CI の `sdk-lua` ジョブが `sdk/lua/**`・`sdk/ir/**`・`sdk/catalog/**`・
`sdk/contract/**`・`proto/**` の変更ごとに実行します。`.proto` 変更の後は
`python3 sdk/lua/tools/generate.py` を再実行し、この README のカバレッジ数と
あわせてコミットしてください。

## テスト

実クレデンシャル不要。すべてローカルで実行できます。

```bash
cd sdk/lua
lua5.4 spec/run.lua        # 単体 + 契約テスト: 155 checks（Lua 5.1〜5.4）
sh tools/e2e.sh            # 実 HTTP で参照 mock server と E2E（node + curl 使用）: 18 checks
lua5.4 examples/main.lua  # 最小サンプル（オフライン）
```

`spec/test_contract.lua` は `sdk/contract/cases.json` の全 10 ベクター（unary 成功、
bearer・Connect ヘッダ、lowerCamelCase、nested・enum・repeated・int64・bytes・
Timestamp・oneof、Connect エラー、非 JSON ゲートウェイエラー、stream 成功/エラーフレーム）を
in-process mock transport で再生します。

## 使い方

```lua
package.path = "src/?.lua;src/?/init.lua;" .. package.path
local tokuly = require("tokuly")

local client = tokuly.Client.new({
  base_url = "https://api.tokuly.example",
  access_token = "YOUR_TOKEN",          -- 文字列 or function() return token end
  client_platform = "my-app/1.0",      -- x-tokuly-client として送信
  timeout_ms = 10000,                  -- Connect-Timeout-Ms + transport に伝達
})

-- unary（Original / lowerCamelCase のどちらでも可）
local auth = client:service("tokuly.identity.v1.AuthService")
local caps = auth:getAuthCapabilities({})
print(caps.capabilities.passkeysAvailable)

-- server streaming（増分デコードのイテレータ。完了まで溜めない）
local geo = client:service("tokuly.geo.v1.LocationService")
for msg in geo:watchFriendLocations({}) do
  print(msg.location.userId)
end

-- 低レベル API
local res = client:call("tokuly.spaces.v1.SpaceService", "UpdateSpace", {
  spaceId = "space-1", tags = { "study" }, setTags = true,
})

-- エラー: TokulyError（code / message / details / reason / headers / raw_body を保持）
local ok, err = pcall(function() return auth:checkHandle({ handle = "x" }) end)
if not ok and tokuly.errors.is_tokuly_error(err) then
  print(tostring(err))            -- tokuly: code=resource_exhausted http=429 reason=RATE_LIMITED ...
  print(err.details[1].type)      -- "google.protobuf.StringValue"
end
```

値の規約（protoJSON マッピング）:

| proto | Lua |
| --- | --- |
| `int64`/`uint64` | 10 進文字列（推奨。2^53 超で正確）。数値も受けるが文字列化される |
| `bytes` | **raw バイト文字列**（encode 時に base64 化）。`"\1\2\3"` → `"AQID"` |
| `enum` | 名前文字列（推奨）または数値（名前解決して送信） |
| `Timestamp` | RFC 3339 文字列（推奨）または `os.time()` 数値（UTC に整形） |
| `repeated` | 1-based 配列テーブル。空 `{}` は `[]` として送られる |
| `map` | キー付きテーブル |
| `oneof` | 実 oneof（`_ `始まりでない）は最大 1 メンバ。proto3 optional は自由 |
| 未知フィールド | 送信時に `invalid_argument` で拒否（descriptor 駆動検証） |

## サポート tier と制限

- **Tier 2 dynamic**: 全 RPC ラッパは生成カタログから作られ、手書きのサービス名・メソッド名は不要。
  ただし静的メッセージ型は提供しない（`map` / untyped table の段階ではなく、schema 検証付きが完成形）。
- **Transport は同期ブロッキング**（Lua の流儀）。非同期ランタイムは持たない。
  `perform` 注入で OpenResty/copas 等の独自 transport に差し替え可能。
  streaming はチャンク単位で増分デコードするが、ブロッキング transport では応答全体の受信後に
  反復が始まる。`body_chunks` を返す transport では真の逐次配信になる。
- **Connect JSON のみ**。バイナリ（proto）・圧縮（`0x01` フラグ）は未対応で拒否する。
- クライアント streaming / bidirectional は現行 API に存在しない（将来 IR の `kind` 拡張に従う）。
- `details[].value` は base64 をデコードした raw バイト文字列で保持する。
  不正な base64 は原文のまま保持する（契約ベクター互換）。

## ディレクトリ構成

```text
sdk/lua/
  README.md            英語版（正本）
  README.ja.md         本書（日本語訳）
  tokuly-0.1.0-1.rockspec
  tools/generate.py    生成スクリプト（正本: sdk/ir/api.json + sdk/catalog/rpcs.json）
  tools/e2e.sh         実 HTTP の E2E（参照 mock server を起動して検証）
  src/tokuly/
    init.lua           クライアント（unary + streaming、service dispatch）
    catalog.lua        生成: 123 services / 1156 RPCs
    schema.lua         生成: 3011 messages / 245 enums（検証用）
    protojson.lua      schema 駆動の encode/検証 + 素直な decode
    envelope.lua       Connect envelope の encode/増分 decode/end-stream 解析
    errors.lua         TokulyError（code/message/details/reason/headers/raw_body）
    transport.lua      luasocket / curl アダプタ（perform 注入可能）
    services.lua       カタログ照会ヘルパ
    json.lua           自作 pure-Lua JSON（依存なし、空テーブルは {}）
    base64.lua         自作 pure-Lua base64
  spec/                テスト（lua spec/run.lua）
  examples/main.lua    最小サンプル（オフライン実行可）
```

## ライセンス

MIT（リポジトリの [LICENSE](../../LICENSE) を参照）。`json.lua` と
`base64.lua` は本 SDK のために書かれたオリジナルコードで、同ライセンスの
下にあります。第三者コードのベンダ化はありません。任意依存の
`luasocket` と `curl` CLI はシステム側にあるものを使うだけで、同梱しません。

# Tokuly Python SDK（日本語）

Tokuly 公開 API 用の型付き Python クライアント（Tier 1）です。メッセージ型は、
compiler によって検証済みの descriptor（`sdk/ir/descriptors.bin`）から
`protoc` で生成した実 protobuf モジュール（`*_pb2`）であり、各 service には
`sdk/catalog/rpcs.json` の全 RPC をカバーする型付きの同期・非同期クライアントが
用意されています（現時点で 123 service / 1155 RPC、うち 4 件が
server-streaming）。transport は Connect プロトコル（binary protobuf が既定、
JSON（protoJSON・lowerCamelCase）も可）に対応し、失敗時は HTTP ステータス・
Connect の `code`/`message`/`details`・レスポンスヘッダ・`x-tokuly-error`
（`reason`）・非 JSON error body を欠落させず `TokulyApiError` として伝えます。

- 対応 proto リビジョン: descriptor SHA
  `cb6501c7668d8ce69141ffb9f3d9fd92859c95b5b3c8e96e5ecb8c07c1a08c52`
  （`sdk/catalog/rpcs.json` 参照）
- 対応 Python: 3.9 以上（`asyncio` 対応は標準ライブラリのみ使用）
- ランタイム依存: `protobuf>=4.25` のみ（transport は `urllib` ベース、外部 HTTP 依存なし）
- ステータス: `0.1.0`（開発版。wire protocol・全 RPC coverage・error 保持は `sdk/README.md` の共通仕様に準拠）

英語のドキュメント（正本）は [README.md](README.md) にあります。内容に差異が
ある場合は英語版を正とします。

## インストール / ビルド / テスト

```bash
cd sdk/python
pip install .                 # または pip install -e .（開発用）
PYTHONPATH=src python3 -m unittest discover -s tests
python3 examples/quickstart.py  # 内蔵 stub によるオフライン実行
```

`python3 examples/quickstart.py --live` は実 API を呼び出すため、環境変数
`TOKULY_BASE_URL`（および `TOKULY_ACCESS_TOKEN`）が必要です。

## 使い方

```python
from tokuly import TokulyClient
from tokuly.identity.v1 import identity_pb2

client = TokulyClient("https://api.tokuly.example", access_token="tok_...")
res = client.auth.get_auth_capabilities(identity_pb2.GetAuthCapabilitiesRequest())
print(res.capabilities.passkeys_available)

# 任意の service（123 全対応）
space = client.service("tokuly.spaces.v1.SpaceService")
# server-streaming RPC は iterator を返す
for msg in client.service("tokuly.geo.v1.LocationService").watch_friend_locations(
    __import__("tokuly.geo.v1.geo_pb2", fromlist=["x"]).WatchFriendLocationsRequest()
):
    print(msg.location.user_id)
```

非同期（`asyncio`）:

```python
import asyncio
from tokuly import AsyncTokulyClient
from tokuly.identity.v1 import identity_pb2

async def main():
    client = AsyncTokulyClient("https://api.tokuly.example",
                               access_token=lambda: "tok_...")  # async provider も可
    res = await client.auth.get_auth_capabilities(identity_pb2.GetAuthCapabilitiesRequest())
    print(res.capabilities.passkeys_available)
    async for msg in client.service("tokuly.geo.v1.LocationService").watch_friend_locations(
        __import__("tokuly.geo.v1.geo_pb2", fromlist=["x"]).WatchFriendLocationsRequest()
    ):
        print(msg.location.user_id)

asyncio.run(main())
```

設定（`TokulyClient` / `AsyncTokulyClient` 共通）:

| 引数 | 説明 |
| --- | --- |
| `base_url` | API origin（必須。末尾 `/` は自動除去） |
| `access_token` | Bearer token 文字列、同期 provider（`()->str`）、または async client 用の async provider |
| `timeout` | 既定 timeout（秒、`None` で無制限）。RPC ごとに上書き可 |
| `client_platform` | `X-Tokuly-Client` ヘッダ値 |
| `headers` | 毎回送る追加ヘッダ |
| `use_binary_format` | `True`（既定）で Connect binary、`False` で Connect JSON（protoJSON・lowerCamelCase） |

低レベル escape hatch（生成 client を使わない呼び出し）:

```python
res = client.call("tokuly.identity.v1.AuthService", "GetAuthCapabilities",
                  identity_pb2.GetAuthCapabilitiesRequest())
```

`TokulyApiError`（`tokuly.errors`）は `http_status` / `code` / `message` /
`details`（`Any`）/ `details_raw` / `headers` / `reason`（`x-tokuly-error`）/
`raw_body` / `path` を保持します。

## 生成コード

`*_pb2.py`・`src/tokuly/services.py`・`src/tokuly/clients.py` は commit 済みの
生成物であり、手で修正してはいけません。`pip install` 時に生成するのではなく
commit しているのは、生成に `protoc` と pin 済み third-party proto が必要で、
install 経路に含めるべきではないためです。サイズ（約 4 MB）は TypeScript SDK
の `src/gen` と同程度であり、`.github/workflows/sdk-python.yml` が再生成して
差分を検出するため、proto との乖離は起こりません。詳細な方針・再生成手順・third-party ライセンスは英語版
[README.md](README.md) を参照してください。

proto 更新後:

```bash
cd sdk/python
pip install 'grpcio-tools==1.86.0' protobuf
tools/regen_proto.sh
python3 tools/gen_clients.py --check
```

## テスト

`tests/` は実認証情報なしで実行できます。`tests/mock_server.py` が
`sdk/contract/cases.json` の全 10 vector（unary 成功・nested/enum/repeated/
int64/bytes/Timestamp/oneof・Connect error・非 JSON gateway error・stream
成功/end/error）を binary と JSON の両 framing で replay します。

```bash
cd sdk/python
PYTHONPATH=src python3 -m unittest discover -s tests   # 27 tests
```

## サポート tier と制約

- Tier 1（型付き protobuf SDK）が目標です。request/response は `protoc` 生成の
  message class、service client は catalog 生成の型付き method（service 短名が
  衝突する場合は domain 接頭辞で区別。例: live と notes の `ClipService`）です。
- `clientStreaming`/双方向 streaming は現行 proto に存在しないため未対応です
  （catalog の `kind` が拡張されたら transport と生成器を拡張します）。
- async transport は依存ゼロのため `urllib` 同期実装を worker thread
  （`asyncio.to_thread`、streaming は queue 駆動）で実行します。
  `aiohttp`/`httpx` は不要ですが、その分 event loop 上で直接の non-blocking
  I/O ではありません。
- `details` のうち未知の型は `Any` に pack せず `details_raw` に原文 dict として
  残します（既知の scalar wrapper と struct payload は pack します）。

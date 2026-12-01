# Tokuly Erlang SDK（日本語）

Tokuly 公開 API のための Erlang/OTP クライアントです。`proto/tokuly` に対する
Connect-JSON クライアントとして実装されています（`apps/*` には依存しません）。
123 サービス / 1156 RPC の全 API surface を、descriptor 由来の生成モジュールで
カバーします（unary + server-streaming）。

> This is the Japanese translation. The authoritative documentation is the
> English-first [README.md](README.md).

- サポート tier: **Tier 2 (generated dynamic SDK)** —
  リクエスト/レスポンスはバイナリキー map の protoJSON として扱い、
  `sdk/ir/api.json` 由来の descriptor table で検証・正規化します。
  静的型付き message レコード（gpb 等）は使っていません。
- Transport: Connect-JSON（unary は `application/json`、
  server-streaming は `application/connect+json` framing）を OTP `httpc` で使用。
  Connect binary（`application/proto`）には未対応です。
- 依存ゼロ: Hex 依存なし。OTP 24+ の `inets`/`ssl`/`crypto` のみ使います。
- 対応 OTP: 24 以上（CI では OTP 27 で検証）。

## Install / Build

```bash
cd sdk/erlang
# rebar3（推奨）
rebar3 compile
rebar3 eunit

# rebar3 が無い環境では make（erlc 直呼び）:
make test
```

## API モジュールの再生成

`src/tokuly_catalog.erl`、`src/tokuly_types.erl`、123 個のサービスラッパー
（`src/tokuly_*_service.erl`）は `sdk/ir/api.json` +
`sdk/catalog/rpcs.json` から生成します（`.proto` テキストの正規表現 parse は
しません）:

```bash
python3 tools/generate_erlang.py
python3 tools/generate_erlang.py --check   # drift 検査（CI が実行）
# または make 経由:
make generate
make check
```

生成ポリシー: 生成モジュールはコミットします（OTP のみでオフライン build
できるようにするため）。TypeScript SDK と同じ drift-check 方式で、CI が再生成
して差分があれば失敗するので、コミット済みコードは常に現在の
`sdk/ir`/`sdk/catalog` surface と一致します。手書きランタイム
（`tokuly_client`、`tokuly_connect`、`tokuly_json`、`tokuly_proto`、
`tokuly_error`、`tokuly`）をジェネレータが変更することはありません。

現在の descriptor SHA:
`42e2621cf38ffe1ee17df22abe130112efcfddefbd931aa94551f751dbf63f5d`。

## Quick example

```erlang
Client = tokuly:new(#{base_url => <<"https://api.tokuly.example">>,
                       token => <<"ACCESS_TOKEN">>,
                       client_platform => <<"my-app/1.0">>}),
%% Generic entrypoint（service/method バイナリ）:
{ok, Resp, Meta} = tokuly:call(Client,
                               <<"tokuly.identity.v1.AuthService">>,
                               <<"SignIn">>,
                               #{<<"identifier">> => <<"alice">>,
                                 <<"password">> => <<"secret">>}),
%% 生成 service wrapper（同じ呼び出し）:
{ok, Resp2, _} = tokuly_identity_v1_auth_service:sign_in(Client,
                     #{<<"identifier">> => <<"alice">>,
                       <<"password">> => <<"secret">>}),
%% Server streaming（collect）:
{ok, Msgs, _} = tokuly_geo_v1_location_service:watch_friend_locations(Client, #{}),
%% Server streaming（callback 駆動）:
{ok, Count, _} = tokuly_geo_v1_location_service:watch_friend_locations_each(
                     Client, #{}, fun(Msg, N) -> handle(Msg), N + 1 end,
                     #{initial => 0}),
%% Server streaming（pid への非同期メッセージ）:
{ok, Ref} = tokuly:stream_async(Client,
                                <<"tokuly.geo.v1.LocationService">>,
                                <<"WatchFriendLocations">>, #{},
                                #{caller => self()}),
receive
    {tokuly_stream, Ref, {data, Msg}} -> handle(Msg);
    {tokuly_stream, Ref, {done, Meta}} -> done;
    {tokuly_stream, Ref, {error, Err}} -> handle_error(Err)
end.
```

`examples/` も参照（`make compile` 後に `escript` で実行）:

```bash
TOKULY_BASE_URL=http://127.0.0.1:8080 escript examples/basic.erl
TOKULY_BASE_URL=http://127.0.0.1:8080 escript examples/streaming.erl
```

## API リファレンス

| Module | 内容 |
| --- | --- |
| `tokuly` | facade: `new/1`、`call/4,5`、`stream/4,5`、`stream_each/6`、`stream_async/5`、`services/0`、`rpcs/1`、`version/0`、`descriptor_sha256/0` |
| `tokuly_client` | transport 本体。token はバイナリまたは `fun(() -> binary() \| undefined)`。`timeout`（ms、default 30000）、`client_platform`、`headers`、`validate` を map で指定 |
| `tokuly_identity_v1_auth_service` 他 122 modules | 生成 service wrapper。unary は `name/2,3`、streaming は `name/2,3`（collect）+ `name_each/3,4`（callback） |
| `tokuly_catalog` | 生成 index: `services/0`、`rpcs/1`、`path/2`、`kind/2`、`request_type/2`、`service_count/0`（=123）、`rpc_count/0`（=1156） |
| `tokuly_types` | 生成 descriptor table: message field / enum。`tokuly_proto` が利用 |
| `tokuly_proto` | descriptor 検証・正規化: snake_case→lowerCamelCase 受理、int64 整数→文字列化、null 削除、unknown field / oneof 競合 / 型不一致を送信前に検出 |
| `tokuly_connect` | URL/header 構築、unary/streaming レスポンス解析、Connect envelope の incremental parser（`stream_new/feed/finish`） |
| `tokuly_error` | `{error, ErrMap}` の accessor: `kind/code/message/reason/status/details/headers/raw_body/format` |
| `tokuly_json` | 依存ゼロ JSON codec（object↔map、int64 精度保持、`\u` + surrogate pair） |

エラー形式:

```erlang
{error, #{kind := connect_error | gateway_error | transport_error
                | validation_error | stream_error,
          status := 429 | ...,                 %% HTTP status（ある場合）
          code := <<"resource_exhausted">>,    %% Connect code
          message := <<"too many handle checks">>,
          details := [...],                    %% Connect details（素通し）
          reason := <<"RATE_LIMITED">> | undefined,  %% x-tokuly-error
          headers := #{...},
          raw_body := <<"bad gateway">>        %% 非 JSON 時のみ
         }}
```

## Test

```bash
rebar3 eunit   # または make test（erlc 直呼び）
```

`test/tokuly_mock.erl` は `sdk/contract/cases.json` の 10 ベクターを再現する
in-process HTTP mock です（外部認証情報不要）。カバー内容:

- request path `{Service}/{Method}`、Connect header + bearer token
- protoJSON lowerCamelCase、nested message、enum、repeated、int64 文字列、
  bytes base64、Timestamp、oneof
- Connect error の code/message/details + `x-tokuly-error` 保持
- 非 JSON gateway error の status + raw body 保持
- server-streaming の data frame / end frame / error end frame
  （1 byte ずつ feed する incremental decode test を含む）
- catalog 件数が `sdk/catalog/rpcs.json` と一致することと、全 service wrapper module の存在

## 制約・Tier 注記

- **Tier 2 dynamic**: 型付き record ではなく protoJSON map を使います。
  未知フィールドの受信は素通し、enum 新値は文字列のまま通します
  （forward compatible）。
- Connect-JSON のみ。Connect binary（`application/proto`）と gRPC/gRPC-Web
  には未対応です。
- HTTP 層は OTP `httpc` の buffered response を使い、envelope の decode と
  Fun 配送は incremental です（独自 socket transport を使う場合は
  `tokuly_connect:stream_new/feed/finish` を直接使えます）。
- Token refresh rotation は未実装です（固定 token または自前の provider fun
  を渡してください）。
- Base URL・timeout・platform・追加 header は `tokuly:new/1` の map で設定
  します。

## Third-party licences（第三者ライセンス）

Vendored された第三者コードはなく、Hex（その他）パッケージ依存もありません。
OTP 標準 application（`inets`/`ssl`/`crypto`）のみ使用します。
SDK 自体は MIT ライセンスです（リポジトリの `LICENSE` を参照）。

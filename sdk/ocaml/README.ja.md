# Tokuly OCaml SDK (日本語)

Tokuly API のための OCaml クライアント (**Tier 2: generated dynamic SDK**)。
API 全体 (現行 123 service / 1156 RPC、`sdk/catalog/rpcs.json` 参照) を、compiler-validated な descriptor 由来の生成コードで
カバーします。メッセージ型は `Yojson.Safe.t` の protoJSON 値として扱い、送信前に
`sdk/ir/api.json` 由来のフィールド表で検証します。

英語ドキュメントは [`README.md`](README.md) を参照してください。

## 対応範囲 (support tier)

- Tier 2 (dynamic): OCaml には成熟した protobuf 生成ランタイムがないため、typed
  message binding ではなく **descriptor-driven dynamic SDK** です。README 末尾の
  制限事項も参照してください。
- unary RPC: `Client.call` (+ サービス毎の生成モジュール、例:
  `Clients_gen.Identity_V1_AuthService.sign_in`)
- server-streaming RPC (4 件): `Client.call_stream` / `Client.call_stream_list`
  (+ 生成モジュールの `watch_*` 関数)。Connect envelope を incremental に
  decode するため、全件 buffer しません。
- Connect JSON (`application/json` / `application/connect+json`) を使用します。
  Connect binary (protobuf) は使いません。
- エラーは例外 `Tokuly_error.Tokuly_error` で返し、HTTP status / Connect の
  `code`・`message`・`details` / response header / `x-tokuly-error` の reason /
  非 JSON body の raw text をすべて保持します。

## 必要条件

- OCaml >= 4.13、dune >= 2.9、`yojson` >= 1.7
  - opam 経由 (CI と同一): `opam install -y dune ocamlfind yojson`
    (CI は pin 済みの `ocaml/setup-ocaml` を使用。
    `.github/workflows/sdk-ocaml.yml` 参照)
  - または Debian/Ubuntu の apt が利用できる場合: `ocaml dune
    libyojson-ocaml-dev ocaml-findlib`
- 生成スクリプトとテスト実行には Python 3 (標準ライブラリのみ)

## インストール / ビルド / テスト

```bash
cd sdk/ocaml
dune build
dune test                                  # 単体 + contract テスト (fake transport)
python3 test/run_tests.py                  # 上記 + 実 HTTP の e2e + カバレッジチェック
```

`run_tests.py` は認証情報を一切使わず、ローカルの `test/mock_server.py` に対して
`sdk/contract/cases.json` 相当の 10 ベクター (unary 成功 / Connect エラー /
非 JSON ゲートウェイエラー / ストリーミング成功・エラー) を検証します。

## 使い方

```ocaml
let config =
  Config.make ~base_url:"https://tokuly.example"
    ~access_token:(Sys.getenv "TOKULY_ACCESS_TOKEN")
    ~client_platform:"my-ocaml-app" ()
in
let client = Client.make config in

(* 生成済みサービスモジュール (型ではなく名前解決は descriptor レジストリ) *)
let caps =
  Clients_gen.Identity_V1_AuthService.get_auth_capabilities client
    ~request:(`Assoc [])
in

(* 低レベル API (escape hatch): 任意の service/method を直接指定 *)
let handle =
  Client.call client ~service:"tokuly.identity.v1.AuthService"
    ~method_name:"CheckHandle" ~request:(`Assoc [ ("handle", `String "alice") ])
in

(* server streaming: フレーム到着ごとに on_message が呼ばれる *)
Clients_gen.Geo_V1_LocationService.watch_friend_locations client
  ~request:(`Assoc []) ~on_message:(fun frame ->
    print_string (Yojson.Safe.to_string frame);
    print_newline ())
```

`access_token` の代わりに `~token_provider:(fun () -> ...)` を渡すと、
呼び出しごとにトークンを解決できます (refresh/rotation 自体は SDK の責務外です)。
`~validate:false` を渡すと送信前検証を無効化できます。

エラーハンドリング:

```ocaml
try ... with
| Tokuly_error.Tokuly_error e ->
    Printf.eprintf "status=%d code=%s reason=%s msg=%s\n"
      e.Tokuly_error.http_status e.Tokuly_error.code
      (Option.value ~default:"-" e.Tokuly_error.tokuly_reason)
      e.Tokuly_error.message
| Client.Invalid_request msg -> (* 未知 service/method、検証失敗など *)
    Printf.eprintf "invalid request: %s\n" msg
```

例は `examples/` (`get_auth_capabilities.ml`, `watch_locations.ml`) を参照。
モックサーバーに対する実行例:

```bash
python3 test/mock_server.py --port 18080 &
TOKULY_BASE_URL=http://127.0.0.1:18080 dune exec examples/get_auth_capabilities.exe
TOKULY_BASE_URL=http://127.0.0.1:18080 dune exec examples/watch_locations.exe
```

## 生成コードの管理

`lib/descriptors_gen.ml` (全 message/enum 表)、`lib/services_gen.ml`
(レジストリ)、`lib/clients_gen.ml` (サービス別モジュール) は生成物であり、
手で編集しません。再生成:

```bash
python3 tools/generate.py            # sdk/ir/api.json + sdk/catalog/rpcs.json から生成
python3 tools/generate.py --check    # drift 検査
python3 tools/check_coverage.py     # 全 service/RPC/型表の存在検査
```

### 生成物の扱い (generated-output policy)

3 つの `*_gen.ml` は TypeScript SDK の `src/gen` と同じ方針でリポジトリに
commit しています:

- 合計約 1.4 MB で、TypeScript SDK の生成物と同等かそれ以下であり、
  Python なしで `dune build` が動作します。
- 完全な再現性があります: `python3 tools/generate.py` (標準ライブラリのみ) が
  `sdk/ir/api.json` + `sdk/catalog/rpcs.json` (compiler-validated な protobuf
  descriptor 由来) からバイト単位で同一の出力を生成します。CI が再生成して
  差分があれば失敗する (`python3 tools/generate.py --check` と
  `git diff --exit-code`) ため、commit 済みの生成物が最新の API surface から
  乖離することはありません。

## 制限事項

- メッセージは型付きレコードではなく protoJSON (`Yojson.Safe.t`) です
  (Tier 2 の動的 SDK であるため)。フィールド名は protoJSON の lowerCamelCase を
  そのまま使います。未知フィールド・型不一致・oneof 違反は送信前に
  `Client.Invalid_request` で失敗します。
- `Transport.Unix_http` (stdlib のみ) は `http://` 専用です。`https://`
  エンドポイントには `Transport.Curl` (curl バイナリ使用) か、独自の
  `TRANSPORT` 実装 (cohttp 等) を `Client.make ~transport` に渡してください。
  既定の `Transport.Auto` は scheme を見て両者を切り替えます。
- `timeout_ms` は現状、TCP connect には適用されず curl の `--max-time`
  経由でのみ有効です。全体 deadline が必要な場合は呼び出し側で管理してください。
- int64/uint64 の範囲検査は桁数ベースの寛容な検査です (文字列形式を推奨)。
- `google.protobuf.Any` / `Struct` / `ListValue` 等は検証を素通しします。

## ライセンス

MIT (リポジトリの `LICENSE` を参照)。この SDK はサードパーティのコードを
vendored していません。唯一のランタイム依存は外部ライブラリとしての
`yojson` (>= 1.7) であり、このディレクトリ内にコピーしていません。テスト用
モックサーバーとジェネレータは OCaml/Python の標準ライブラリのみを使います。

# Tokuly Go SDK（日本語）

Tokuly 公開 API の Go クライアントです。Connect RPC プロトコルで通信し、API surface 全体（123 service / 1155 RPC）をカバーします。メッセージスキーマは compiler-validated な `FileDescriptorSet`（`descriptors.bin`）から公式 `google.golang.org/protobuf` ランタイムに読み込み、リクエストはスキーマ検証＋正規 protoJSON（lowerCamelCase、int64 文字列、bytes base64、RFC 3339 Timestamp、enum 名、oneof 厳密化）で送信します。

英語版が正本です。詳細・最新の仕様は [README.md](README.md) を参照してください。

- unary RPC は生成された service 別クライアントから型どおりのメソッドで呼べます（リクエスト/レスポンスは protoJSON オブジェクト `map[string]interface{}`）。
- server streaming RPC（4 件）は `*tokuly.Stream` の `Next()` イテレータでインクリメンタルに受信します（完了までバッファしません）。
- Connect エラーは値ではなく `*tokuly.ConnectError` で返り、HTTP status・code・message・details・metadata・`x-tokuly-error`・非 JSON の raw body を保持します。
- 生成コードはコミット済みで再生成可能です。手書き修正は generated file に入れません。

## 必要条件

- Go 1.18 以上
- 依存は `google.golang.org/protobuf v1.33.0` のみ（`go.sum` 参照）

## インストール

```bash
go get github.com/tokuly/tokuly-go
```

## 使い方

```go
package main

import (
    "context"
    "fmt"
    "os"
    "time"

    tokuly "github.com/tokuly/tokuly-go"
)

func main() {
    client, err := tokuly.NewClient(tokuly.Options{
        BaseURL:        "https://api.tokuly.com",
        AccessToken:    os.Getenv("TOKULY_ACCESS_TOKEN"),
        ClientPlatform: "my-go-app",
        Timeout:        10 * time.Second,
    })
    if err != nil { panic(err) }
    ctx := context.Background()

    // 生成クライアント経由の unary 呼び出し
    caps, err := client.AuthService().GetAuthCapabilities(ctx, nil)
    if err != nil { panic(err) }
    fmt.Println(caps["capabilities"])

    // 任意の service/method への低レベル呼び出し（escape hatch）
    out, err := client.Service("tokuly.search.v1.SearchService").
        CallUnary(ctx, "Search", map[string]interface{}{"query": "tokuly"})
    _ = out

    // server streaming（インクリメンタル受信）
    stream, err := client.LocationService().WatchFriendLocations(ctx, nil)
    if err != nil { panic(err) }
    defer stream.Close()
    for stream.Next() {
        fmt.Println(stream.Message())
    }
    if err := stream.Err(); err != nil { panic(err) }
}
```

動的トークンは `TokenProvider` で渡します（毎 RPC 前に呼ばれます）。`Timeout` は `connect-timeout-ms` としても送られ、ローカルでも強制されます。`context.WithCancel` によるキャンセルも有効です。

```go
client, _ := tokuly.NewClient(tokuly.Options{
    BaseURL: "https://api.tokuly.com",
    TokenProvider: func(ctx context.Context) (string, error) {
        return fetchToken(ctx), nil
    },
    UseBinaryFormat: true, // unary を application/proto で送受信する
})
```

エラー分岐の例：

```go
resp, err := client.AuthService().CheckHandle(ctx, map[string]interface{}{"handle": "alice"})
if cerr, ok := err.(*tokuly.ConnectError); ok {
    fmt.Println(cerr.HTTPStatus, cerr.Code, cerr.Message, cerr.Reason) // reason は x-tokuly-error
    for _, d := range cerr.Details { fmt.Println(d.Type, d.String()) }
}
_ = resp
```

## ビルド / テスト / 例

```bash
cd sdk/go
go build ./...
go vet ./...
go test ./...          # 実認証情報なしで動く in-process contract test
go run ./examples      # TOKULY_BASE_URL / TOKULY_ACCESS_TOKEN を見ます
```

テストは `sdk/contract/cases.json` の全 10 ケース相当（path・Bearer・protoJSON lowerCamelCase・nested・enum・repeated・int64・bytes・Timestamp・oneof・Connect エラー・非 JSON ゲートウェイエラー・stream 成功/終了エラー）と、カタログ完全性（123 service / 1155 RPC、descriptor SHA 照合、生成 accessor 全件のリフレクション検査）、envelope 固定ベクトル、インクリメンタル受信、binary unary、timeout/cancel、token/header を検証します。

## 生成コードの管理

`catalog_gen.go`・`services_gen.go`・`descriptors.bin` はコミット済みの生成物です。Go モジュールは `go get` で自己完結する必要があるため、`sdk/catalog`・`sdk/ir` を参照せずに単体でビルドできるようコミットしています（合計約 1.5 MB。TypeScript SDK の生成物 4.2 MB より小さく、妥当なサイズです）。CI は再生成して diff があれば失敗します。

再生成：

```bash
cd sdk/go
python3 gen/generate.py   # sdk/catalog/rpcs.json から生成し、descriptor SHA-256 を検証
# または: go generate ./...
```

proto 更新時は先に `python3 sdk/ir/generate.py`（repo root）を実行し、その後に上記で再生成して diff を確認します。

## サポート tier と制約

- Tier 1 相当の Go SDK を目指した実装です。公式 protobuf ランタイム＋compiler-validated descriptor を使い、全 RPC を service 別クライアントで公開します。静的 `.pb.go`（`protoc-gen-go`）ではなく embedded descriptor＋dynamic message を使う点が参照実装（TypeScript の protobuf-es 生成型）との差分です。理由：本環境に buf/protoc toolchain がなく、`FileDescriptorSet` 由来の動的型が最も忠実で再現性のある方法だったためです。wire 上の型安全性（送信時スキーマ検証・正規 protoJSON・binary フレーミング）は同等です。
- リクエスト/レスポンスは `map[string]interface{}`（protoJSON オブジェクト）です。フィールド名は生成型の lowerCamelCase に従います。送信時は不明フィールドをエラーにします（typo の早期検出）。受信時は未知フィールドを許容し、サーバ側の追加に追従します。
- `UseBinaryFormat: true` のとき unary は `application/proto` で送受信します。server streaming は両モードとも `application/connect+json` エンベロープを使います（Connect 仕様上サーバはどちらも受け付ける必要があり、contract も streaming は connect+json に固定しています）。streaming の binary エンベロープは将来の拡張余地です。
- SDK 自体は refresh token rotation を行いません。`TokenProvider` で最新のトークンを返してください。
- client/bidi streaming が将来追加された場合、`CallServerStreaming` は該当 kind を明示エラーにします（無言の欠落にしません）。

## サードパーティライセンス

このディレクトリにベンダー提供のサードパーティファイルはありません。唯一のランタイム依存（`go.mod`/`go.sum` 参照）は次のとおりです：

- `google.golang.org/protobuf v1.33.0` — BSD-3-Clause（https://github.com/protocolbuffers/protobuf-go/blob/v1.33.0/LICENSE）

`go.sum` に記録されるテスト用の推移的依存もいずれも BSD ライセンスです：

- `github.com/google/go-cmp v0.5.5` — BSD-3-Clause
- `golang.org/x/xerrors` — BSD-3-Clause

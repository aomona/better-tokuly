# Tokuly Scala SDK（`sdk/scala`）

Connect RPC（`POST {baseUrl}/{service}/{Method}`）で Tokuly API を呼び出すための
Scala クライアントです。

英語ドキュメント（正）: [README.md](README.md)。

- 全 **123 service / 1156 RPC** をカバーします（`sdk/catalog/rpcs.json` 由来の生成コード）。
- Unary RPC はブロッキング呼び出しと `Future` ベースの非同期呼び出しの両方を提供します。
- Server-streaming RPC (4 件) は `TokulyStream` (incremental な `Iterator`) で返します。
  終了まで全件 buffer する実装ではありません。
- メッセージの検証・(シリアライズ/デシリアライズ) には、コミット済みの
  `FileDescriptorSet` (`sdk/ir/descriptors.bin`、jar 内リソースとして同梱) から
  構築した protobuf descriptor と `DynamicMessage` + protoJSON を使います。
  `.proto` のテキストを regex 等で parse することはありません。
- エラーは `TokulyApiException` として送出され、HTTP status・Connect の
  `code`/`message`/`details`・全 response header・`x-tokuly-error`・非 JSON
  body の raw text を保持します。

## サポート tier

この SDK は **Tier 2 (generated dynamic SDK)** です。理由:

- Scala 向けの成熟した静的 protobuf 生成器 (ScalaPB) は存在しますが、
  3011 message / 245 enum の全生成コードをこのリポジトリ内で再現可能に
  ビルド・コンパイルすることは、単一 run の現実的な範囲を超えます。
- そのため request/response の型は静的 case class ではなく、
  descriptor 駆動の `com.google.protobuf.DynamicMessage` と protoJSON
  (`String`) の二本立てです。全 RPC wrapper は生成されており、schema 検証・
  lowerCamelCase・int64/bytes/Timestamp/enum/oneof の扱いは descriptor に
  従います。
- ScalaPB による Tier 1 化への移行パス: `ServiceCatalog` の
  request/response 型名と `ConnectTransport` の framing はそのまま使え、
  生成メッセージクラスへの置き換えだけで移行できます。

## 必要条件

- Java 11 以上 (動作確認: OpenJDK 17)
- sbt 1.10.x (`project/build.properties` 参照)
- 初回ビルドのみ Maven Central への network が必要です
  (`protobuf-java`、`protobuf-java-util`、`gson`、`munit`)。
  テスト自体は外部 network を使わず、in-process mock だけで実行できます。

## インストール / ビルド

```bash
cd sdk/scala
sbt compile
```

ライブラリとして使う場合は `build.sbt` に:

```scala
libraryDependencies += "com.tokuly" %% "tokuly-scala-sdk" % "0.1.0"
```

## テスト

```bash
cd sdk/scala
sbt test
```

`sdk/contract/cases.json` の言語非依存ベクター
（`src/test/resources/contract/cases.json` にコピー）を in-process mock
(`ContractMock`) に対して実行します。外部の Tokuly credential は不要です。
`CatalogSpec` は期待する service/RPC 件数と descriptor SHA-256 を
`sdk/catalog/rpcs.json` から動的に読み込み、差分があれば失敗します。

## 使い方

```scala
import tokuly.sdk._
import scala.concurrent.ExecutionContext.Implicits.global

val client = TokulyClient(TokulyConfig(
  baseUrl = "https://api.tokuly.example",
  token = sys.env.get("TOKULY_ACCESS_TOKEN"), // String / Option[String] / () => Option[String] も可
  clientPlatform = Some("my-scala-app"),
  useBinaryFormat = false, // protoJSON。true (default) なら binary protobuf
))

// 生成済み service client（API surface 全体、ServiceCatalog 参照）
val caps = client.auth.getAuthCapabilitiesJson("{}")
println(caps) // {"capabilities":{"passkeysAvailable":true}}

// 動的メッセージ API (descriptor で検証される)
val req = ProtoJson.parse("""{"handle":"alice"}""",
  TokulyDescriptors.message("tokuly.identity.v1.CheckHandleRequest"))
val res = client.auth.checkHandle(req)

// 非同期
val f = client.auth.checkHandleJsonAsync("""{"handle":"alice"}""")

// server streaming (incremental)
client.location.watchFriendLocationsJson("{}").foreach(frame => println(frame))

// 低レベル escape hatch (service 名・method 名の直指定)
val raw = client.service("tokuly.identity.v1.AuthService").call("CheckHandle", """{"handle":"alice"}""")
```

エラー処理:

```scala
try {
  client.auth.checkHandleJson("""{"handle":"taken"}""")
} catch {
  case e: TokulyApiException =>
    println(s"http=${e.httpStatus} code=${e.code} reason=${e.reason.orNull}")
    println(e.details.map(d => s"${d.typeUrl}: ${d.valueJson}"))
}
```

## 例

```bash
cd sdk/scala
sbt "examples/run"
```

`examples/src/main/scala/tokuly/examples/Quickstart.scala` が in-process mock
に対して unary / async / streaming / error の各 API を実行します。外部
credential は不要です。

## 生成コードの管理

`src/main/scala/tokuly/sdk/generated/` 以下は commit 済みの生成物で、手編集
禁止です。再生成 (stdlib のみの Python):

```bash
python3 sdk/scala/tools/generate.py           # 再生成（リポジトリ root から）
python3 sdk/scala/tools/generate.py --check   # コミット済み出力が最新か検査
```

`sdk/catalog/rpcs.json`・`sdk/ir/api.json` の descriptor SHA が一致すること、
service / RPC 件数をカタログと照合し、`descriptors.bin` と
`cases.json` のコピーも更新します。現在の descriptor SHA-256:
`42e2621cf38ffe1ee17df22abe130112efcfddefbd931aa94551f751dbf63f5d`。
proto 更新後は `python3 sdk/ir/generate.py` を先に実行し、次にここで再生成して
diff を確認してください。`CatalogSpec` の手動更新は不要です（期待値・SHA を
`sdk/catalog/rpcs.json` から動的に読み込みます）。

### 生成物を commit する理由

生成ソース (`ServiceCatalog.scala`、`ServiceClients.scala`、
`TokulyServiceAccessors.scala`、合計約 1.8 MB) と `descriptors.bin` の
リソースコピー (約 646 KB)、`cases.json` のテストコピー (約 8 KB) は、
TypeScript SDK の `src/gen` と同様にリポジトリに commit しています。理由:

- 出力は小規模 (合計約 2.5 MB) で、決定的・ソート済み・タイムスタンプなしの
  diff-friendly な生成物です。
- commit することで、Python や `sdk/ir` ツリーなしの plain checkout から
  `sbt compile` / `sbt test` が動き、公開 artifact の再現性も保たれます。
- 陳腐化は見逃せません: `sdk-scala` CI ジョブが生成器を再実行し、差分が
  あれば失敗します (`generate.py --check` + `git diff --exit-code`)。
  さらに `CatalogSpec` が期待件数と descriptor SHA-256 を `sdk/catalog/rpcs.json`
  から動的に読み込んで検証します。

## 制約

- access token の refresh/rotation は行いません。`TokenProvider`
  (リクエスト毎に評価される関数) で最新の token を渡してください。
- `timeout` はリクエスト全体の timeout です。cancellation は `Future` の破棄
  と `TokulyStream#close` で行います (stream を途中で捨てる場合は `close()`
  を呼んで connection を解放してください)。
- Client/bidirectional streaming は proto に存在しないため未対応です
  (IR の `kind` が拡張されたら `ConnectFrames` と `TokulyStream` を拡張します)。
- Binary stream の end-frame に protobuf encoded の `EndStreamResponse` が
  載っている場合は無視します (JSON end-frame の error は処理します)。
  現行の 4 streaming RPC は JSON で全 functionality を利用できます。

## サードパーティコード

この SDK にベンダー取り込みしたサードパーティコードはありません。`src/`、
`examples/`、`tools/`、`project/` は本リポジトリ向けに書かれたもので、
`generated/` は `tools/generate.py` が `sdk/catalog/rpcs.json` から生成した
ものです（上記参照）。第三者の成果物は `build.sbt` で宣言する Maven Central
のライブラリ依存のみで、リポジトリ内にはコピーしていません:

- `com.google.protobuf:protobuf-java:3.25.5` (Apache-2.0)
- `com.google.protobuf:protobuf-java-util:3.25.5` (Apache-2.0, BSD-3-Clause)
- `com.google.code.gson:gson:2.10.1` (Apache-2.0)
- `org.scalameta:munit:1.0.2` (Apache-2.0、test のみ)

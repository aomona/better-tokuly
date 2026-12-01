# Tokuly Kotlin SDK（日本語）

Tokuly API の型付きクライアントです。message 型は `proto/tokuly` から `protoc --java_out`
で生成した protobuf Java クラスを使い、service クライアントはビルド時に
`sdk/catalog/rpcs.json` から生成した Kotlin コードです。123 service / 1156 RPC を
手書きの抜粋なしに全部カバーします。

- Unary RPC は `suspend fun`、server-streaming RPC は `Flow<T>` で呼べます。
- Wire 形式: Connect binary protobuf が既定、Connect JSON (protoJSON・lowerCamelCase) に切替可。
- エラーは例外 (`TokulyException`) として返し、Connect の `code` / `message` / `details`、
  response metadata、`x-tokuly-error`、非 JSON body を落としません。
- `.proto` の正規表現パースはしません。唯一の真実はコンパイラが検証した
  `sdk/ir/descriptors.bin` と、そこから作られる `sdk/ir/api.json` / `sdk/catalog/rpcs.json` です。

```kotlin
val client = TokulyClient(TokulyConfig("https://tokuly.example", accessToken = "..."))

val caps = client.auth.getAuthCapabilities(
  Identity.GetAuthCapabilitiesRequest.getDefaultInstance(),
)

// 任意の service を型付きで (生成済み extension が推奨)
val found = client.search.search(Search.SearchRequest.newBuilder().setQuery("tokuly").build())

// 汎用 accessor (extension を import しない場合)
val searchClient = client.service { transport -> tokuly.sdk.search.v1.SearchServiceClient(transport) }

// server streaming
client.location.watchFriendLocations(Geo.WatchFriendLocationsRequest.getDefaultInstance())
  .collect { println(it) }
```

`client.service { transport -> MyServiceClient(transport) }` の形で任意の生成クライアントも取得できます。
英語の正本は [README.md](README.md) です。

## Install / Build / Test

前提: JDK 17、python3、network (初回のみ pinned toolchain を取得)。

```bash
cd sdk/kotlin
bash scripts/build.sh   # deps取得 → proto生成 → service生成 → compile → 全テスト
```

`build.sh` がやること:

1. `scripts/fetch-deps.sh` — Maven Central から pinned jar を `.deps/` に取得
   (protobuf-java 4.29.3、protobuf-java-util、gson、guava、kotlin-stdlib 2.1.20、
   kotlinx-coroutines 1.10.1、JUnit 5 console)。
2. `scripts/generate-proto.sh` — pinned protoc 29.3 を `.toolchain/` に取得し、
   `sdk/ir/descriptors.bin` から protobuf Java を `build/gen-proto/` に生成。
3. `scripts/generate-services.py` — `sdk/catalog/rpcs.json` から 123 service client
   (+ `TokulyServices.kt` + `ServiceCatalog.kt` + `ProtoRegistry.kt`) を
   `build/gen-kotlin/` に再生成 (決定的)。
4. `javac` + `kotlinc 2.1.20` で SDK・テスト・example を compile。
5. JUnit 5 で全 20 テストを in-process mock に対して実行。

Gradle で使う場合 (`build.gradle.kts` 同梱。検証済み手順は `scripts/build.sh`):

```bash
gradle test   # generateProto → generateServices を経て test
```

## Example

`examples/Quickstart.kt` を参照。mock に対して動かす例:

```bash
# 別ターミナルで reference mock を起動
bash sdk/kotlin/scripts/run-contract-node.sh 8080
# example を実行 (build.sh が classes-example に compile 済み)
TOKULY_BASE_URL=http://127.0.0.1:8080 java -cp ... QuickstartKt
```

## Test

- `src/test/.../WireTest` — サーバ不要: Connect code 対応、config 検証、
  protoJSON round-trip (Timestamp/int64/bytes/enum/nested/oneof)、frame encode/decode。
- `src/test/.../CoverageTest` — 生成カタログが `rpcs.json` の 123 service / 1156 RPC
  と完全一致することを検証 (ビルド時生成の鮮度を保つ smoke test)。
- `src/test/.../ContractTest` — `sdk/contract/cases.json` の全 10 case を binary/JSON
  両モードで実行。in-process mock (`ContractMockServer`: JDK HttpServer + descriptor 駆動)
  が既定。`TOKULY_CONTRACT_URL` を指定すると外部サーバ (例: reference node mock) に対して
  同じ assertion を実行し、byte-level の相互運用を確認できます。
  `TOKULY_CONTRACT_MODES=json|binary|both` で mode を絞れます。

Reference mock との cross-check で見つけて直した実バグ (4件):

- streaming request は単一 envelope で送る (bare body だと `incomplete envelope` で却下)。
- Connect streaming は JSON mode でも envelope framing (改行区切りではない)。
- end-stream frame は binary stream でも JSON (reference 実装の挙動に合わせた)。
- Connect JSON の error details は base64 `value` + protoJSON `debug` (unpadded base64 対応)。

## 生成コードの管理

- typed service client (`*ServiceClient.kt`)、`TokulyServices.kt`、`ServiceCatalog.kt`、
  `ProtoRegistry.kt` はビルド時生成物で **commit しません**。手編集禁止。
  追跡対象は generator (`scripts/generate-services.py`)、protoc 手順
  (`scripts/generate-proto.sh`)、小さな smoke test
  (`CoverageTest`、`WireTest`、`ContractTest` + `ContractMockServer`) のみです。
  生成ツリー (`build/gen-proto/`、`build/gen-kotlin/`) と取得済み toolchain
  (`.deps/`、`.toolchain/`) は gitignore されています (`.gitignore` 参照)。
- protobuf Java (`build/gen-proto/`、約 90MB の protoc 出力) は commit せず、
  pinned protoc での再生成にしています (reproducible)。
- proto 更新時: `python3 sdk/ir/generate.py` (repo root) → `bash sdk/kotlin/scripts/build.sh`。
  CI も同じ手順を実行し、`CoverageTest` と clean-tree check で drift を検出します。

## Support tier / 制約

- Tier 1 (typed protobuf SDK)。request/response は protoc 生成の型付きクラス。
- 対応 RPC: 全 1156 (unary 1152 + server-streaming 4)。client/bidi streaming は
  proto に存在しないため未対応 (IR の `kind` 拡張で対応予定)。
- token の refresh/rotation はしない (`TokenProvider` でアプリ側が供給)。
- `timeoutMs` は unary 全体・stream 確立に適用。無限 stream は未設定推奨。
- フレーム上限 64MiB (超過は `RESOURCE_EXHAUSTED`)。
- protobuf Java 生成物と service client は build 時生成のため、素の `kotlinc` 単体では
  service client だけ compile できない。必ず `scripts/build.sh` か `gradle` 経由で build すること。

## サードパーティのライセンス

vendored (同梱) しているサードパーティファイルはありません。依存はすべてビルド時に
pinned 版を Maven Central (jar) / GitHub releases (toolchain) から取得し、
gitignore された `.deps/` / `.toolchain/` に置きます。ライセンス:

- `protobuf-java` / `protobuf-java-util` 4.29.3 — BSD-3-Clause
- `gson` 2.11.0 — Apache-2.0
- `guava` 33.3.1-jre — Apache-2.0
- `kotlin-stdlib` 2.1.20 — Apache-2.0
- `kotlinx-coroutines-core-jvm` 1.10.1 — Apache-2.0
- `protoc` 29.3 (build toolchain) — BSD-3-Clause
- Kotlin compiler 2.1.20 (build toolchain) — Apache-2.0
- JUnit 5 `junit-platform-console-standalone` 1.11.0 (tests のみ) — EPL-2.0

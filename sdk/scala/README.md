# Tokuly Scala SDK

Scala client for the Tokuly API over Connect RPC (`POST {baseUrl}/{service}/{Method}`).

> 日本語ドキュメント: [README.ja.md](README.ja.md) (Japanese translation of this file).

- Covers all **123 services / 1156 RPCs** with code generated from
  `sdk/catalog/rpcs.json`.
- Unary RPCs come in blocking and `Future`-based flavors.
- The 4 server-streaming RPCs return `TokulyStream`, an incrementally decoded
  `Iterator` — never a buffer-everything call.
- Request/response payloads are validated and (de)serialized through real
  protobuf descriptors built from the committed `FileDescriptorSet`
  (`sdk/ir/descriptors.bin`, bundled as a classpath resource), surfaced as
  `DynamicMessage` and protoJSON (`String`). No `.proto` text is parsed with
  regexes or ad-hoc parsers.
- Failures arrive as `TokulyApiException`, preserving the HTTP status, the
  Connect `code`/`message`/`details`, all response headers, `x-tokuly-error`,
  and the raw body of non-JSON gateway errors.

## Support tier

This SDK is a **Tier 2 (generated dynamic SDK)**: request/response types are
descriptor-driven `DynamicMessage`/protoJSON rather than static case classes,
because reproducibly building and compiling generated code for all 3011
messages / 245 enums is beyond a single practical run even though a mature
Scala generator (ScalaPB) exists. All RPC wrappers are generated, schema
validation and protoJSON conventions (lowerCamelCase, int64-as-string,
bytes-as-base64, Timestamp, enum names, oneof) follow the descriptors, and the
path to Tier 1 (swapping in ScalaPB classes behind the same `ServiceCatalog`
type names and `ConnectTransport` framing) is: keep the generated
service/method wrappers and replace the `DynamicMessage` construction with
generated message classes.

## Requirements

- Java 11+ (verified on OpenJDK 17)
- sbt 1.10.x (see `project/build.properties`)
- Network access to Maven Central is needed only for the first dependency
  download (`protobuf-java`, `protobuf-java-util`, `gson`, `munit`). Tests run
  fully offline against an in-process mock; no Tokuly credentials are needed.

## Install / build

```bash
cd sdk/scala
sbt compile
```

As a library dependency:

```scala
libraryDependencies += "com.tokuly" %% "tokuly-scala-sdk" % "0.1.0"
```

## Test

```bash
cd sdk/scala
sbt test
```

This runs the language-neutral vectors from `sdk/contract/cases.json` (copied
to `src/test/resources/contract/cases.json`) against the in-process
`ContractMock`, plus a `CatalogSpec` that derives the expected service/RPC
counts and descriptor SHA-256 from `sdk/catalog/rpcs.json` and fails on any
drift.

## Usage

```scala
import tokuly.sdk._
import scala.concurrent.ExecutionContext.Implicits.global

val client = TokulyClient(TokulyConfig(
  baseUrl = "https://api.tokuly.example",
  token = sys.env.get("TOKULY_ACCESS_TOKEN"), // String / Option[String] / () => Option[String] also accepted
  clientPlatform = Some("my-scala-app"),
  useBinaryFormat = false, // protoJSON. true (default) means binary protobuf
))

// Generated service client (full API surface, see ServiceCatalog)
val caps = client.auth.getAuthCapabilitiesJson("{}")
println(caps) // {"capabilities":{"passkeysAvailable":true}}

// Dynamic message API (validated against the descriptors)
val req = ProtoJson.parse("""{"handle":"alice"}""",
  TokulyDescriptors.message("tokuly.identity.v1.CheckHandleRequest"))
val res = client.auth.checkHandle(req)

// Async
val f = client.auth.checkHandleJsonAsync("""{"handle":"alice"}""")

// Server streaming (incremental)
client.location.watchFriendLocationsJson("{}").foreach(frame => println(frame))

// Low-level escape hatch (explicit service/method names)
val raw = client.service("tokuly.identity.v1.AuthService").call("CheckHandle", """{"handle":"alice"}""")
```

Error handling:

```scala
try {
  client.auth.checkHandleJson("""{"handle":"taken"}""")
} catch {
  case e: TokulyApiException =>
    println(s"http=${e.httpStatus} code=${e.code} reason=${e.reason.orNull}")
    println(e.details.map(d => s"${d.typeUrl}: ${d.valueJson}"))
}
```

## Example

```bash
cd sdk/scala
sbt "examples/run"
```

`examples/src/main/scala/tokuly/examples/Quickstart.scala` exercises unary,
async, streaming, and error APIs against an in-process mock. No external
credentials are needed.

## Code generation

Everything under `src/main/scala/tokuly/sdk/generated/` is committed
generated code — never edit it by hand. Regenerate from the repository root
(stdlib-only Python, no extra dependencies):

```bash
python3 sdk/scala/tools/generate.py            # regenerate
python3 sdk/scala/tools/generate.py --check    # fail if committed output is stale
```

This verifies the descriptor SHA-256 agreement between
`sdk/catalog/rpcs.json` and `sdk/ir/api.json`, asserts the service /
RPC counts against the catalog, and refreshes the `descriptors.bin` /
`cases.json` copies.
Current descriptor SHA-256:
`42e2621cf38ffe1ee17df22abe130112efcfddefbd931aa94551f751dbf63f5d`.
After any `proto/tokuly` change, rerun `python3 sdk/ir/generate.py` from the repo
root first, then rerun the generator here and review the diff. `CatalogSpec`
needs no manual update: it reads the expected counts/SHA from
`sdk/catalog/rpcs.json`.

### Why the generated output is committed

The generated sources (`ServiceCatalog.scala`, `ServiceClients.scala`,
`TokulyServiceAccessors.scala`, ~1.8 MB total) plus the `descriptors.bin`
resource copy (~646 KB) and the `cases.json` test copy (~8 KB) are committed
to the repository, like the TypeScript SDK's `src/gen` output. The reasons:

- The output is small (~2.5 MB total) and diff-friendly (deterministic,
  sorted, no timestamps).
- Committing keeps `sbt compile`/`sbt test` working from a plain checkout
  without requiring Python or the `sdk/ir` tree at build time, which also
  keeps published artifacts reproducible.
- Staleness is impossible to miss: the `sdk-scala` CI job reruns the
  generator and fails on any diff (`generate.py --check` plus
  `git diff --exit-code`), and `CatalogSpec` derives the expected counts and
  descriptor SHA-256 from `sdk/catalog/rpcs.json`.

## Limits

- No token refresh/rotation: pass a `TokenProvider` function evaluated before
  every request to always use the latest token.
- `timeout` covers the whole request. Cancel by dropping the `Future` and, for
  abandoned streams, calling `TokulyStream#close` to release the connection.
- Client/bidirectional streaming do not exist in the protos and are
  unsupported (if the IR `kind` is ever extended, extend `ConnectFrames` and
  `TokulyStream` accordingly).
- A protobuf-encoded `EndStreamResponse` on a binary stream end-frame is
  ignored (JSON end-frame errors are handled). All 4 streaming RPCs are fully
  usable over JSON.

## Third-party code

This SDK vendors no third-party code: `src/`, `examples/`, `tools/`, and
`project/` are written for this repository, and `generated/` is produced by
`tools/generate.py` from `sdk/catalog/rpcs.json` (see above). The only
third-party artifacts are Maven Central library dependencies declared in
`build.sbt`, none of which are copied into this repository:

- `com.google.protobuf:protobuf-java:3.25.5` (Apache-2.0)
- `com.google.protobuf:protobuf-java-util:3.25.5` (Apache-2.0, BSD-3-Clause)
- `com.google.code.gson:gson:2.10.1` (Apache-2.0)
- `org.scalameta:munit:1.0.2` (Apache-2.0, test scope only)

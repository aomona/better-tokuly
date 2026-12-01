# Tokuly Kotlin SDK

A typed Kotlin client for the Tokuly API. Message types are protobuf-Java classes
generated with `protoc --java_out` from the compiler-validated
`sdk/ir/descriptors.bin`; service clients are Kotlin code generated at build time
from `sdk/catalog/rpcs.json`. All 123 services / 1156 RPCs are covered with no
hand-written subset.

- Unary RPCs are `suspend fun`s; server-streaming RPCs return `Flow<T>`.
- Wire format: Connect binary protobuf by default, Connect JSON (protoJSON,
  lowerCamelCase) optionally.
- Failures throw `TokulyException`, preserving Connect `code` / `message` /
  `details`, response metadata, `x-tokuly-error`, and non-JSON bodies.
- No `.proto` regex parsing anywhere: the source of truth is the validated
  `sdk/ir/descriptors.bin` plus derived `sdk/ir/api.json` / `sdk/catalog/rpcs.json`.

```kotlin
val client = TokulyClient(TokulyConfig("https://tokuly.example", accessToken = "..."))

val caps = client.auth.getAuthCapabilities(
  Identity.GetAuthCapabilitiesRequest.getDefaultInstance(),
)

// typed access to any service via generated extensions
val found = client.search.search(Search.SearchRequest.newBuilder().setQuery("tokuly").build())

// generic accessor (when not importing the extensions)
val searchClient = client.service { transport -> tokuly.sdk.search.v1.SearchServiceClient(transport) }

// server streaming
client.location.watchFriendLocations(Geo.WatchFriendLocationsRequest.getDefaultInstance())
  .collect { println(it) }
```

Generic access also works: `client.service { transport -> SomeServiceClient(transport) }`.

## Install / build / test

Prerequisites: JDK 17, python3, network (first run fetches pinned toolchains).

```bash
cd sdk/kotlin
bash scripts/build.sh   # deps -> proto gen -> service gen -> compile -> all tests
```

`build.sh` does:

1. `scripts/fetch-deps.sh` — pinned jars from Maven Central into `.deps/`
   (protobuf-java 4.29.3, protobuf-java-util, gson, guava, kotlin-stdlib 2.1.20,
   kotlinx-coroutines 1.10.1, JUnit 5 console).
2. `scripts/generate-proto.sh` — pinned protoc 29.3 into `.toolchain/`, generating
   protobuf Java from `sdk/ir/descriptors.bin` into `build/gen-proto/`.
3. `scripts/generate-services.py` — regenerates the 123 service clients plus
   `TokulyServices.kt`, `ServiceCatalog.kt`, `ProtoRegistry.kt` from
   `sdk/catalog/rpcs.json` into `build/gen-kotlin/` (deterministic).
4. `javac` + `kotlinc 2.1.20` compile the SDK, tests, and the example.
5. JUnit 5 runs all 20 tests against the in-process mock.

For Gradle users (`build.gradle.kts` included; the verified path is `scripts/build.sh`):

```bash
gradle test   # runs generateProto -> generateServices, then test
```

## Example

See `examples/Quickstart.kt`. Run it against a mock:

```bash
# in another terminal, start the reference mock
bash sdk/kotlin/scripts/run-contract-node.sh 8080
# run the example (build.sh already compiled it into classes-example)
TOKULY_BASE_URL=http://127.0.0.1:8080 java -cp ... QuickstartKt
```

## Tests

- `WireTest` — no server: Connect code mapping, config validation, protoJSON
  round-trips (Timestamp/int64/bytes/enum/nested/oneof), frame encode/decode.
- `CoverageTest` — the generated catalog matches `rpcs.json` exactly
  (123 services / 1156 RPCs). This is the checked-in smoke test that keeps the
  build-time generated surface current: it fails on any drift between the
  generator output and `sdk/catalog/rpcs.json`.
- `ContractTest` — all 10 `sdk/contract/cases.json` vectors in both binary and
  JSON modes. The in-process mock (`ContractMockServer`: JDK HttpServer +
  descriptor-driven) is the default. Set `TOKULY_CONTRACT_URL` to run the same
  assertions against an external server (e.g. the reference node mock) for
  byte-level interop proof. `TOKULY_CONTRACT_MODES=json|binary|both` narrows modes.

Cross-checking against the reference mock found and fixed 4 real bugs:

- streaming requests must be sent as a single envelope (bare bodies are rejected
  with `incomplete envelope`);
- Connect streaming uses envelope framing even in JSON mode (not newline-delimited);
- end-stream frames are JSON even on binary streams (reference behavior);
- Connect JSON error details use base64 `value` + protoJSON `debug` (unpadded base64).

## Generated code

The typed service clients (`*ServiceClient.kt`), `TokulyServices.kt`,
`ServiceCatalog.kt`, and `ProtoRegistry.kt` are **generated at build time** from
`sdk/catalog/rpcs.json` (via `sdk/ir/descriptors.bin` → `sdk/ir/api.json`) and
are **not committed**. Only the generator (`scripts/generate-services.py`), the
`protoc` step (`scripts/generate-proto.sh`), and the small checked-in smoke
tests (`CoverageTest`, `WireTest`, `ContractTest` + `ContractMockServer`) are
tracked. Generated trees (`build/gen-proto/`, `build/gen-kotlin/`) and the
fetched toolchains (`.deps/`, `.toolchain/`) are gitignored (see `.gitignore`).

- Do not hand-edit generated files; fix the generator instead.
- The protobuf-Java output (`build/gen-proto/`, ~90MB of protoc output) is
  intentionally not committed and is regenerated with pinned protoc instead
  (reproducible).
- After proto changes: `python3 sdk/ir/generate.py` (repo root), then
  `bash sdk/kotlin/scripts/build.sh`. CI runs the same and fails on drift via
  `CoverageTest` plus a clean-tree check.

## Support tier / limits

- Tier 1 (typed protobuf SDK). Requests/responses are protoc-generated typed classes.
- Covered RPCs: all 1156 (1152 unary + 4 server-streaming). No client/bidi streaming
  exists in the protos (future `kind` extensions apply).
- No token refresh/rotation (`TokenProvider` supplies tokens from the app).
- `timeoutMs` covers a whole unary call / stream establishment; leave unset for
  infinite streams.
- Frame cap 64 MiB (larger frames fail with `RESOURCE_EXHAUSTED`).
- The protobuf-Java classes and service clients are build-time generated, so the
  service clients cannot be compiled with bare `kotlinc` alone. Always build via
  `scripts/build.sh` or Gradle.

## Third-party licenses

No third-party files are vendored or committed: every dependency is fetched
pinned from Maven Central (jars) or GitHub releases (toolchains) at build time
into the gitignored `.deps/` / `.toolchain/` directories. Their licenses:

- `protobuf-java` / `protobuf-java-util` 4.29.3 — BSD-3-Clause
- `gson` 2.11.0 — Apache-2.0
- `guava` 33.3.1-jre — Apache-2.0
- `kotlin-stdlib` 2.1.20 — Apache-2.0
- `kotlinx-coroutines-core-jvm` 1.10.1 — Apache-2.0
- `protoc` 29.3 (build toolchain) — BSD-3-Clause
- Kotlin compiler 2.1.20 (build toolchain) — Apache-2.0
- JUnit 5 `junit-platform-console-standalone` 1.11.0 (tests only) — EPL-2.0

## 日本語ドキュメント

日本語版は [README.ja.md](README.ja.md) を参照してください。

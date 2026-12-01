# Tokuly Java SDK

A typed Java SDK for the Tokuly API. It speaks the Connect protocol and
exposes protoc-generated protobuf types with per-service typed clients.
Target issue: #1273.

- **API coverage**: all 123 services / 1156 RPCs generated (1152 unary + 4 server-streaming)
- **Generated types**: protoc-generated protobuf message types (the `tokuly.*` packages) are the public model
- **Transport**: Connect binary (`application/proto`) by default, Connect JSON (protoJSON, lowerCamelCase) optional. Streaming uses `application/connect+proto` / `+json` framing decoded incrementally
- **Error preservation**: HTTP status, Connect `code` / `message` / `details`, response metadata, the `x-tokuly-error` reason, and non-JSON gateway raw text are all kept on `TokulyApiException`
- **Support tier**: Tier 1 (typed protobuf SDK). Java 17+, no transport dependencies beyond `java.net.http`

A Japanese translation of this document lives in [README.ja.md](README.ja.md).

## Requirements

- Java 17 or newer (`javac` / `java`)
- Python 3 with the `protobuf` package (only to run the generator)
- protoc 29+ (only to run the generator; `build.sh` downloads the pinned
  29.3 release automatically when `protoc` is not on `PATH`)
- Dependency jars (fetched from Maven Central at build time, or resolved by Maven):
  - `com.google.protobuf:protobuf-java:4.29.3`
  - `com.google.protobuf:protobuf-java-util:4.29.3`
  - `com.google.code.gson:gson:2.11.0`
  - `com.google.guava:guava:32.0.1-jre` (runtime of `protobuf-java-util`)
  - tests only: `junit:junit:4.13.2`, `org.hamcrest:hamcrest-core:1.3`

## Generated code policy

The generated sources are **not committed**: `protoc` message types
(`tokuly.*`, `build.buf.validate`), the per-service clients
(`dev.tokuly.sdk.client.*`), and `dev.tokuly.sdk.ServiceRegistry` are
produced at build time by `tools/generate.py` from the
compiler-validated `sdk/ir/descriptors.bin`, and are git-ignored (see
`.gitignore`). The repository keeps only the generator, the hand-written
transport (`dev.tokuly.sdk.*`), the contract tests, and the example.

Generation is reproducible and drift-checked:

```bash
cd sdk/java
python3 tools/generate.py --check   # fast gate: no protoc needed
python3 tools/generate.py --protoc /path/to/protoc --wkt-include /path/to/include
```

The generator fails the build when the descriptors drift from
`sdk/ir/api.json` / `sdk/catalog/rpcs.json` (service/RPC counts), or when
an RPC path used by `sdk/contract/cases.json` is missing from the API.
`tools/thirdparty/buf/validate/validate.proto` only satisfies the
`buf/validate/validate.proto` import for code generation; see
[tools/THIRDPARTY.md](tools/THIRDPARTY.md) for provenance.

## Install / build / test

Without Maven (only `javac` / `java`), the bundled `build.sh` regenerates
sources, fetches dependencies, compiles, tests, and runs the example:

```bash
cd sdk/java
./build.sh
```

With Maven (it also needs the generated sources first):

```bash
cd sdk/java
python3 tools/generate.py --protoc /path/to/protoc   # or let build.sh do it
# generated code is large; give javac headroom
export MAVEN_OPTS="-Xmx4g"
mvn package
```

Tests run against an in-process mock HTTP server
(`src/test/java/dev/tokuly/sdk/`); no real Tokuly credentials are needed.
They mirror the language-neutral vectors in `sdk/contract/cases.json`
(success, headers, lowerCamelCase, well-known types, int64/bytes/oneof,
Connect errors, gateway errors, streaming data/end/error frames), plus a
registry test asserting the whole 123-service / 1156-RPC surface resolves
to real generated types.

## Usage

```java
import dev.tokuly.sdk.TokulyClient;
import dev.tokuly.sdk.TokulyClientOptions;
import dev.tokuly.sdk.TokulyStream;
import dev.tokuly.sdk.client.identity.v1.AuthServiceClient;
import tokuly.identity.v1.Identity;

TokulyClient client = TokulyClientOptions.baseUrl("https://api.tokuly.example")
        .accessToken("token")              // or .accessTokenProvider(() -> ...)
        .clientPlatform("my-app/1.0")
        .buildClient();

// blocking unary
AuthServiceClient auth = new AuthServiceClient(client);
Identity.AuthResponse res = auth.signIn(
        Identity.SignInRequest.newBuilder().setIdentifier("alice").build());

// async unary
auth.signInAsync(req).thenAccept(r -> System.out.println(r.getSessionId()));

// server-streaming (incrementally decoded, iterable)
LocationServiceClient geo = new LocationServiceClient(client);
try (TokulyStream<Geo.WatchFriendLocationsResponse> s =
        geo.watchFriendLocations(Geo.WatchFriendLocationsRequest.getDefaultInstance())) {
    for (Geo.WatchFriendLocationsResponse msg : s) {
        System.out.println(msg.getLocation().getUserId());
    }
}
```

Low-level escape hatch (raw protoJSON in/out):

```java
String json = client.invokeJson("/tokuly.identity.v1.AuthService/GetAuthCapabilities", "{}");
```

Error handling:

```java
try {
    auth.checkHandle(Identity.CheckHandleRequest.newBuilder().setHandle("alice").build());
} catch (TokulyApiException e) {
    e.getHttpStatus();   // 429
    e.getCode();         // ConnectCode.RESOURCE_EXHAUSTED
    e.getCodeName();     // "resource_exhausted"
    e.getDetailsJson();  // details as protoJSON (Any) strings
    e.getTokulyReason(); // x-tokuly-error (e.g. "RATE_LIMITED")
    e.getRawBody();      // body of non-JSON gateway errors
}
```

See `examples/Example.java` for the minimal example (runs offline; pass a
base URL and token to make live calls).

## Third-party licences

- `tools/thirdparty/buf/validate/validate.proto` (vendored, build-time
  only): Apache License 2.0, copyright 2023-2026 Buf Technologies, Inc.
  (see the file header and [tools/THIRDPARTY.md](tools/THIRDPARTY.md)).
- Build/runtime dependencies are resolved from Maven Central; their
  upstream-declared licences are: `protobuf-java` / `protobuf-java-util`
  BSD-3-Clause, `gson` / `guava` (+ `failureaccess`, `listenablefuture`,
  `jsr305`, `j2objc-annotations`, `error_prone_annotations`) Apache-2.0,
  `junit` EPL-1.0, `hamcrest-core` BSD. Full texts ship with the artifacts
  and are published with their POM metadata on Maven Central.

## Support tier and limitations

- Tier 1 (typed): generated protobuf types, typed service clients, unary + server-streaming, Connect binary/JSON.
- No client-streaming / bidi-streaming RPCs exist on the proto side today (future IR `kind` extensions will be mapped).
- `details` are kept as protoJSON strings of `google.protobuf.Any` values (not re-inflated into typed `Any`).
- The SDK does not rotate refresh tokens itself; supply one via `accessTokenProvider`.
- No retries / circuit breakers are included; implement them on the caller side.

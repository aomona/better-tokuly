# Tokuly Dart SDK

A typed Dart/Flutter client for the Tokuly API over the Connect protocol
(unary + server streaming, binary and JSON framings). Every service is
callable with generated protobuf message types and per-service typed
clients. The protobuf descriptors are the source of truth: nothing is
hand-written over `dynamic`, and `.proto` text is never parsed.

日本語のドキュメントは [README.ja.md](README.ja.md) にあります。

## Requirements

- Dart SDK `^3.0.0`
- Dependencies, resolved with `dart pub get`: `http`, `protobuf`,
  `fixnum`, `meta`
- No Tokuly credentials needed for tests: they run against the bundled
  in-memory mock server.

## Install

Add the package to your `pubspec.yaml` (local path shown):

```yaml
dependencies:
  tokuly:
    path: sdk/dart
```

Then generate the code and fetch dependencies:

```bash
sdk/dart/tool/generate.sh
cd sdk/dart
dart pub get
```

## Usage

```dart
import 'package:tokuly/src/proto/tokuly/identity/v1/identity.pb.dart' as identity_pb;
import 'package:tokuly/tokuly.dart';

Future<void> main() async {
  final client = TokulyClient(
    baseUrl: 'https://api.tokuly.com',
    accessToken: 'tok_...', // or accessTokenProvider: () async => token
    clientPlatform: 'my-app/1.0.0',
  );
  try {
    final response = await client.authService.checkHandle(
      identity_pb.CheckHandleRequest(handle: 'alice'),
    );
    print('available: ${response.available}');

    await for (final update in client.locationService.watchFriendLocations(
      geo_pb.WatchFriendLocationsRequest(),
    )) {
      print(update);
    }
  } on TokulyApiException catch (e) {
    // HTTP status / Connect code / message / details / metadata /
    // x-tokuly-error.
    print('code=${e.codeName} reason=${e.reason} message=${e.message}');
  } finally {
    client.close();
  }
}
```

Service listing comes from the `client.services` descriptor registry; typed
clients are exposed as `client.<service>` getters (for example
`client.authService`, `client.liveClipService`). All services are generated
at build time (see below); current counts live in `sdk/catalog/rpcs.json`.

Main options (`TokulyClientOptions`):

| Option | Description |
| --- | --- |
| `baseUrl` | API base URL (required) |
| `accessToken` / `accessTokenProvider` | Fixed token or per-request provider, sent as `Authorization: Bearer` |
| `timeout` | Default per-call timeout (30 seconds) |
| `clientPlatform` | `x-tokuly-client` header |
| `headers` | Extra headers attached to every call |
| `useBinaryFormat` | `true` (default) for Connect binary, `false` for Connect JSON (protoJSON) |

Streaming decodes `Stream`s incrementally. Cancel the subscription to stop
consuming. Apply call deadlines with `Stream.timeout()`.

## Generated code and reproducibility

No generated file is committed. Protobuf message types
(`lib/src/proto/**.pb.dart`, from `buf generate`) and typed service
wrappers (`lib/src/generated/*.g.dart`, from
`tool/generate_services.py`) are produced at build time from the
compiler-validated descriptors in `sdk/ir` + `sdk/catalog` and are
git-ignored. The generator fails if the catalog and IR descriptor SHAs
disagree, so the SDK can never silently drift from `proto/`.

Regenerate (run from the repository root):

```bash
sdk/dart/tool/generate.sh
git status --short -- sdk/dart   # only hand-written sources may differ
```

`tool/generate.sh` runs `buf generate --template sdk/dart/buf.gen.yaml`
(requires `protoc-gen-dart` on PATH via
`dart pub global activate protoc_plugin`) followed by
`python3 sdk/dart/tool/generate_services.py` (Python standard library
only). Release flow: run the same script before `dart pub publish`, so the
published package is always built from the current descriptors.

## Build / test / example

```bash
sdk/dart/tool/generate.sh   # once per fresh checkout (or after proto changes)
cd sdk/dart
dart pub get
dart analyze lib test tool example
dart test
dart run example/main.dart                      # offline preview only
dart run example/main.dart --base-url <url> --token <token>  # live calls
```

Tests replay the 10 vectors from `sdk/contract/cases.json` through a Dart
mock server in both binary and JSON modes (no credentials needed). The
coverage test asserts the generated registry matches `sdk/catalog/rpcs.json`
exactly, and that every service has a constructible typed client.

Cross-checking against the reference (connect-node) mock is not part of the
committed suite; with Node available it can be done via:

```bash
# separate terminal: start the reference mock from sdk/contract
dart run tool/verify_against_reference.dart --base-url http://127.0.0.1:28399 --mode json
```

## Support tier and constraints

- **Tier 1 (typed protobuf SDK)**: generated protobuf types, typed service
  clients, unary + server streaming, full Connect binary/JSON support.
- Connect errors surface as `TokulyApiException`. `details` stay as decoded
  JSON (`{type, value, debug}`). `google.protobuf.Any` payloads are not
  resolved through a type registry.
- Client/bidi streaming does not exist in the current API; if the IR ever
  gains that `kind`, the transport will be extended.
- The legacy `package:protobuf` `writeToJson`/`fromJson` (tag-number keys)
  is never put on the wire. JSON mode is always proto3 JSON (lowerCamelCase).
- `timeout` applies to unary calls only. Stream deadlines belong to the
  caller via `Stream.timeout()`.

## Third-party code

No third-party source file is vendored in `sdk/dart`. All dependencies are
declared in `pubspec.yaml` and fetched from pub.dev at build time
(runtime: `http`, `protobuf`, `fixnum`, `meta`; dev: `test`, `lints` — all
under BSD-style licences, see their pub.dev pages). The only other inputs
are the Tokuly protobuf descriptors and the IR/catalog derived from them.
The repository itself is under the root [LICENSE](../../LICENSE).

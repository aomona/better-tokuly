# Tokuly PHP SDK (`tokuly/php-sdk`)

Typed PHP SDK for the Tokuly API. All 123 services / 1156 RPCs are callable
through generated, typed message classes and per-service clients over a
Connect JSON transport. Code is generated from the compiler-validated
protobuf descriptors (`sdk/ir/api.json` / `sdk/catalog/rpcs.json`); no regex
parsing of `.proto` text is performed.

日本語のドキュメントは [README.ja.md](README.ja.md) を参照してください。

- Source descriptor: `42e2621c…f63f5d` (see `DescriptorInfo::DESCRIPTOR_SHA256`
  after generation).
- Requires PHP `>= 8.1` with `ext-json` and `ext-curl`. Zero runtime
  dependencies.

## Installation

```bash
composer require tokuly/php-sdk
```

For a development checkout:

```bash
cd sdk/php
composer install   # zero dependencies; generates the autoloader only
php tools/generate.php   # build the generated API surface (required before use)
composer test            # runs generate, then the full suite
```

## Generated code policy

The generated API surface (`src/Generated/**`, `src/Client/*/*/`) is **not
committed**. It is produced at build time from `sdk/ir/api.json` and
`sdk/catalog/rpcs.json` by the checked-in, deterministic generator:

```bash
php tools/generate.php
```

Run it after `sdk/ir/generate.py` updates the descriptors. Output embeds the
descriptor SHA it was generated from and is byte-for-byte reproducible, so
CI regenerates before testing and any drift between the descriptors and the
generator fails the build instead of shipping stale clients. Hand-written
files (`src/*.php`, `src/Client/ServiceClient.php`, `src/Http/*`) are kept
separate from generated files; never hand-edit generated output.

## Quickstart

```php
use Tokuly\Sdk\TokulyClient;

$tokuly = new TokulyClient([
    'baseUrl' => 'https://api.tokuly.com',
    'accessToken' => getenv('TOKULY_ACCESS_TOKEN'), // string or fn(): ?string
    'clientPlatform' => 'my-app/1.0',              // x-tokuly-client header
    'timeoutMs' => 10000,
]);

// Unary RPC with typed request/response.
$response = $tokuly->authService()->checkHandle(['handle' => 'alice']);
var_dump($response->available, $response->normalized);

// Requests accept arrays or generated messages.
use Tokuly\Sdk\Generated\Identity\V1\CheckHandleRequest;
$request = new CheckHandleRequest(['handle' => 'alice']);
$response = $tokuly->authService()->checkHandle($request);

// Server-streaming RPCs yield incrementally; nothing is buffered.
foreach ($tokuly->locationService()->watchFriendLocations([]) as $event) {
    echo $event->location?->user_id, PHP_EOL;
}

// Low-level escape hatch (plain protoJSON arrays for any RPC).
$data = $tokuly->call('tokuly.identity.v1.AuthService', 'CheckHandle', ['handle' => 'alice']);
foreach ($tokuly->stream('tokuly.geo.v1.LocationService', 'WatchFriendLocations', []) as $message) {
    // $message['data'], $message['headers']
}

// Resolve a typed client from any service name.
$client = $tokuly->service('tokuly.identity.v1.AuthService');
```

## Errors

Connect errors are thrown as `Tokuly\Sdk\Errors\ConnectException` (never
returned as values), preserving the HTTP status, Connect `code`/`message`/
`details`, response metadata, the `x-tokuly-error` reason, and raw bodies for
non-JSON gateway errors.

```php
use Tokuly\Sdk\Errors\ConnectException;

try {
    $tokuly->authService()->checkHandle(['handle' => 'rate-limited']);
} catch (ConnectException $e) {
    $e->getHttpStatus();   // 429
    $e->getConnectCode();  // 'resource_exhausted'
    $e->getErrorMessage(); // 'too many handle checks'
    $e->getDetails();      // [['type' => 'google.protobuf.StringValue', ...]]
    $e->getReason();       // 'RATE_LIMITED' (x-tokuly-error)
    $e->getHeaders();      // lower-cased response headers
    $e->getRawBody();      // only for non-JSON bodies
}
```

## Field conventions

- PHP properties use proto (snake_case) names; `toArray()`/`toJson()` emit
  protoJSON (lowerCamelCase). Both forms are accepted on input.
- `int64`/`uint64` use the protoJSON string form (`'3600'`) as canonical;
  PHP accepts `int|string`.
- `bytes` are raw strings in memory, base64 on the wire.
- `google.protobuf.Timestamp` maps to `\DateTimeImmutable` (microsecond
  precision, RFC 3339 `Z` form).
- Enums accept the name string (protoJSON form) or the number. Unknown
  numbers pass through untouched.
- Unknown fields are ignored (forward-compatible with server additions).
  `null` and empty lists/maps are omitted when sending (oneofs send only the
  member that is set).
- `map` fields are PHP associative arrays.

## Tests

No real credentials or external network required (and no dependencies to
install).

```bash
cd sdk/php
php tools/generate.php   # required first: generated code is not committed
php tests/run.php            # full suite (44 tests)
php tests/run.php --filter ContractVectors
```

Coverage:

- `CoverageTest` — 123 services / 1156 RPCs / 3002 messages / 245 enums:
  no missing generated classes, descriptor SHA agreement.
- `MessagesTest` — codec for nesting, enums, repeated fields, int64, bytes,
  Timestamps, oneofs, maps.
- `EnvelopeTest` — Connect framing and the incremental parser.
- `ContractVectorsTest` — all 10 vectors from `sdk/contract/cases.json`
  replayed against an in-process mock.
- `CurlHandlerTest` — real localhost HTTP (`php -S` started automatically)
  for unary, streaming, and error paths.

## Example

```bash
php examples/basic.php                                              # offline demo
TOKULY_BASE_URL=https://api.tokuly.com TOKULY_ACCESS_TOKEN=... php examples/basic.php
```

## Regeneration

```bash
php tools/generate.php
```

Run after `sdk/ir/generate.py` updates the descriptors. Output embeds the
descriptor SHA and is deterministic (reproducible). Hand-written files
(`src/*.php`, `src/Client/ServiceClient.php`, `src/Http/*`) are separate
from generated files (`src/Generated/*`, `src/Client/*/*Client.php`); never
hand-edit generated files.

## Support tier and known limitations

- Aims at Tier 1: typed generated message types, typed per-service clients,
  unary + server-streaming.
- **Transport is Connect JSON only** (unary: `application/json`, streaming:
  `application/connect+json`). Connect binary (`application/proto` /
  `application/connect+proto`) is not implemented. Connect servers accept
  JSON as canonical, so all 1156 RPCs are usable.
- Generation uses a purpose-built IR-driven generator rather than
  `protoc`/`protoc-gen-php` (the `google/protobuf` runtime), so ~3000 message
  types can be built reproducibly in this environment. Message types are
  validated/converted from descriptor metadata.
- Timestamps are microsecond precision (nanosecond digits are rounded).
- `double` NaN/±Infinity use the protoJSON string form.
- `client`/`bidi` streaming RPCs do not exist in the current API (only the
  4 server-streaming RPCs are covered); the design extends via the IR `kind`.
- Access tokens are fixed strings or synchronous callables. Refresh-token
  rotation is not handled by the SDK.

## Versioning

`0.x` (API, supported descriptor revision, and minimum PHP version changes
are noted in this README). Wire compatibility (paths, headers, error
preservation, full RPC coverage) follows the shared spec in `sdk/README.md`.

## Third-party code

No third-party code is vendored. The runtime requires only PHP itself with
`ext-json` and `ext-curl`; tests and the generator use only the PHP standard
library. Development installs use Composer solely for PSR-4 autoloading.

# Tokuly SDK for Google Apps Script (Tier 3)

The Tokuly API client for Google Apps Script (GAS). GAS has no npm and no
protobuf runtime, and `UrlFetchApp` buffers whole responses, so this SDK is a
**Tier 3 (transport/bindings)** client, not a typed SDK. Requests and
responses are plain JavaScript objects following protobuf JSON mapping
(protoJSON). Service/method coverage comes from a registry generated from the
compiler-validated `sdk/catalog/rpcs.json` (123 services / 1156 RPCs at the
time of writing; the exact counts are pinned in the generated file header).

日本語のドキュメントは [README.ja.md](README.ja.md) にあります。

## Support tier

- Tier 3: transport/bindings. Descriptor-driven wrappers plus a protoJSON
  object API, not generated protobuf types.
- Unary RPCs (1152): `client.call()` / `client.callDetailed()` / generated
  per-service wrappers.
- Server-streaming RPCs (4): `client.collect()` / `client.forEach()`. GAS
  cannot deliver incrementally, so all messages are returned as an array (or
  via callback) after reception. `collectDetailed()` returns
  `{ messages, headers }`.
- Connect errors are thrown as `TokulyError`, preserving the HTTP status,
  Connect `code`/`message`/`details`, response headers, the
  `x-tokuly-error` reason, and the raw text of non-JSON bodies.

## Requirements

- Google Apps Script: V8 runtime (`appsscript.json` is included with
  `runtimeVersion: V8`).
- Running the tests only: Node.js 18+ (no dependencies).

## Install

### Option A: push with clasp

```bash
npm install -g @google/clasp
cp .clasp.json.example .clasp.json  # set your scriptId
clasp push
```

`src/TokulyCore.gs`, `generated/ServiceCatalog.gs`, and `appsscript.json`
end up in the same GAS project. Never commit the real `.clasp.json` — it
holds your personal script ID (a per-directory `.gitignore` already excludes
it).

### Option B: copy into the editor

In the Apps Script editor, paste the full contents of `src/TokulyCore.gs`
and of `generated/ServiceCatalog.gs` each as a `.gs` file (all `.gs` files
share one global scope once concatenated; load order does not matter).

## Usage

```javascript
var client = Tokuly.createClient({
  baseUrl: 'https://api.tokuly.example',
  accessToken: PropertiesService.getScriptProperties().getProperty('TOKULY_ACCESS_TOKEN'),
  clientPlatform: 'gas/1.0',       // optional: x-tokuly-client header
  // headers: { 'x-custom': 'yes' } // optional: extra headers
});

// Generated service wrappers (callable by PascalCase or camelCase name)
var auth = client.service('tokuly.identity.v1.AuthService');
var caps = auth.getAuthCapabilities({});           // synchronous in GAS
var signIn = auth.signIn({ identifier: 'alice', password: 'secret', addAccount: false });

// Low-level call (covers every RPC)
var space = client.call('tokuly.spaces.v1.SpaceService', 'UpdateSpace', {
  spaceId: 'space-1',
  title: 'study group',
  tags: ['study', 'friends'],
  audience: 'SPACE_AUDIENCE_FRIENDS',
  scheduledAt: '2026-12-01T10:00:00Z',
});

// Server-streaming (buffered collection)
var locations = client.collect('tokuly.geo.v1.LocationService', 'WatchFriendLocations', {});
var count = client.forEach('tokuly.geo.v1.LocationService', 'WatchFriendLocations', {},
  function (message) { Logger.log(JSON.stringify(message)); });

try {
  client.call('tokuly.identity.v1.AuthService', 'CheckHandle', { handle: 'taken' });
} catch (e) {
  // TokulyError: e.httpStatus / e.code / e.message / e.details /
  //              e.headers / e.reason (x-tokuly-error) / e.rawBody
  Logger.log(e.httpStatus + ' ' + e.code + ' ' + e.reason);
}
```

`accessToken` accepts a string or a `function(): string` (in GAS the function
must be synchronous; async providers only work outside GAS, e.g. in Node).

## protoJSON conventions

Callers build requests in protoJSON form; the SDK does no conversion.

| proto type | JSON representation | helper |
| --- | --- | --- |
| field names | lowerCamelCase (`device_name` → `deviceName`) | — |
| enum | name string (`PLATFORM_ANDROID`) | — |
| int64/uint64 | string (precision-safe) | `Tokuly.int64(3600)` → `'3600'` |
| bytes | base64 string | `Tokuly.base64Encode(bytes)` / `Tokuly.base64Decode(b64)` |
| Timestamp | RFC3339 string | `Tokuly.toTimestamp(new Date(...))` |
| oneof | include only the set member | — |
| repeated | JSON array | — |

## Tests

No dependencies, no credentials needed. `test/mock_server.mjs` replays the
language-neutral contract vectors (`sdk/contract/cases.json`).

```bash
node --test test/contract_test.mjs
node examples/node_quickstart.mjs
```

The GAS sources load via `vm` as plain scripts (the same concatenation model
GAS uses), so the tests also verify the files parse and run with no module
resolution and no npm.

## Regeneration and generated-output policy

```bash
node tools/generate.mjs            # regenerate generated/ServiceCatalog.gs
node tools/generate.mjs --check    # freshness check (used by CI)
```

The only source is `sdk/catalog/rpcs.json`, which itself derives from the
compiler-validated descriptors (`sdk/ir`). The generator never reads
`.proto` text. The generated file pins the `descriptorSha256` it was built
from, and the contract test asserts full-surface coverage against the
catalog.

`generated/ServiceCatalog.gs` (~170 KB) is committed rather than built on
the fly because GAS has no build step — `clasp push` uploads the working
tree as-is, and editor copy-paste installs need the file present. This
mirrors the TypeScript SDK, which commits its generated output: CI
regenerates and fails on any diff (see the `sdk-google-apps-script` job in
`.github/workflows/ci.yml`), so the checked-in file can never go stale
silently.

## Limitations (documented as Tier 3)

- Untyped: no message types are generated. Field-name typos surface only at
  runtime.
- Streaming is never incremental: `UrlFetchApp` buffers the whole body, so
  `collect`/`forEach` deliver after the full download.
- `timeoutMs` only applies to the Node.js (fetch + AbortController)
  adapter. GAS `UrlFetchApp` has no timeout knob, so it is ignored there.
- Cancellation (AbortSignal) is unsupported in GAS and throws.
- No token refresh rotation. Pass a fixed string or your own token
  provider.
- Connect JSON transport only (no binary protobuf); a deliberate choice for
  GAS usability.

## Layout

```text
sdk/google-apps-script/
  README.md                  # this file (English)
  README.ja.md               # Japanese translation
  .gitignore                 # excludes .clasp.json (personal script ID)
  appsscript.json            # GAS manifest (V8)
  .clasp.json.example        # clasp config example
  package.json               # generate/test scripts only (no dependencies)
  src/TokulyCore.gs          # hand-written core (client/transport/error/envelope)
  generated/ServiceCatalog.gs# generated: registry of all services/RPCs
  tools/generate.mjs         # stdlib-only generator
  examples/Quickstart.gs     # GAS sample
  examples/node_quickstart.mjs # runnable Node demo (with mock)
  test/mock_server.mjs       # dependency-free contract mock server
  test/contract_test.mjs     # contract/smoke tests
```

## Third-party licences

This SDK vendors no third-party code: the core, generator, mock server,
tests, and examples are hand-written for this repository, and
`generated/ServiceCatalog.gs` is produced from the repository's own
`sdk/catalog`. The GAS platform APIs used at runtime (`UrlFetchApp`,
`PropertiesService`, `Logger`) are provided by the Apps Script environment,
not shipped with this SDK.

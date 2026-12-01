# Tokuly Scratch SDK (Tier 3: transport binding)

Scratch 3.0 / TurboWarp extension for the Tokuly API. A dependency-free single script speaking Connect JSON, covering the full Tokuly API surface described by `sdk/catalog/rpcs.json` (123 services / 1155 RPCs at the time of writing). Because this environment cannot bundle a protobuf runtime, it is offered as a **Tier 3 transport binding**, not a typed SDK.

Japanese documentation: [README.ja.md](README.ja.md).

## Support tier / coverage

- Tier 3 (transport/bindings). Not a typed SDK.
- Unary RPCs: all callable via the reporter block.
- Server-streaming RPCs: all 4 supported via watch blocks + hat, decoding Connect frames incrementally.
- Preserves Connect `code` / `message` / `details`, HTTP status, response headers, `x-tokuly-error` reason, and non-JSON raw bodies.
- Bodies are protoJSON (lowerCamelCase) plain objects; no generated protobuf types.

## Requirements

- Runtime: no dependencies; any runtime with `fetch` (browsers, TurboWarp, Node 18+).
- Development (generation/tests only): Node 18+.

```bash
node --version  # v18 or newer
```

## Install (Scratch / TurboWarp)

1. Build the single-file bundle (see below) and add it as the extension URL: `dist/tokuly.scratch.js` (TurboWarp "Add extension from URL" / unsandboxed extensions).
2. Or load three files in order: `generated/tokuly_catalog.js`, then `src/tokuly_core.js`, then `src/tokuly.js`.
3. To try without credentials, start the bundled mock (`tests/mock_server.mjs`) and point the server at `http://localhost:8080`.

> Note: tokens written into Scratch projects are stored/shared in plain text. Handle personal tokens with care.

## Build / generate

`generated/` and `dist/` are **build-time output and are not committed**. They are reproducibly derived from `sdk/catalog/rpcs.json` (which is itself generated from the compiler-validated `FileDescriptorSet` via `python3 sdk/ir/generate.py`). This package never parses `.proto` text with regular expressions. To refresh after a proto change, regenerate from the repo root down: `python3 sdk/ir/generate.py`, then the commands below.

```bash
cd sdk/scratch
node tools/generate.mjs   # generated/tokuly_catalog.{json,js}, generated/coverage.json
node tools/build.mjs      # dist/tokuly.scratch.js (single-file extension)
node tools/generate.mjs --check && node tools/build.mjs --check  # drift check
```

`npm test` and `npm run build` run the generator first (`pretest` / `prepack`), so a fresh checkout works without any checked-in generated files. `npm run test:ci` runs the `--check` drift modes plus the test suite, which is what CI runs.

## Test (no credentials needed)

```bash
cd sdk/scratch
npm test                                   # generate + build + contract/coverage tests
node examples/node_demo.mjs                # demo against the mock
```

Tests verify all 10 vectors from `sdk/contract/cases.json` against a local mock (paths, Connect headers, bearer token, lowerCamelCase, nested/enum/repeated/int64/bytes/Timestamp/oneof, success decode, error preservation, streaming data/end/error frames). Coverage tests assert an exact match with the current `sdk/catalog/rpcs.json` (counts, descriptor hash, every method's path/kind/request/response types) and validate the extension `getInfo` (full service menu, all blocks). The suite asserts equality with the catalog rather than a frozen RPC count, so it stays green as the API grows.

## Examples

- `examples/node_demo.mjs`: unary call, error preservation, streaming.
- `examples/hello.html`: minimal browser use of the `dist` bundle.
- `examples/project.json`: minimal Scratch project using the `tokuly` extension.

```js
const client = new TokulyCore.TokulyClient({
  baseUrl: 'https://api.tokuly.example',
  accessToken: 'YOUR_TOKEN',           // or async () => token
  catalog: TokulyCatalog,             // omit to use globalThis.TokulyCatalog
  clientName: 'my-scratch-project/1.0', // x-tokuly-client header
});
const res = await client.call('tokuly.identity.v1.AuthService', 'GetAuthCapabilities', {});
for await (const msg of client.stream('tokuly.geo.v1.LocationService', 'WatchFriendLocations', {})) {
  console.log(msg);
}
```

## Block reference

| Block | Kind | Description |
| --- | --- | --- |
| `set Tokuly server to [URL]` | command | Connection base URL (`POST {baseUrl}/{Service}/{Method}`) |
| `set Tokuly token to [TOKEN]` | command | Bearer token (empty clears it) |
| `set Tokuly client name to [NAME]` | command | `x-tokuly-client` header |
| `set Tokuly timeout to [SECONDS] seconds` | command | Timeout (0 disables) |
| `call Tokuly [SERVICE] [METHOD] with [BODY]` | reporter | Unary call. BODY is protoJSON JSON. Returns the result as a JSON string |
| `last Tokuly response` | reporter | Most recent successful response (JSON) |
| `field [PATH] of last Tokuly response` | reporter | Reference like `accessToken`, `user.profile.name`, `items.0.id` |
| `last Tokuly error` / `last Tokuly error code` / `last Tokuly error reason` / `last Tokuly HTTP status` / `Tokuly has error?` | reporter/boolean | `code: message`, `x-tokuly-error`, etc. |
| `watch Tokuly [SERVICE] [METHOD] with [BODY]` | command | Start server-streaming (stops a running stream first) |
| `when Tokuly message arrives` | hat | Fires on each received message |
| `latest Tokuly message` / `Tokuly message count` / `Tokuly is watching?` / `stop watching Tokuly` | reporter/boolean/command | Stream state and control |

`SERVICE` is a generated menu with one entry per service; `METHOD` is a string input validated against the catalog (unknown names report an `unimplemented` error instead of sending traffic).

## Limitations (explicit Tier 3 notes)

- No generated protobuf types: plain objects only; enums as strings, int64 as strings, bytes as base64, Timestamps as RFC 3339 strings, passed through as protoJSON.
- Shallow validation only: JSON-object shape plus catalog service/method existence.
- One active stream per extension instance.
- No per-RPC opcodes for every RPC (generic blocks + generated catalog is the idiomatic representation here).

## Generated code policy

- `generated/tokuly_catalog.{json,js}` and `generated/coverage.json` are derived from `sdk/catalog/rpcs.json`; `dist/tokuly.scratch.js` is a concatenation of `src/tokuly_core.js` + the generated catalog + `src/tokuly.js`.
- None of them are committed. They are produced by `node tools/generate.mjs` / `node tools/build.mjs` during the package build (`prepack`), before tests (`pretest`), and in CI (which also runs the `--check` drift modes).
- Hand edits to generated output are never made; the generator output is byte-for-byte deterministic (services/methods sorted, `JSON.stringify` with fixed indentation).

## Third-party code

No third-party code is vendored in this package. `src/` is hand-written; `generated/` and `dist/` are produced from `sdk/catalog` as described above. Runtime has zero dependencies; development uses only the Node standard library.

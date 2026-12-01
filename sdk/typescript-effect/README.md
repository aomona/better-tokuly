# Tokuly Effect-TS SDK (`@tokuly/sdk-effect`)

An Effect-TS client for the Tokuly API: protobuf-es generated message and
service types called through Effect service proxies (`Effect` for unary RPCs,
`Stream` for server-streaming RPCs) over Connect RPC. The protobuf schema is
the source of truth; there are no hand-written `any`/untyped wrappers.

- All 123 services / 1155 RPCs are callable, typed from the generated service descriptors.
- Unary RPCs return `Effect<Response, ConnectError>`; server-streaming RPCs return
  `Stream<Response, ConnectError>`, decoded incrementally (never buffered to completion).
- Wire format: Connect binary protobuf by default, Connect JSON as a debugging fallback.
- Auth, client platform, timeout, and cancellation follow `TokulyClientOptions` and Effect conventions.

Japanese documentation lives in [`README.ja.md`](README.ja.md).

## Use

```bash
cd sdk/typescript-effect
pnpm install
```

```ts
import { Effect, Stream } from "effect";
import { Tokuly, TokulyEffectClient, geo, identity, search } from "@tokuly/sdk-effect";

const client = new TokulyEffectClient({
  baseUrl: "https://tokuly.example",
  accessToken: process.env.TOKULY_ACCESS_TOKEN, // string | () => string | Promise<string> | Effect
  clientPlatform: "my-effect-app",
});

// convenience client
const caps = await Effect.runPromise(client.auth.getAuthCapabilities({}));

// any generated service descriptor gives a typed client
const auth = client.service(identity.AuthService);
const handle = await Effect.runPromise(auth.checkHandle({ handle: "alice" }));

const searchApi = client.service(search.SearchService);
const result = await Effect.runPromise(search.search({ query: "tokuly", pageRequest: { pageSize: 20 } }));

// server streaming (each frame is decoded as it arrives, never buffered to completion)
const locations = client.service(geo.LocationService);
await Effect.runPromise(
  Stream.runForEach(locations.watchFriendLocations({}), (frame) =>
    Effect.log(`update: ${JSON.stringify(frame)}`),
  ),
);
```

Share through a Layer:

```ts
import { Effect } from "effect";
import { Tokuly } from "@tokuly/sdk-effect";

const Live = Tokuly.Live({ baseUrl: "https://tokuly.example", accessToken: "..." });

const program = Effect.flatMap(Tokuly, (client) => client.auth.getAuthCapabilities({}));
await Effect.runPromise(Effect.provide(program, Live));
```

RPC names and request/response types are checked by the generated types; field names
are the generated lowerCamelCase names. JSON conversion, defaults, `oneof`, and
well-known types follow the protobuf-es schema.

Errors arrive in the Effect error channel as `ConnectError`, preserving code,
message, details, and response metadata such as `x-tokuly-error`. Use
`Effect.flip` or `Effect.catchAll` to inspect them:

```ts
const failed = await Effect.runPromise(Effect.flip(client.auth.checkHandle({ handle: "alice" })));
// failed.code / failed.message / failed.details / failed.metadata.get("x-tokuly-error")
```

Gateway/proxy responses that never spoke Connect (for example `502 text/plain
"bad gateway"`) are captured before the transport drops the body and surface as
`TokulyGatewayError` (a `ConnectError` subclass) keeping `httpStatus` and `rawBody`.

## Generated code

`src/gen` and `src/registry.ts` are committed so tests and typechecking work from
a clean checkout. Never edit them by hand; regenerate them from the repository's
`proto/` tree and the compiler-validated IR/catalog:

```bash
cd sdk/typescript-effect
pnpm install
pnpm generate         # buf generate (proto -> src/gen) + registry regeneration
pnpm generate:proto   # protobuf-es output only (buf generate --template buf.gen.yaml ../..)
pnpm generate:registry  # catalog index only (node scripts/generate-registry.mjs)
```

- `src/gen` is protobuf-es output for the whole `proto/tokuly` tree
  (`buf.gen.yaml`: `target=ts`, `import_extension=ts`).
- `src/registry.ts` is generated from `sdk/catalog/rpcs.json` (itself derived from
  the `FileDescriptorSet` via `sdk/ir/generate.py`) by
  `scripts/generate-registry.mjs`. Tests assert it matches the generated
  descriptors method-by-method (names, lowerCamelCase local names,
  `unary` vs `server_streaming` kinds, Connect paths).
- Reproducible: `pnpm generate:proto` is byte-identical when re-run; CI
  regenerates both artifacts and fails on `git diff --exit-code`.

## Test

```bash
cd sdk/typescript-effect
pnpm install
pnpm test            # unit tests (mock fetch) + contract tests (local mock server)
pnpm typecheck
```

Contract tests run all 10 vectors from `sdk/contract/cases.json` against a local
Connect mock server built from this package's own generated descriptors. No real
Tokuly credentials or network access are needed. `sdk/contract/validate.mjs`
additionally checks the vectors against `sdk/ir/api.json`.

## Limits

- Tier 1 typed protobuf SDK. Transport is Connect binary / JSON. gRPC / gRPC-Web are not used.
- Access token refresh/rotation is out of scope: the token provider (string,
  provider function, or context-free `Effect`) must return the current value.
- `Effect` token providers must be context-free (run per request with
  `Effect.runPromise`); providers that require services are not supported.
- `timeoutMs` is the Connect transport default timeout. Compose `Effect.timeout`
  per call for finer control. Cancellation follows Effect interruption via the
  request's `AbortSignal`.
- Server streaming only: the protos define no client or bidirectional streaming.
- Node.js >= 18 required (`fetch` and web streams).
- Pinned revision: descriptor SHA-256
  `cb6501c7668d8ce69141ffb9f3d9fd92859c95b5b3c8e96e5ecb8c07c1a08c52`
  (123 services / 1155 RPCs, including 4 server-streaming RPCs).

## Third-party code and licences

This SDK is MIT (see the repository `LICENSE`). No third-party source is vendored
into the package: runtime and development dependencies are resolved through
`package.json` / `pnpm-lock.yaml` and their licences live in the published
packages:

- `effect` — MIT
- `@bufbuild/protobuf` — Apache-2.0 AND BSD-3-Clause
- `@connectrpc/connect`, `@connectrpc/connect-web`, `@connectrpc/connect-node` — Apache-2.0

The only committed third-party-derived file is generated, not vendored by hand:
`src/gen/buf/validate/validate_pb.ts` is protobuf-es output for
`buf/validate/validate.proto` (Protovalidate) and carries its upstream Apache-2.0
header from Buf Technologies, Inc. It is regenerated by `pnpm generate:proto`
like every other file under `src/gen`.

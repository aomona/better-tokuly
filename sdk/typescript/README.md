# Tokuly TypeScript SDK

A typed client for the Tokuly API: the message and service types are generated from `proto/tokuly` by
protobuf-es and called through a Connect RPC client. The protobuf schema is the source of truth; there is no
hand-written wrapper over `any` or `Record`.

- Every RPC of every service is callable, typed from the generated service descriptors.
- Unary RPCs return a promise; server-streaming RPCs return an async iterable.
- Wire format: Connect binary protobuf by default, Connect JSON as a debugging fallback.

## Use

```ts
import { TokulyClient, identity, geo, search as searchApi } from "@tokuly/sdk";

const client = new TokulyClient({
  baseUrl: "https://tokuly.example",
  accessToken: process.env.TOKULY_ACCESS_TOKEN,
  clientPlatform: "my-ts-app",
});

// convenience client
const caps = await client.auth.getAuthCapabilities({});

// any generated service descriptor gives a typed client
const auth = client.service(identity.AuthService);
const handle = await auth.checkHandle({ handle: "alice" });

const search = client.service(searchApi.SearchService);
const result = await search.search({ query: "tokuly", pageRequest: { pageSize: 20 } });

// server streaming
const locations = client.service(geo.LocationService);
for await (const frame of locations.watchFriendLocations({})) console.log(frame);
```

RPC names, request types and response types are checked by the generated types; field names are the
generated lowerCamelCase ones. JSON conversion, defaults, `oneof` and well-known types follow the protobuf-es
schema.

Errors arrive as `ConnectError` from `@connectrpc/connect`, with code, message, details and metadata; response
metadata such as `x-tokuly-error` is on it.

## Generated code

`src/gen` is committed and must not be edited by hand. After a change under `proto/`:

```bash
cd sdk/typescript
pnpm install
pnpm generate   # buf generate over the repository's proto tree
```

CI regenerates it and fails on a difference.

## Test

```bash
cd sdk/typescript
pnpm install
pnpm test
pnpm typecheck
```

## Limits

- The SDK does not refresh or rotate access tokens: the `accessToken` provider returns the current one.
- `timeoutMs` sets the Connect transport's default timeout; cancellation follows the caller's `AbortSignal`.
- Server streaming is supported; the protos have no client or bidirectional streaming.

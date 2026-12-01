# Tokuly SDK contract suite

言語非依存の contract test vector です。SDK は実ネットワークではなく、この mock server または同等の in-process mock に対して wire behavior を検証します。

## files

- `cases.json` — unary / error / server streaming の test vector
- `mock-server.mjs` — `@connectrpc/connect-node` と generated protobuf schema を使う reference mock server
- `validate.mjs` — cases が `sdk/ir/api.json` と矛盾しないか検査
- `contract.test.mjs` — mock server の self test

## coverage

cases は少なくとも次をカバーします。

- empty unary request
- bearer token / Connect headers
- protoJSON lowerCamelCase
- nested message
- enum
- repeated field
- int64 (`string`)
- bytes (`base64`)
- Timestamp
- oneof
- Connect error
- non-JSON gateway error
- server streaming success/end frame
- server streaming error frame

## validate / test

```bash
cd sdk/typescript && pnpm install --frozen-lockfile
cd ../contract && pnpm install --frozen-lockfile
pnpm validate
node --import tsx --test contract.test.mjs ../catalog/catalog.test.mjs ../ir/ir.test.mjs
```

## English

This directory contains language-neutral contract vectors and a reference mock server for SDK wire-behavior tests.

The mock server uses `@connectrpc/connect-node` and protobuf-es generated schemas. It does not implement Connect framing or serialization by hand. The only deliberate bypass is the non-compliant gateway case, which simulates a proxy returning a plain non-JSON error before Connect traffic reaches the server.

The vectors cover unary success, authentication and Connect headers, protoJSON lowerCamelCase names, nested messages, enums, repeated fields, int64, bytes, timestamps, oneof, Connect errors, non-JSON gateway errors, server-streaming success, and server-streaming end errors.

Validate and test with:

```bash
cd sdk/typescript && pnpm install --frozen-lockfile
cd ../contract && pnpm install --frozen-lockfile
pnpm validate
node --import tsx --test contract.test.mjs ../catalog/catalog.test.mjs ../ir/ir.test.mjs
```

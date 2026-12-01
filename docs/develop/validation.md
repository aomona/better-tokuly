# Request validation

A rule about one request field (a length, a range, a format, a list size, a required value) is written once,
as a [protovalidate](https://protovalidate.com) annotation in the `.proto`. The server enforces it from
generated code before the handler runs, the clients read the same rule for their forms, and the API
reference shows it. Handler code keeps only what needs state.

```proto
import "buf/validate/validate.proto";
import "tokuly/common/v1/options.proto";

message RegisterDeviceRequest {
  string device_name = 6 [
    (buf.validate.field).string.max_len = 100,
    (tokuly.common.v1.reason) = "DEVICE_NAME_TOO_LONG"
  ];
}
```

## What goes where

In the proto, as standard rules:

| Check | Annotation |
|---|---|
| text length, non-empty | `string.max_len` / `min_len` (both count code points) |
| number range | `int32.gte` / `lte` (and the other number types) |
| list size, no duplicates | `repeated.max_items` / `min_items` / `unique` |
| known enum value | `enum.defined_only` (with `not_in: [0]` when `UNSPECIFIED` is not allowed) |
| an ID | `string.uuid`; an ID that may also be a `short_id` uses a predefined rule in `common` |
| no control characters, `#rrggbb`, handle shape | `string.pattern` (RE2) |
| an e-mail address, an `http(s)` URL | `string.email`, `string.uri` |
| two fields of one message (`end >= start`) | message-level `cel` |

An empty value meaning "none" or "default" takes `ignore: IGNORE_IF_ZERO_VALUE`. In code:

- anything that reads the database, the caller or another account (`precondition`, `not_found`, `denied`,
  `already_exists`, "not yourself"), the clock ("in the future"), or a setting (`CONSOLE_EDITABLE` limits;
  the proto may carry the hard ceiling);
- lengths people count in graphemes after `text::clean`: the proto carries a byte ceiling
  (`string.max_bytes`), the code keeps the count;
- the egress policy on URLs, and start-up checks of the configuration.

## Server

- **Generated validators.** [`protovalidate-buffa`](https://github.com/mathematic-inc/protovalidate-buffa)
  compiles every rule, CEL included, to Rust: no interpreter at run time. Each package crate's build
  (`backend/crates/proto/codegen`) runs its generator on the descriptor set it already builds and writes a
  validator for every message of the package, since a request of another package may hold any of them. Its
  buffa and connectrpc versions must match ours: it is pinned exactly and bumped with buffa.
- **Enforced on entry.** `#[protovalidate_buffa::connect_impl]` on a service impl validates the request view
  before the handler runs. A `tokuly-proto` test fails when a service of a package with rules lacks it.
- **The caller first.** `tokuly_core::validation::RequestChecks` answers a caller of a `SignedIn` RPC
  (`tokuly_core::api_access`) without an account with `SIGN_IN_REQUIRED`, and one whose token is not valid
  with that token's reason, before any rule is checked. Handlers still check the caller themselves.
- **Reasons.** Every annotated field names its reason in `(tokuly.common.v1.reason)`; a rule with a reason of
  its own adds a `rule_reasons` entry (`{rule: "repeated.max_items", reason: "TOO_MANY_IDS"}`), and a CEL
  rule's `id` is its reason. `RequestChecks` turns the library's `INVALID_ARGUMENT` into our error: the first
  violation's reason in `x-tokuly-error`, its field and rule in the message, the `buf.validate.Violations`
  detail kept. `tokuly-proto` tests fail on a rule without a reason, `packages/i18n/src/reasons.test.ts` on
  a reason without texts.
- **Rules stay cheap.** protovalidate checks every rule of a request, not only until the first failure, so a
  `max_items` does not stop a CEL rule from walking all of an overlong list. Every comprehension over a list
  or map sits under a guard on that same field that CEL stops at
  (`this.columns.size() > 12 || this.columns.all(…)`), no larger than its `max_items`; uniqueness is
  `repeated.unique`. The `cel_bounds` test fails on any other walk.

## Clients

- `packages/api/buf.gen.yaml` sets `include_imports`, which generates the `buf/validate` types the rules are
  read from.
- Input limits (`maxLength`, counters, steppers) are read from the schema with `rulesOf`, `maxLength` and
  `clip` from `@tokuly/api`, not written into components.
- Checking before sending: `requestRules()` in `@tokuly/api` loads
  [`@bufbuild/protovalidate`](https://github.com/bufbuild/protovalidate-es) and answers
  `refusal(schema, message)` with the reason the server would refuse it with, so a form shows that reason's
  text. It carries a CEL and an RE2 engine, so it is never in an entry bundle: each app loads it on demand
  through `useRequestRules` (`apps/*/src/lib/request-rules.ts`).

## API reference

`backend/crates/dev/src/reference.rs` turns the rules into the JSON Schemas it serves (`maxLength`,
`minimum`, `maxItems`, `uniqueItems`, `pattern`, `format`) and adds the rules themselves (`x-rules`, with
message-level CEL rules on the message) and the reasons (`x-reasons`).

## Buf and builds

- `buf.yaml` depends on `buf.build/bufbuild/protovalidate`, pinned in `buf.lock`; the first `buf build` on a
  machine fetches it into buf's cache. Docker builds and CI path filters take `buf.lock` with `buf.yaml`.
- `buf lint` checks the annotations themselves (a `max_len` below its `min_len` fails). `buf breaking`
  ignores them: a tightened rule rejects what older clients send, so say so in the pull request.
- Validators are generated for every message, rules or not, and are part of each package crate's build: a
  change to a package recompiles only it and the packages importing it.

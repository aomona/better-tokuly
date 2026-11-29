# Request validation

A rule about one request field — a length, a range, a format, a list size, a required value — is written
once, as a [protovalidate](https://protovalidate.com) annotation in the `.proto`. The server enforces it from
generated code before the handler runs, the clients read the same rule for their forms, and the API
reference shows it. Handler code keeps only what needs state. This is the design; the pilot (#737) builds
it for `notify`, the other domains follow in #738–#742.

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

| `ensure!` today | annotation |
|---|---|
| `s.chars().count() <= N`, `!s.is_empty()` | `string.max_len` / `min_len` (both count code points) |
| `(a..=b).contains(&n)` | `int32.gte` / `lte` (and the other number types) |
| `list.len() <= N`, `!list.is_empty()`, no duplicates | `repeated.max_items` / `min_items` / `unique` |
| `kind.as_known().is_some()` | `enum.defined_only` (with `not_in: [0]` when `UNSPECIFIED` is not allowed) |
| `parse_id(id)?` | `string.uuid`; an ID that may also be a `short_id` gets a predefined rule in `common` |
| no control characters, `#rrggbb`, handle shape | `string.pattern` (RE2) |
| an e-mail address, an `http(s)` URL | `string.email`, `string.uri` |
| two fields of one message (`end >= start`, `back != front`) | message-level `cel` |

Empty meaning "none" or "default" takes `ignore: IGNORE_IF_ZERO_VALUE`. In code:

- anything that reads the database, the caller or another account (`precondition`, `not_found`, `denied`,
  `already_exists`, "not yourself"), the clock ("in the future", "within two years"), or a setting
  (`CONSOLE_EDITABLE` limits: the proto may carry the hard ceiling);
- lengths people count in graphemes after `text::clean`: the proto carries the byte ceiling
  (`string.max_bytes`, `N × 40`), the code keeps the count;
- the egress policy on URLs, and start-up checks of the configuration.

Count on 2026-11-29: 1,486 `ensure!` outside tests. 242 check the configuration at start-up, 637 are
state and authorization, 607 are `invalid`. Of those, about 275 are plain field rules and enum checks,
63 grapheme or cleaned lengths, 9 settings, and of the other 260 roughly a third are same-message
comparisons, patterns and fixed sets. About 350 move to the proto.

## Server

- **Generated validators.** [`protovalidate-buffa`](https://github.com/mathematic-inc/protovalidate-buffa)
  (Apache-2.0 OR MIT) is protovalidate for buffa messages, owned and views; the other Rust ports
  (`prost-protovalidate`, `protify`) need prost. Its plugin compiles every rule, CEL included, to Rust:
  no interpreter at run time, 2872/2872 conformance cases. `backend/crates/proto/build.rs` runs the
  plugin's `scan` and `emit` on the descriptor set it already builds (no extra binary) and includes one
  `.validate.rs` per package. Its buffa and connectrpc versions must match ours: pin it exactly and bump
  it with buffa.
- **Enforced on entry.** `#[protovalidate_buffa::connect_impl]` on every `impl …Service for` validates the
  request view before the handler runs, without an owned copy; CI checks that no service impl lacks it.
- **Reasons.** Every annotated field names its reason in `(tokuly.common.v1.reason)`: one per field (a
  field with two today, `PASSWORD_TOO_SHORT` / `PASSWORD_TOO_LONG`, gets one text naming both bounds).
  An interceptor in `tokuly_core` turns the library's `INVALID_ARGUMENT` with `buf.validate.Violations`
  into our error: the first violated field's reason in `x-tokuly-error`, its rule and path in the message.
  A `tokuly-proto` test fails on an annotated field without a reason. RPC comments keep listing their
  reasons (`packages/i18n/src/reasons.test.ts`).

## Clients

- `packages/api/buf.gen.yaml` sets `include_imports`, which generates `buf/validate/validate_pb.ts`
  (12 kB gzip, once).
- Limits on inputs (`maxLength`, counters, steppers) are read from the schema (protobuf-es `getOption`)
  instead of the ~200 numbers written into web and mobile components today.
- Checking before sending: [`@bufbuild/protovalidate`](https://github.com/bufbuild/protovalidate-es)
  (Apache-2.0) runs the same rules and maps a violation to the same reason, so the form shows the
  `errors` text the server would cause. It carries a CEL and an RE2 engine, 94 kB gzip: load it with
  `import()` from forms, never in the entry bundle. Its Standard Schema adapter plugs into TanStack
  Form (#732).

## API reference

`backend/crates/dev/src/reference.rs` turns the rules into the JSON Schemas it already serves
(`maxLength`, `minimum`, `maxItems`, `uniqueItems`, `pattern`, `format`) and names the reason; a CEL rule
is shown as its message.

## Buf and builds

- `buf.yaml` depends on `buf.build/bufbuild/protovalidate`, pinned in `buf.lock`; the first `buf build` on a
  machine fetches it into buf's cache. Docker builds and CI path filters take `buf.lock` with `buf.yaml`.
- `buf lint` checks the annotations themselves (a `max_len` below its `min_len` fails). `buf breaking`
  (`WIRE_JSON`) ignores them: a tightened rule rejects what older clients send, so say so in the PR.
- Build cost, measured on `notify` + `common` in a scratch crate (debug, clean build of the crate): the
  validators add 28 % to the generated source, 14 % CPU time (20.3 → 23.2 s) and 12 % peak memory
  (403 → 453 MB). The plugin writes an impl for every message and view, rules or not, so the cost comes
  with the package, not the rule: for the whole API 16.7 MB next to 72.4 MB (23 %). Expected for the full
  `tokuly-proto` build: +10–15 %. Only messages reachable from an RPC input are passed to `emit`; the
  pilot measures the real build.

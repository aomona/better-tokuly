# Tokuly backend

Rust workspace. One binary (`tokuly`, crate `crates/server`) runs every role: `tokuly api`,
`tokuly realtime` (the WebSocket/WebTransport gateway), `tokuly worker`, `tokuly migrate`, and `tokuly all`
for all of them in one process. The operator commands (`dead-letters`, `rekey`, `config`, `promote-admin`, …)
are listed by `tokuly --help`. `tokuly demo` is a client of the API, not a role: the demo simulator
(`crates/demo`).

## Layout

```
proto/tokuly/<domain>/v1/<domain>.proto   API contract (repo root), one package per domain
backend/migrations/NNNN_<domain>.sql      schema, one numbered range per domain
backend/crates/proto                      generated messages + Connect service traits, one Cargo feature per package
backend/crates/core                       shared foundation: database, cache, bus, events, jobs, realtime, egress, settings
backend/crates/testkit                    integration test harness
backend/crates/<domain>                   one crate per domain
backend/crates/server                     the binary; wires domains together
backend/crates/demo                       the demo simulator (`tokuly demo`)
```

Domains and their migration numbers. The binary serves all of them (`crates/server/src/app.rs`):

| crate | migration | depends on (crates) |
|---|---|---|
| core | 0001 | — |
| identity | 0100 | media |
| social | 0200 | identity |
| geo | 0300 | social, media |
| media | 0400 | — |
| stamp | 0500 | identity, media, wallet |
| chat | 0600 | social, stamp, media |
| notes | 0700 | social, stamp, media, emoji |
| video | 0800 | social, media |
| live | 0900 | social, media, stamp, wallet, video |
| shorts | 1000 | social, media, video |
| engagement | 1100 | identity, social, media, stamp, emoji |
| notify | 1200 | identity |
| feed | 1300 | identity, social, media |
| wallet | 1400 | identity |
| search | 1500 | identity, social |
| admin | 1600 | identity |
| emoji | 1700 | identity, media |
| ask | 1800 | social, media, stamp, wallet |
| quest | 1900 | social, wallet |
| plans | 2000 | social |
| school | 2100 | social |
| spaces | 2200 | social |
| community | 2300 | social, media, stamp |
| dev | 2400 | identity |
| moments | 2500 | social, media, stamp |
| federation | 2600 | media |
| realtime | — | — |

A crate may only depend on crates listed for it (plus `core`, `proto`, `identity`). Everything else goes
through events, so the graph stays acyclic and domains stay replaceable. `tools/ci/domain-boundaries.py`
checks the dependencies and the SQL against this table: keep its three-column format.

What each domain does, and what it offers other domains, is in `docs/domains/<domain>.md`.

## API packages

`tokuly-proto` compiles only the proto packages a build asks for: every package is a Cargo feature of the
same name (`chat` is `proto/tokuly/chat`, `tokuly_proto::chat`), and nothing is on by default. A crate lists
the packages its code names, and in `[dev-dependencies]` the ones only its tests name; an unresolved import
of `tokuly_proto::chat` means the feature is missing from your `Cargo.toml`.

```toml
[dependencies]
tokuly-proto = { workspace = true, features = ["chat", "common", "media"] }

[dev-dependencies]
tokuly-proto = { workspace = true, features = ["social"] }
```

Each package is generated in a crate of its own (`crates/proto/packages/<package>`,
`tokuly-proto-<package>`) that depends on the crates of the packages it imports, so a `.proto` change
recompiles that package and the ones importing it, not the whole API. When a `.proto` starts importing
another package, add that package to its feature in `crates/proto/Cargo.toml` and to its crate's
dependencies (`cargo test -p tokuly-proto` checks both). A new package needs a feature and a crate: copy
one under `packages/`.

## Running

```sh
tools/dev/infra.sh install            # once: the service binaries
tools/dev/infra.sh up                 # Postgres, Valkey, NATS, RustFS, ClickHouse, Meilisearch, Mailpit, LiveKit
eval "$(tools/dev/infra.sh env)"      # TOKULY_* variables for that infrastructure
cd backend
cargo run -p tokuly-server -- all     # migrations + API + realtime gateway + workers
```

`buf` must be on `PATH`: every package crate's build runs `buf build`.

## Testing

```sh
cargo test -p tokuly-<domain>         # needs the infrastructure and the env above
tools/ci/domain-boundaries.py         # the domain table against Cargo.toml and SQL (repo root)
buf lint                              # repo root
```

How integration tests are written (the testkit, the shared database, what a run creates and removes):
[`docs/develop/testing.md`](../docs/develop/testing.md#backend).

## Read next

- [`docs/develop/backend/domain.md`](../docs/develop/backend/domain.md): the shape of a domain crate,
  handlers, errors, authorization, rate limits.
- [`docs/develop/backend/database.md`](../docs/develop/backend/database.md): PostgreSQL conventions and
  migrations, before and after a release.
- [`docs/develop/backend/cross-domain.md`](../docs/develop/backend/cross-domain.md): direct calls, events,
  generic topics, jobs, realtime pushes, egress.
- [`docs/develop/backend/settings.md`](../docs/develop/backend/settings.md): declaring a setting.
- [`docs/develop/proto.md`](../docs/develop/proto.md) and [`docs/develop/validation.md`](../docs/develop/validation.md):
  API conventions, comments and field rules.
- [`docs/develop/backend/checklist.md`](../docs/develop/backend/checklist.md): check your crate against it
  before opening a pull request.

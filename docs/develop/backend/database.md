# Database

PostgreSQL 18 with PostGIS, one migration range per domain ([`backend/README.md`](../../../backend/README.md)).

## Conventions

- Primary keys `uuid PRIMARY KEY DEFAULT uuidv7()`; `timestamptz` everywhere; `created_at`/`updated_at` with
  the `set_updated_at()` trigger.
- Reference users with `REFERENCES users (id) ON DELETE CASCADE` (accounts are anonymized, not removed, so
  this fires only on hard cleanup). No foreign keys to tables of domains you do not depend on.
- Another domain's tables are off limits, with one exception: read-only joins and lookups on identity's
  `users` table (names, status, deleted or banned) where a call per row would be wasteful. Never write to it
  or add indexes, functions or triggers on it.
- Queries are runtime-checked `sqlx::query_as::<_, Row>` / `query_scalar` with `#[derive(sqlx::FromRow)]`
  rows. Static SQL strings only; a query that must be assembled uses `sqlx::QueryBuilder` or
  `sqlx::AssertSqlSafe(format!(…))` with no user input in the string (bind everything).
- `citext` columns are selected as `col::text`.
- Structured values that mirror API messages (images, for example) are stored as proto JSON in `jsonb`. Give
  tables an `attrs jsonb NOT NULL DEFAULT '{}'` column where per-row extras are likely.
- Keyset pagination with `Page` (`page.fetch()` rows, `page.finish(&mut rows, key)`).
- A multi-step change runs in one transaction (`core.db.begin()`), with its events emitted on the same
  transaction ([events](cross-domain.md#events)). Inside a transaction, read on the transaction, not the
  pool: holding one connection while waiting for another starves the pool under load.

## Migrations

Plain SQL, no down migrations, numbered in the domain's range: `0600_chat.sql`, then
`0601_chat_<what>.sql`. Tests rebuild their database from the files on every run and list the files they
need by number (a test that lists `"0600"` gets `0601…` too). A number is used once (sqlx knows a migration
by it).

A file a stable release shipped is listed in `backend/migrations/frozen.sha384` and never changes: a server
test and every deployment's `tokuly migrate` refuse an edited one. A file not listed there may still be
edited in place. Upgrades from alpha and beta releases are not supported.

## After a release

A schema change is a new file in the domain's range, and it:

- applies after every released file on an upgrade but in number order on a fresh install: use only what
  lower-numbered files create (`tools/ci/migrations-upgrade.sh` checks both end the same, on the release's
  demo data);
- takes no long lock: an index is built with `CREATE INDEX CONCURRENTLY`, alone in a file that starts with
  `-- no-transaction`; a `NOT NULL` column comes with a `DEFAULT`; big rewrites and backfills go to a job;
- leaves the previous release's binary working on the new schema, because the API and the workers are
  replaced one after the other: add columns and tables, never rename them; drop a column one release after
  the code stopped using it (`tools/ci/previous-release.sh` checks this at every release).

Freezing the files is a release step ([`docs/agents/release.md`](../../agents/release.md#freezing-migrations)).

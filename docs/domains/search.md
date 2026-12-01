# search — 検索

Crate `tokuly-search`, migration `1500_search.sql`, API `tokuly.search.v1`
(`SearchService`, `SearchAdminService`; no realtime event). Depends on
`identity` and `social`. Meilisearch holds the index; the core settings
`TOKULY_MEILI_URL` and `TOKULY_MEILI_KEY` point at it.

Unified search with per-kind tabs, typeahead, trending queries and per-user
recent searches. `SearchService` works without signing in except the caller's
own history; every RPC of `SearchAdminService` needs the `admin` role.

## Behaviour

- **The registry is the truth, the engine a copy.** Every document is stored
  in `search_documents` with the ID of the event that produced it. Event IDs
  are UUIDv7, so a change older than what is stored is dropped: redeliveries
  are harmless and the order per document holds. A delete leaves a tombstone
  that outlives the event stream's retention, so an older upsert arriving late
  cannot bring the document back.
- **The indexer** copies pending rows into Meilisearch in batches, one
  add-or-replace and one delete task per kind, and waits for the engine
  before marking rows written. An advisory lock lets one process index at a
  time, which keeps the engine in registry order. A failed pass marks nothing
  and repeats; while Meilisearch is down changes accumulate in the registry.
- **One index per kind** (`<prefix>_<kind>`), all with identical settings:
  searchable `title`, `handle`, `tags`, `text` in that order of importance;
  Japanese and English tokenization; typos tolerated only in longer words,
  never on `handle` nor numbers. The settings must stay identical across
  kinds: the "all" tab is a federated search that merges indexes rule by rule.
- **Matching**: a document matches when it contains every word of the query
  (the last word may be a prefix; double quotes make a phrase). Dropping
  trailing words is not used: Japanese is segmented into morphemes, and
  「おさんぽ」 would otherwise match every text containing 「お」.
- **`rank`** orders equally relevant documents from the popularity `score`
  and the age on the kind's time scale. Timely kinds (`note`, `video`,
  `short`, `live`, `clip`, `news`, `answer`, `thread`, `space`) lose a factor
  of ten per quarter; evergreen kinds (`user`, `channel`, `playlist`,
  `stamp_pack`, `place`, `hashtag`, `emoji`, `community`) per decade. In the
  "all" tab `user` and `channel` (and slightly `community`, `place`,
  `hashtag`) win near-ties through federation weights.
- **Never returned**, whatever the index holds: documents owned by users the
  caller blocked or was blocked by (`tokuly_social::graph::blocked_ids_either`,
  applied as an engine filter so counts and pages are right, and again on the
  hits), and documents of suspended or deleted owners (kept out of the index
  by the indexer, filtered on the hits for the moments before it catches up).
- **Channel content does not name its owner**: hits of `channel`, `video`,
  `short`, `live`, of a `playlist` whose `extra.channel_id` is set and of a
  `clip` with `extra.channel_clip = true` carry no `owner` (except for the
  owner), and an `owner_id` search by anyone else leaves those out, hits and
  counts alike. `owner_id` stays in the index for blocks, suspensions and
  deletion.
- **Highlights** are `TextSegment`s of plain text, never markup. The engine
  marks matches with two private-use characters that are removed (with control
  characters) from every document before indexing, so content can neither
  inject markup nor forge a highlight.
- **Trending and completions.** A search counts when it is the first page of
  a signed-in user's search, found something, was not flagged `skip_history`,
  the user has not paused their history, and the query is short and not
  blocked; guests never count. Counters live in Valkey per hour as a
  HyperLogLog of distinct users per query, and nothing else records who
  searched what. A query qualifies only when enough *distinct* users searched
  it within the window, so one person cannot make something trend, and a query
  only one person typed is never shown to anyone else. Blocked terms
  (`SearchAdminService.AddBlockedTerm`) keep every query containing them out
  of trending and completions at once.
- Recent searches: one entry per distinct query (case-insensitive), a few
  dozen per user, included in the data export. Analytics `search.query` per
  first page (matches, `kind`, `tags_only`); the query text is not recorded.

## For other domains

Publish what everyone may find from the transaction that changes it:

```rust
outbound::index(&mut *tx, SearchDoc { kind: "video".into(), id, title, text, tags, owner_id,
    public: true, image_url, path, created_at, score, extra }).await?;
outbound::unindex(&mut *tx, "video", id).await?;
```

- `kind` is one of `user`, `channel`, `note`, `video`, `short`, `live`,
  `clip`, `playlist`, `stamp_pack`, `place`, `hashtag`, `news`, `answer`,
  `emoji`, `community`, `thread` or `space` (`crates/search/src/kinds.rs`);
  another kind is logged and dropped. `user` documents are built by this
  domain; do not publish them.
- `public = false` removes the document.
- `owner_id` is the account the document belongs to: block lists,
  suspensions and account deletion act on it. Use none (or the nil UUID) for
  content without an owning account.
- `score` is the popularity signal; publish again when it changed enough to
  matter. Publishing an unchanged document costs one row update and no engine
  write.
- `extra` is returned to clients as `SearchHit.extra_json`; a string `handle`
  in it becomes searchable (exact matches only).
- Texts are cleaned on the way in: single line, control characters removed,
  length-limited.
- Republish everything of your kind when `search.reindex.requested` names it.

## Events

Emitted: `search.reindex.requested` (`{ kind, requested_by }`) — an
administrator called `SearchAdminService.Reindex`; the domain owning `kind`
republishes all its public documents.

Consumed (durable consumer `search`; every effect is versioned by the event's
ID or states the current truth, so duplicates and reordering change nothing;
an unreadable payload is logged and acknowledged):

- `search.changed` — the document is stored in or removed from the registry.
- `identity.user.created` / `.updated` / `.privacy_changed` — the user's own
  document is rebuilt from identity: display name, handle, bio, avatar;
  searchable only while the account is active and findable by anyone
  (`tokuly_identity::settings::findable_by_anyone`: `discoverable_to` everyone,
  never a minor). Its score is profile views, higher when verified.
- `identity.user.banned` / `.unbanned` — the user's document and everything
  they own leave or return to the indexes (they stay in the registry).
- `identity.user.deleted` — every document they own is removed for good; their
  recent searches and history setting are deleted; blocked terms and synonym
  groups they entered lose the reference to them.
- `admin.content.removed` — the document of the moderated subject is removed
  (the owning domain unindexes it too; this makes the takedown immediate).

## Background work

`Search::spawn_workers` (worker processes):

- Index setup (`ensure_indexes`, retried until the engine answers), then the
  indexer loop, at once when this process stored a change.
- Job `search.reindex.users` — rebuilds every user document from identity in
  steps; queued by `Reindex` of the user kind. Queue it once after the first
  deployment to make existing accounts searchable.
- Job `search.synonyms.apply` — applies the stored synonym groups to every
  index; queued by `SaveSynonymGroup` / `DeleteSynonymGroup`.
- Trending refresh — folds the window (recent hours weigh more) into
  `search_popular_queries`.
- Retention (hourly) — tombstones the engine has seen and popular queries
  that have not qualified for a month.

## Registrations

- Exporter `search`: recent searches and the history setting.
- The server calls `Search::new(core, identity, cfg)` (registers the
  exporter), `register(router)`, `setup().await` as a migrate step (creates
  the indexes and applies settings, idempotent) and `spawn_workers()`. API
  processes need no setup of their own: a search that finds the indexes
  missing creates them and tries again.
- The engine needs the `attributeRank` and `wordPosition` ranking rules,
  `localizedAttributes` and federated search with merged facets; the version
  the stack ships is in `compose.yaml`.

## Settings

`TOKULY_SEARCH_*`: index prefix, indexer batch and interval, search and
typeahead rate limits, and trending (minimum distinct users, window, half-life,
refresh interval, list size). Defaults are in `tokuly.example.toml`.

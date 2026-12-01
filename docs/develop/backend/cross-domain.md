# Talking to other domains

A domain calls only the crates it depends on ([the domain table](../../../backend/README.md)). Everything
else is asynchronous, through `tokuly_core`. What each domain offers, emits and consumes is in its own
`docs/domains/<domain>.md`.

## Direct calls

- `tokuly_identity::{summaries, summaries_ordered, summary}` → `UserSummary`; `users::pick(&map, id)`;
  `settings::privacy_of`.
- `tokuly_media::assets::{require_ready, require_image_json, find_many}` to attach uploads (checks ownership,
  purpose and processing state); `AssetRow::to_attachment()`.
- `tokuly_social::graph` for friendship, blocks and audience checks.

## Asynchronous

| Need | Use |
|---|---|
| Tell other domains something happened | `events::emit(&mut *tx, "domain.entity.verb", Some(actor), &payload)`; payload structs live in the crate's public `events` module |
| React to another domain | `events::consume(bus, "durable-name", &["identity.user.deleted"], opts, cancel, handler)` in `spawn_workers` |
| Notify a user (inbox and push) | `outbound::notify(&mut *tx, &NotificationRequest::new(user, "chat.message", title, body, path).actor(me))` |
| Activity log, friends feed | `outbound::activity(&mut *tx, &ActivityEntry::new(…))` |
| Make something searchable | `outbound::index(&mut *tx, SearchDoc { … })` / `outbound::unindex` |
| Push to connected clients | `core.rt` ([below](#realtime-pushes)) |
| Background work | `core.jobs.enqueue("media.transcode", &payload)`, handled by `core.jobs.run(…)` in `spawn_workers` |
| Fetch a URL that comes from outside (previews, feeds, webhooks, push endpoints) | `tokuly_core::egress`: `check_url`, `client_builder(Some(policy), timeout)` (guarded resolver, no redirects, no proxy), `check_peer`, `read_capped` |
| Product analytics | `core.analytics.track(AnalyticsEvent::new("video.view").user(…).subject("video", id))` |
| Comments, likes, reports on your content | a `SubjectResolver` for your `SubjectType` in `core.subjects` |
| Personal data export | a `DataExporter` in `core.exporters` |
| Extra profile fields | implement `tokuly_identity::ProfileExtension` |

Every domain handles `identity.user.deleted` by deleting or anonymizing that user's data.

## Events

Events go through a transactional outbox into the `EVENTS` JetStream stream (`tokuly_core::events`), so an
event is published exactly when its transaction commits. Topics are `<domain>.<entity>.<verb>`; payloads
are JSON.

- Delivery is at least once and not always in order: a consumer gives the same result when an event
  arrives twice, late, or after the row it names is gone.
- A new consumer starts with the events published from when its worker started; one that needs the
  stream's history asks for `StartAt::All`. An existing consumer keeps its place.
- Keep events small: the relay drops and logs an event too large for the bus. `visible_to` lists are
  bounded by `events::MAX_VISIBLE_TO` (`events::bounded_audience`).
- Return an error from a handler only for something a retry can fix. An event that can never be handled
  (the row is gone, the payload makes no sense) is logged and answered `Ok(())`.

## Dead letters

A failing event is retried with a growing delay, a job up to its `max_deliver`; then it is buried on the
`DEAD` stream with its payload, the consumer it failed in and the last error, for
`TOKULY_DEAD_LETTER_RETENTION_DAYS`. Once the cause is fixed:

```sh
tokuly dead-letters list             # what is buried, where it failed and why
tokuly dead-letters redrive          # publish everything again
tokuly dead-letters redrive notify   # only what failed in consumers whose name starts with notify
```

The staff console shows the same to admins, without payloads. A redriven event reaches only the consumer it
failed in (header `Tokuly-Redrive-For`). When an account is erased, identity removes every letter that
mentions it except `identity.user.deleted` itself, which holds only the ID: redriving it is how a consumer
that failed still erases its part.

Each worker reports the backlog as OTLP metrics (`tokuly.outbox.oldest_age`, `tokuly.consumer.pending`,
`tokuly.consumer.unacknowledged`, `tokuly.dead_letters`; `tokuly_core::backlog`) and is healthy while its
outbox relay runs (`TOKULY_WORKER_HEALTH_LISTEN`, `/healthz`).

## Changing a payload

New code reads payloads written by releases weeks old: events stay on the stream and dead letters are
redriven as they were buried. So a payload only grows.

- Add fields, never rename or retype one. A new field is optional for readers (`#[serde(default)]` or an
  `Option`): old events lack it.
- Remove a field over two releases: the first stops reading it, the second, once the longest dead-letter
  retention has passed, stops writing it.
- A different meaning is a new topic (`…v2` or a new verb), emitted next to the old one until nothing
  consumes the old one.
- Readers ignore fields they do not know (no `deny_unknown_fields` on payload structs), so a rollback reads
  new events.

## Generic topics

These topics are requests to the generic domains, written through `tokuly_core::outbound`:

| Topic | Written by | Handled by |
|---|---|---|
| `notify.requested` | `outbound::notify` | notify |
| `activity.recorded` | `outbound::activity` | feed |
| `search.changed` | `outbound::index` / `unindex` | search |
| `subject.deleted` | `outbound::subject_deleted` / `subjects_deleted` | engagement |

A domain emits `subject.deleted` in the transaction that deletes a subject for good, whoever deleted it, so
that the generic domains drop what they attached to it:

- **Gone, not hidden.** Content made private, unpublished or put behind a block has its own events
  (`…visibility_changed` with `visible_to`, `…unpublished`), never this one.
- **Not while it answers reports.** Content kept for a while after removal so that the people it reached
  can still report it is announced when that time is over and the row goes. Content that takes no comments
  may be announced at once.
- **Next to the domain's own deletion event**, not instead of it: notify and feed withdraw by
  `notes.note.deleted`, `video.video.deleted` and the like.
- No actor; consumers treat a subject they know nothing about as done.

## Realtime pushes

Hand `core.rt` the domain's own event message (`<Domain>Event`) and nothing else; it wraps it in the
gateway's envelope and the clients unwrap it. Passing anything else does not compile
(`tokuly_proto::RealtimeEvent`).

```rust
let event = ChatEvent { event: Some(typing.into()), ..Default::default() };
core.rt.notify_users(member_ids, &event).await;       // every device of these users
core.rt.notify_topic("live:<id>", &event).await;      // whoever subscribed to the topic
core.rt.to_user(user_id, &event).await?;              // the same, but a failure is yours to handle
```

The `notify_*` methods log a failed publish instead of returning it: a push is an optimization on top of
committed state. A domain's first event message is added in three places that tests keep in step: the list
at `Event` in `realtime.proto`, `backend/crates/proto/src/events.rs` and `packages/realtime/src/events.ts`.

A topic's guard (`core.topic_guards`) runs when someone subscribes. When access may have ended (bans,
removals, leaving, blocks, unfriending), end the subscriptions after the change is committed:
`core.rt.revoke` / `revoke_prefix`, `recheck_topic` for a narrowed audience, `close_topic` for a deleted
room ([`docs/domains/realtime.md`](../../domains/realtime.md#ending-subscriptions)). A streaming RPC that
follows the bus itself reads a frame with `frame.event::<ChatEvent>()`.

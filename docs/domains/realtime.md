# realtime — リアルタイム

Crate `tokuly-realtime`, no tables, API `tokuly.realtime.v1`
(`RealtimeService.GetEndpoints`, the frame protocol over WebTransport and
WebSocket). Depends on `core`; contracts towards the domains are
`tokuly_core::presence` and `tokuly_core::realtime`.

The gateway connects clients to the bus: frames published by the domains go
down, what clients say goes up. It owns no tables and emits no domain events.

## Behaviour

### The envelope

The protocol knows the gateway's own messages (`Welcome`, `Pong`, `Ack`,
`Error`, `PresenceEvent`, `TopicStats`, `Unsubscribed`) and nothing of the
domains. What a domain pushes travels as
`ServerFrame { topic, event: Event { type, payload } }`: `type` is the full
name of the domain's event message (`tokuly.chat.v1.ChatEvent`) and `payload`
that message, encoded.

- A domain publishes with `core.rt.notify_user(user_id, &event)` and its
  siblings ([cross-domain](../develop/backend/cross-domain.md#realtime-pushes))
  and never builds a frame; tests read one back with `frame.event::<ChatEvent>()`.
- `@tokuly/realtime` decodes `Event` by a table from type name to message
  (`packages/realtime/src/events.ts`) and hands listeners
  `frame.body.case === "chat"` with the `ChatEvent` as `value`. A domain's
  schemas load with its first event; the frames behind it wait, in order.
- Clients skip events whose type they do not know, so a server may send a
  new type before every client understands it.
- Upwards, `ClientFrame.location` carries an encoded `tokuly.geo.v1.LocationSample`
  as bytes.

### Frame delivery

- Frames are forwarded verbatim. The gateway only peeks at the event's type and
  first tag: a `GeoEvent` with `location` (a friend's position) is
  *droppable*, sent as a datagram over WebTransport when it fits, the oldest
  queued one discarded when a client reads too slowly. Everything else is
  *reliable*: a client whose backlog exceeds the queue limits is disconnected
  and resynchronizes on reconnect.
- A topic frame may leave some users out (`Realtime::to_topic_except`, at most
  `tokuly_core::realtime::MAX_EXCEPT`): the gateway skips every connection
  signed in as one of them. An anonymous connection is never left out.
- `Welcome` is sent after the user's subscription is in place and after the
  topics named in `Hello` are (refused ones are announced with `Unsubscribed`
  before it): a client that fetches a snapshot after `Welcome` misses no event
  of the user or of those topics.
- A `Subscribe` sent with an ID is answered once it is in effect: `Ack` (a
  snapshot fetched after it misses no event of its topics), or `Error` when it
  was refused as a whole (`TOPIC_FORBIDDEN`; `TOPIC_CHECK_FAILED` /
  `BUS_UNAVAILABLE` when it could not be decided now). In `@tokuly/realtime`
  `subscribe(topic).ready` settles with it and `onSubscribed` runs each time
  the topic is in effect again after a reconnect: that is where a feature reads
  its snapshot.
- Delivery is at most once. Anything that must not be lost has to be fetchable
  from the owning domain. The clients' half is the
  [client contract](#client-contract).

### Topics

`<kind>:<id>[:<id>...]`: lowercase kind, segments of letters, digits, `-`, `_`,
at most 128 bytes. Kinds are public unless the owning domain registers a
`tokuly_core::realtime::TopicGuard` with
`core.topic_guards.register(kind, guard)` when it is constructed, so it is in
place in every process, the gateway's included. The gateway asks
`core.topic_guards.may_subscribe(subscriber, topic)` when a connection
subscribes (in `Subscribe` and for topics named in `Hello`; `None` is
anonymous), again when a domain revokes, and periodically while the
subscription lasts. On `Subscribe`, `Ok(false)` is answered with
`TOPIC_FORBIDDEN` and an error with `TOPIC_CHECK_FAILED`; nothing of that
request is subscribed. In `Hello` a refused topic does not refuse the Hello:
the connection gets `Unsubscribed { topic, reason: TOPIC_FORBIDDEN }` for that
one, before or after `Welcome`.

### Ending subscriptions

When access ends after someone subscribed, the owning domain tells the gateways
once its change is committed (`tokuly_core::realtime`):

| Call | Effect on every gateway |
|---|---|
| `rt.revoke(user, topic)` | each connection of the user that follows the topic asks the guard again and drops it if refused |
| `rt.revoke_prefix(user, prefix)` | the same for every topic equal to the prefix or below it (`party:<id>` covers `party:<id>:<key>`; `live` covers every `live:` topic; whole segments only) |
| `rt.recheck_topic(topic)` | every subscriber, anonymous included, is asked again, within a re-check budget so a big audience is gone through over seconds. Call it only when an audience narrows |
| `rt.close_topic(topic)` | every subscriber is dropped without asking (the room was deleted, the stream is over) |

A dropped subscription is announced with
`ServerFrame { topic, unsubscribed: Unsubscribed { topic, reason } }`, reason
`TOPIC_FORBIDDEN` (the guard refused) or `TOPIC_CLOSED`. Nothing more of the
topic reaches the connection; clients do not subscribe again by themselves.

- **The guard decides.** A revocation is "ask again", so a domain calls it on
  any change that *might* end access, and twice is the same as once. A guard
  that fails on the re-check keeps the subscription and is asked again later:
  an outage is not a revocation.
- **No race with subscribing.** A revocation that arrives while a `Subscribe`
  is being checked is applied to the subscription that check made.
- **Safety net.** Revocations are best-effort like every push, so each
  connection also re-checks every subscription older than a re-check interval,
  a few at once, and the whole gateway at most a fixed number per second; beyond
  that the cycle stretches rather than the database load growing.

### Errors and limits

`Error.code` / `Error.message` sent to clients:

| Code | Message | Fatal |
|---|---|---|
| `unauthenticated` | `TOKEN_INVALID`, `SESSION_REVOKED` | yes: sign in again |
| `unauthenticated` | `TOKEN_EXPIRED` | on `Hello` yes; pushed (`reply_to` 0) no, then yes after the grace period: refresh the token and send `Hello` again |
| `unauthenticated` | `SIGN_IN_REQUIRED` | no |
| `permission_denied` | `USER_MISMATCH` | yes |
| `permission_denied` | `TOPIC_FORBIDDEN` | no |
| `failed_precondition` | `HELLO_REQUIRED` (only `Hello` and `Ping` before `Welcome`) | no |
| `failed_precondition` | `HELLO_TIMEOUT`, `IDLE_TIMEOUT` | yes |
| `invalid_argument` | `FRAME_INVALID`, `TOPIC_INVALID`, `LOCATION_INVALID`, `CONVERSATION_ID_INVALID`, `DATAGRAM_NOT_ALLOWED` | no |
| `invalid_argument` | `FRAME_TOO_LARGE`, `BINARY_FRAMES_ONLY` | yes |
| `resource_exhausted` | `TOO_MANY_TOPICS`, `RATE_LIMITED` | no |
| `unavailable` | `BUS_UNAVAILABLE` | on `Hello` yes, on `Subscribe` no: retry with backoff |
| `unavailable` | `TOPIC_CHECK_FAILED` | no: retry |
| `unavailable` | `SHUTTING_DOWN` | yes: reconnect, another instance takes over |

Frames sent with `id = 0` get no `Ack` or `Error`. Close codes: 4000 closed,
4001 shutting down, 4002 after a fatal `Error`, 4003 idle, 4004 slow consumer.

A connection can be refused before any frame: `403` for an `Origin` not
allowed, `404` for the wrong path, `503` (WebSocket) or `429` (WebTransport)
when the gateway is full, and `429` when the client address is at its
connection limit. Clients back off and retry; a per-address refusal usually
means connections are being leaked.

## Client contract

What a screen shows is a read over HTTP plus the pushes since. A read that
*starts* after `Welcome` (the user's stream) or after `onSubscribed` (a topic)
misses nothing, frames on a connection arrive in order, and delivery is at most
once ([frame delivery](#frame-delivery)). The clients' half:

1. **Read again on every `Welcome`, the first one too, and on every
   `onSubscribed`.** A read already in flight then does not count: it is
   replaced, not joined. TanStack Query joins a fetch in flight when the query
   has no data yet, so `invalidateQueries` alone keeps a first load that
   started before the subscription. `reread` replaces it; `rereadOnWelcome`
   calls it on every `Welcome`.
2. **A push never loses to an older read.** A push either only invalidates
   (cancel, read again: `reread`) or goes through the read journal
   (`journal` / `pushTo`): recorded while a read of that query is in flight and
   replayed on its answer. Removals replay too, so a read made before a removal
   cannot bring the thing back. An answer to a mutation that writes the cache,
   and an add that first fetches what it adds, are reads too. Updates must be
   idempotent: add by ID, remove by ID, keep the higher version.
3. **A removed person leaves every feature.** A `friendRemovedUserId` push runs
   the same forgetters as the viewer's own block or unfriend (`seams/forget-user.ts`
   on both platforms, called from the friends feature); no feature listens for
   the push itself. Lists on screen that name them drop them at once. The
   viewer's own block also runs `forget-blocked-user.ts` for what only a block
   hides (community posts, comments, search, likers, people in a room), and so
   does the `blockedUserId` push on the blocker's other tabs and devices;
   `friendRemovedUserId` never does: to the blocked person a block looks like
   an unfriend, and only the blocker hears of a block.
4. **Versions only where order is lost.** Frames on one connection are in
   order, so rules 1 and 2 need nothing from the server. A version is needed
   where frames may be dropped or overtake each other, or one value has several
   writers: the map's `removalSequence` and snapshot tickets (droppable pins),
   wallet `revision`, chat `seq` / `readSeq`, watch-party `sequence`, the emoji
   catalogue's `version`. Where it exists, compare it on pushes and on reads.

The helpers, in `@tokuly/core/query`:

| Helper | For |
|---|---|
| `rereadOnWelcome(queryClient, connection, keys)` | rule 1 on every `Welcome`; register it before `client.start()` |
| `reread(queryClient, keys)` | rule 1 once (an `onSubscribed`): cancel what is in flight, read again |
| `forgetQueries(queryClient, keys)` | rule 3: drop what is off screen, `reread` the rest (an area's forgetter) |
| `{ ...options, persister: journal }` | rule 2, the read side of a query, plain or infinite; pass `signal` to the request |
| `pushTo(queryClient, key, update)` | every push, removals included; `update` may return `null` (gone) |
| `pushToAll(queryClient, prefix, update)` | the same for one list held under several keys |
| `pushAfter(queryClient, key, read)` | a read that is not the query's own and writes it: `read` returns the change |
| `pushAnswer(queryClient, keys, request, change)` | the same for one answer that changes several queries |
| `withoutUser`, `without`, `changePages` | an update that takes someone's rows out of a list, or of every page |

State a feature keeps for a screen lives in the query cache too (the live
overlay, the watch party), so that it can use them.

## For other domains

- Push with `core.rt` (`notify_user`, `notify_users`, `to_topic`,
  `to_topic_except`) and end access with `revoke`, `revoke_prefix`,
  `revoke_users`, `recheck_topic`, `close_topic`; see
  [cross-domain](../develop/backend/cross-domain.md#realtime-pushes).
- Register a `TopicGuard` per topic kind when the domain is constructed.
- The gateway does not check that a user belongs to the conversation named in a
  typing or presence signal; the chat domain must.
- Running it: `Gateway::new(core, realtime_config)`; `gateway.register(router)`
  in every API process (`RealtimeService.GetEndpoints`);
  `gateway.run()` in gateway processes only (it binds the WebTransport UDP and
  WebSocket TCP listeners and returns after `core.shutdown`). Several gateway
  processes may run side by side; clients may land on any.

## Events

The gateway emits no domain events. It consumes bus subjects (namespaced by
`TOKULY_NATS_PREFIX`), one subscription per distinct user or topic with a
connection on the gateway, dropped with the last:

- `rt.u.<user>` — an encoded `ServerFrame` for every connection of the user.
- `rt.t.<topic>` — a frame for every connection subscribed to the topic, except
  those signed in as a user the `Tokuly-Except` header names.
- the same subjects with the `Tokuly-Control` header carry a revocation, not a
  frame (see [ending subscriptions](#ending-subscriptions)).

and publishes, for other crates to consume:

- `sys.presence` (`PresenceChange`) — a user's first foreground connection on
  any gateway appears or the last one goes (also when a dead gateway's users
  are reaped); the social domain fans it out to friends.
- `loc.sample.<user>` (JetStream stream `LOCATIONS`, `LocationReport`) — a
  signed-in client sent `ClientFrame.location` that passed the sanity checks;
  geo consumes it.
- `sys.typing` (`TypingSignal`) and `sys.conversation_presence`
  (`ConversationPresenceSignal`) — from `ClientFrame.typing` and
  `conversation_presence`; chat consumes them.
- `rt.t.<topic>` with `ServerFrame { topic_stats }` — the topic's audience
  changed, throttled per topic and gateway.

## Realtime

The gateway's own frames: `Welcome` (carries the ping interval and location
cadence hints), `Pong`, `Ack`, `Error`, `PresenceEvent` to a user's friends
(by social), `TopicStats` (the audience of a topic, counted without the users
the domain marks uncounted, such as a live stream's streamer) and
`Unsubscribed`.

## Settings

`TOKULY_RT_*`: listeners (`TOKULY_RT_WT_LISTEN`, `TOKULY_RT_WS_LISTEN`), TLS
files, the public WebTransport and WebSocket URLs returned by `GetEndpoints`,
allowed origins, connection limits (total and per client address), trusted
proxies, timeouts, frame and queue limits, location rate, presence lease,
topic audience and re-check budgets. Durations take a unit (`500ms`, `25s`,
`2m`). Keys and defaults are in `tokuly.example.toml`.

Deployment:

- **WebTransport** needs the gateway's UDP port reachable directly (it is
  HTTP/3; an HTTP/1–2 reverse proxy cannot forward it). With the default
  self-signed certificate, browsers connect with
  `new WebTransport(url, { serverCertificateHashes: [{ algorithm: "sha-256", value }] })`
  using every hash from `GetEndpoints`, fetched right before connecting and
  again after a failed attempt.
- **WebSocket** goes through the edge proxy: route `/rt/ws` on the public
  origin to the gateway's TCP port, pass the upgrade (`Upgrade`/`Connection`
  headers, HTTP/1.1 to the upstream), keep `Origin` and `Host` intact, set
  `X-Forwarded-For`, disable buffering and use timeouts above the idle timeout.
- **Client addresses** for the per-address limit: WebTransport uses the QUIC
  peer address. WebSocket uses the TCP peer unless it is in
  `TOKULY_RT_TRUSTED_PROXIES`; then `X-Forwarded-For` is read from the right and
  the first address that is not a trusted proxy is the client (entries further
  left are client-supplied and ignored), so the proxy must append or set the
  address it saw. With a CDN in front of the edge proxy, add the CDN's ranges
  or every client behind one node shares a limit. If the WebSocket port is
  reachable without a proxy from a private network, set the variable to empty.

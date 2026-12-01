# live — streaming

Crate `tokuly-live`, migration `0900_live.sql`, API `tokuly.live.v1` (`LiveStreamService`, `LiveChatService`,
`LivePollService`, `LiveGiftService`, `ClipService`, `OverlayService`, `LiveAnalyticsService`; realtime `LiveEvent`).
Depends on `identity`, `social`, `media`, `stamp`, `wallet` and `video`. The media server is MediaMTX
(`infra/mediamtx/mediamtx.yml`, pinned in `compose.yaml`).

Live streams on a channel: ingest, playback with rewind, chat, gifts, polls, raids, clips, overlays and an archive that
becomes a video.

## Behaviour

- Streams: title, description, genre/game, thumbnail, audience (including friends-only), scheduled start with
  reminders, DVR, auto-archive to a video. Ingest over RTMP, SRT or WHIP through MediaMTX with a public path
  `live/<short_id>` and a secret stream key (rotatable); playback over LL-HLS or WebRTC (WHEP). Lifecycle: upcoming →
  on air → ended → archived. Viewer counts (concurrent, peak), likes, per-stream analytics for the streamer.
- Chat: guests read, members post; stamps, pinned message, slow mode, members-only, link policy, banned words,
  timeouts and bans, moderators, deletion, replay synced to archive playback. Polls, a viewer list for the streamer,
  and raids to another stream at the end.
- Clips: short ranges of a live archive or video. Overlay widgets (chat, alerts, goals) for OBS with style presets and
  custom CSS.
- Audiences follow videos' ([video.md](video.md)); CIRCLE is shown to everyone but the owner as FOLLOWERS. A locked
  account's open streams leave "live now", upcoming and search, need a playback token like FRIENDS streams and reach
  only followers and friends; a lock applies at the next read. Who may follow a stream's topic or keep a media session
  is re-checked when a follow ends, a circle loses members or is deleted, a friendship ends, a block is made, the
  audience narrows or the owner locks the account.
- Deleting: a chat message deleted by its author, a moderator or a ban leaves the chat but its row stays, so it can be
  reported. A deleted stream is gone for every RPC at once, with its recording, reminders and thumbnail; the row and
  its chat are kept for a retention period counted from the deletion, still resolving as subjects (interactions off),
  then erased by the sweep. Account erasure erases at once.
- Moderators act on messages and people (delete, pin, time out, ban, banned words, end a poll) but answer to the
  streamer: they cannot delete the streamer's messages (`CANNOT_MODERATE_STREAMER`), cannot change chat-wide settings
  (`NOT_THE_STREAMER`) and cannot restrict the streamer or each other; a restriction is checked under the same lock as
  a message, so a message sent at the moment of a ban does not get through.
- Clips can be cut only from a source that is PUBLIC, NO_FEED or UNLISTED, with its owner not locked
  (`CLIP_SOURCE_NOT_PUBLIC`), because a clip is made to be passed on. The upload is owned by the owner of the channel
  it was cut from and held by `live:clip:<clip_id>`; its ID (`Clip.asset_id`) is given to the clip's creator once it is
  READY, for `CreateShort` (which checks through the clip), and empty for everyone else. A clip the owner cut from
  their own channel is the channel's: `Clip.creator` is empty for everyone else and search leaves the hit's owner out
  (`extra.channel_clip`). A source that becomes restricted hides the clip.
- Overlay widget page `/overlay/<token>` is opened inside the streamer's OBS. Custom CSS may style it but must not make
  the browser fetch anything (`@import`, `url(…)`, `image-set(…)`, `@font-face`, `expression(…)`, backslash escapes,
  `</style` are refused with `OVERLAY_CSS_UNSAFE`). The page must send `Referrer-Policy: no-referrer`: its URL is the
  widget's secret.

### The media server

MediaMTX asks `POST /hooks/live/auth` (`authMethod: http`) before anyone publishes, reads, uses the playback server or
its control API:

| `action` | Allowed when |
|---|---|
| `publish` | the path is a stream that is not over, deleted or suspended, and the credential (`token`, or `password` for SRT) is its stream key |
| `read` | the stream is on air and open to everyone (and its owner not locked); otherwise a valid playback token (`?t=` or bearer) of a viewer who may watch now |
| `playback` | as `read`, with DVR on, and `start` after `started_at` and within the DVR window |
| `api`, `metrics`, `pprof` | user `tokuly` with `TOKULY_MEDIAMTX_API_SECRET` (the worker) |

MediaMTX records everything an encoder sends, including the owner's preview, but rewinding never reaches that: a
`start` before `started_at` is refused, a stream not on air has no DVR, and clips and the archive are cut from
`started_at`.

Who may call the hook: only MediaMTX, proving it with `TOKULY_LIVE_HOOK_SECRET` in the `Authorization` header (Basic
credentials from `authHTTPAddress`, or `Bearer`); `?secret=` is refused so the secret stays out of access logs. A wrong
secret is `403`; a peer that presents wrong secrets repeatedly gets `429` for the rest of the minute. The hook secret and
the control API secret are two different secrets (`LiveConfig::validate` refuses equal ones), so whoever learns the one
MediaMTX holds cannot read or kick paths with it.

What the edge must block: the hook answers on the API listener, and the Caddyfile forwards `/api/*` with the prefix
stripped, so the edge refuses `/api/hooks*` and `/hooks*` for every method (`infra/caddy/Caddyfile` answers `404`;
`tools/ci/smoke.sh` checks it from outside), and the stack never publishes the API listener's port or MediaMTX's
control API. Behind the edge every request shares the edge's address, so the per-address lockout is only the second
line. `tools/init-env.sh` generates both secrets. In development MediaMTX starts on request:
`TOKULY_DEV_MEDIAMTX=1 tools/dev/infra.sh up`, then `eval "$(tools/dev/infra.sh env)"` prints the `TOKULY_LIVE_*`
settings.

Playback tokens: stream keys are stored encrypted and hashed. A playback token opens one stream for a short time and
names the account it was made for; `GetStream` hands it out to whoever may watch a restricted stream (and to the owner
for the preview) and every `ReportWatching` answer carries fresh playback URLs. A token is only needed to open a media
session, so its short life interrupts nobody watching. Clients take new URLs from every `ReportWatching` answer, and call
`GetStream` before reconnecting a restricted stream (the viewer may have lost access).

A token is worth what its viewer may do right now: each time MediaMTX asks, the hook checks the token's viewer against
the stream again (`can_watch`; before air only the owner). A "yes" is cached briefly, per stream and viewer, and dropped
at once on `UpdateStream` visibility changes, `social.friend.removed` and `social.user.blocked`; a "no" is never
cached. Open sessions are cut on the media server: MediaMTX asks the hook once per media session, so the hook remembers
every session it lets in with its viewer, and `Live::enforce_access(&stream, cut_unknown)` kicks the sessions of viewers
who may no longer watch (after a change also sessions it cannot attribute; those reconnect through the hook). Only the
HLS path is proven against the real server (`tests/mediamtx.rs`); WebRTC, RTMP and SRT readers go through the same
code. The DVR has no sessions: every request asks the hook. A token cannot be bound to a device, so a passed-on token
works for someone else for its lifetime and is cut with its viewer.

Lifecycle comes from the control API, not from hooks: the reconciler compares MediaMTX's path list with stream state. A
path that came online marks the encoder connected (and puts an `auto_start` stream on air); a path that went away
starts the reconnect grace of a stream on air; a publisher on a path nobody may publish to is kicked. States are
compared, so a restart of MediaMTX or of the worker loses nothing; when MediaMTX is unreachable for minutes its
encoders are taken for gone.

Viewer count is the largest of: readers of the path, connections subscribed to `live:<id>`, and players reporting with
`ReportWatching`. The streamer counts in none of them. Guests are whatever `client_id` a request names, so only a few
anonymous viewers per address count in one stream's audience, and directories ("live now", by game, by category) rank
by the signed-in viewers among the heartbeats (`ranked_viewer_count`), which costs a real account per viewer to move.

### Gifts and money

`SendGift` writes the gift down first (PENDING, with tier, message and highlight as decided then), has the wallet move
the coins under ledger key `live.gift:<gift id>` (reason `live.gift`), and settles it in one transaction together with
the chat line, the stream's counters, `live.gift.sent` and the notification. A PENDING gift left by an interrupted
request is finished by the sender's next `SendGift` / `ListSentGifts` and by the sweep; one the wallet refuses is
removed.

A gift whose stream was deleted while PENDING is returned: the settling transaction locks the stream and the gift and
decides once, SETTLED or RETURNING; a returning gift is refunded (`live.gift.returned`), the row is removed and the
sender gets `GIFT_RETURNED` (show it as "the stream is gone, your coins are back", not as a failure to retry). Only when
the refund is impossible does the gift stand, as bookkeeping without a chat line.

The transfer hides its recipient (`Wallet::transfer_with_fee_hiding_recipient`): a channel does not tell which account
runs it, so the sender's wallet history and a later refund show the entry with `counterpart_hidden` and no counterpart;
clients label it from `reason` and `memo_json`. The streamer sees the sender. Gifts are for streamers of 18 and over by
their age today (a bot goes by its owner): a younger streamer's stream answers as one with gifts turned off
(`GIFTS_DISABLED`) before anything is written or paid, with nothing that tells the two apart; the owner sees why in
`StreamStudioInfo.gifts_age_restricted`. Only SETTLED gifts count anywhere. Gift messages obey chat rules (banned
words, restrictions, link policy).

### Realtime topics

- `live:<stream id>`: whoever may open the stream (guests for PUBLIC, NO_FEED and UNLISTED streams).
- `overlay:<topic key>`: a widget's topic; the key is derived from the widget's token with a keyed hash and returned by
  `GetOverlay.realtime_topic`, the token itself never appears in a topic name, and clients never build the name from
  the token. After a rotation nothing is published to the old topic; after `overlay_changed { revoked }` it is closed.

A chat line (and a pin) is one publish to `live:<id>` that leaves out the people in a block with its author
(`Realtime::to_topic_except`, capped): the people the author blocked always, the people who blocked the author while the
list fits (past the cap the line is still published, and the web app drops lines and pins of people the viewer blocked).
The streamer's block relations never subscribe: the topic guard refuses them. A line whose list cannot be read is not
pushed live; lists, history and replay filter by the reader's blocks. Whoever loses access after subscribing loses the
subscription too ([`realtime.md#ending-subscriptions`](realtime.md#ending-subscriptions)). Known limits: other events
on the topic (`stream_updated`, `stats`, polls) are not filtered by blocks, and a block made in the milliseconds before
a publication can let that one line through.

### API tokens

Developer-platform tokens carry `live:read` / `live:write` (sensitive), with `social:read`, `wallet:read` and
`wallet:write` for the RPCs that cross into those domains (`ListFriendStreams`, `ListSentGifts`, `ListReceivedGifts`,
`SendGift`); the per-RPC table is `tokuly_core::api_access`. A session is required for `GetIngestInfo`,
`RotateStreamKey`, `StartStream`, `RaidStream` (credentials to broadcast as the channel; speaking to an audience in the
streamer's name, which cannot be taken back), `AddModerator` / `RemoveModerator` (power that outlasts the token) and
the overlay-management RPCs (whose answers contain the widget's secret). Playback tokens never go to an API token:
`GetStream`, `ReportWatching` and owner answers carry `playback` for a token caller only when the stream is on air and
open to everyone.

## For other domains

```rust
// Clips (shorts: "make a short from a clip").
tokuly_live::clips::find(core, &Ref) -> AppResult<Option<ClipRow>>                  // UUID or short ID, any state
tokuly_live::clips::source_of(core, &viewer, &clip) -> AppResult<Option<Source>>    // .watchable: may this viewer see the clip
// A READY clip's `asset_id` is a READY video asset (ASSET_PURPOSE_SHORT) owned by the channel's owner and held by
// `live:clip:<clip_id>`; a domain that reuses it attaches its own holder.

// Streams.
tokuly_live::streams::find(core, &Ref) -> AppResult<Option<StreamRow>>              // deleted streams are not found
tokuly_live::streams::current_of_channel(core, channel_id) -> AppResult<Option<StreamRow>>   // on air (or encoder connected)
tokuly_live::access::can_watch(&viewer, &stream.facts()) -> bool
```

`Live::new(core, identity, cfg, wallet)` runs in every process (it registers the topic guards of `live:` and `overlay:`
the gateway needs); `live.http_routes()` is mounted at `/hooks/live` on the API listener, served with connect info
because the hook counts wrong secrets per peer address; the worker needs `ffmpeg` and `ffprobe`. Deployment (`compose.yaml`,
`infra/mediamtx/mediamtx.yml`, the recordings volume shared with the worker) is in those files.

## Events

Payload structs live in `tokuly_live::events`; written in the transaction of the change.

Emitted:

- `live.stream.started` / `live.stream.ended` (`went_live` false = cancelled before it started) / `live.stream.deleted`
  (always after `ended`) — actor the owner (or nobody).
- `live.stream.visibility_changed` — a stream got another audience, or (once per open stream) its owner locked or
  unlocked their account. Carries `visibility` as now in effect, `visible_to` (who besides the owner may still watch;
  `null` everyone; capped by `tokuly_core::events::MAX_VISIBLE_TO`, a longer list is narrowed to nobody, which
  withdraws too much, never too little) and `changed_at`. Never forward to outside parties.
- `live.stream.archived` — the recording became a video.
- `live.gift.sent` — a gift settled (once per gift). Actor: the sender.
- `live.clip.ready` / `live.clip.deleted`.
- `subject.deleted` — shared event ([`docs/develop/backend/cross-domain.md`](../develop/backend/cross-domain.md)):
  `SUBJECT_TYPE_LIVE_STREAM` when a deleted stream is erased (not at `live.stream.deleted`, since a deleted stream and
  the comments on it stay reportable while kept), `SUBJECT_TYPE_CLIP` with `live.clip.deleted`,
  `SUBJECT_TYPE_LIVE_CHAT_MESSAGE` per line removed (erasing a stream or account announces each line in the erasing
  transaction, in batches).

Consumed by durable consumer `live`; every handler gives the same result when an event arrives twice, late, or after
what it names is gone:

- `live.stream.started` (own) — queues the announcement; `live.stream.ended` (own) — queues the archive when wanted.
- `media.asset.ready` / `.failed` — the clip cut into that asset becomes READY (`live.clip.ready`, search document) or
  FAILED. `media.asset.deleted` — a stream thumbnail is cleared; a clip with that upload is deleted; an archive whose
  upload vanished before its video existed is FAILED.
- `video.channel.subscribed` — counted in `new_subscribers` and announced by alert boxes once per person and stream;
  `video.channel.deleted` — the channel's streams end and are deleted, its clips, overlays, moderators and
  restrictions removed; `video.video.deleted` — clips of the video are deleted; `video.video.published` /
  `.unpublished` / `.visibility_changed` — the search documents of the video's clips are rewritten.
- `admin.content.removed` — `LIVE_STREAM`: ended (no archive) and deleted; `CLIP`: deleted, its upload removed by
  force; `LIVE_CHAT_MESSAGE`: removed from the chat.
- `identity.user.deleted` — their streams are erased, clips they cut or that were cut from their channels deleted, chat
  messages, votes, reminders, moderator seats, restrictions, overlays and banned words removed; gifts stay as
  bookkeeping with the user's ID nulled, unpaid ones are dropped.
- `identity.user.banned` / `.unbanned` — only a signal to look: `live_streams.suspended` follows whether the account is
  banned now. A stream on air ends; streams leave or return to search.
- `social.user.blocked` — moderator appointments and reminders between the two are removed and the blocked person's
  media sessions on the blocker's restricted streams are cut. `social.friend.removed` — each's sessions on the other's
  friends-only streams are cut.
- `social.follow.settings_changed` — re-reads whether the account is locked and copies it onto its streams (search,
  one `live.stream.visibility_changed` per open stream; for a lock, topics re-checked and sessions of viewers who lost
  access cut). `social.follow.removed`, `social.circle.members_changed`, `social.circle.deleted` — the followee's
  restricted streams on air: cached answers dropped, subscriptions re-checked, sessions cut.

## Realtime

`LiveEvent`. On `live:<id>`:

- `stream_updated` — went on air, ended, edited (also to the owner and the channel's widgets; archive finished, owner
  only); `stats` — the viewer count changed, or a like.
- `chat_message`, `chat_message_deleted`, `chat_user_cleared`, `chat_pin_changed`, `chat_settings_changed` — chat and
  its moderation (also to chat boxes); `poll_updated` — opened, votes (throttled), closed.
- `raid` — to the raiding stream's topic, without the people in a block with the target's streamer (they are neither
  told nor moved).

User-scoped or widget topic: `chat_restriction_changed` (the restricted user), `encoder_state` (the owner), `clip_updated`
(the clip's creator: READY or FAILED), and on an `overlay:` topic `alert`, `goal_progress`, `overlay_changed`.

## Notifications

| Kind | Recipient | Channels | Notes |
|---|---|---|---|
| `live.reminder` | people who asked (`SetReminder`) | inbox + push | When the stream goes on air; no actor; collapsed per stream. |
| `live.started` | subscribers; friends of the owner for friends-only streams | per the subscriber's notify level (ALL inbox + push, PERSONALIZED inbox, NONE nothing); friends inbox + push | Same collapse key. Only PUBLIC streams and those shared with an audience, to the people in that audience; not to people who got the reminder. |
| `live.gift` | the streamer | inbox + push | Only while their dashboard is closed; actor the sender; collapsed per stream. |
| `live.moderator` | the appointed user | inbox + push | Once per appointment; collapsed per channel. |

The wallet also sends its own `wallet.received` for the transfer.

Activity entry `live.started`: friends of the owner (the owner alone for close-friends and circle streams) when a PUBLIC
stream or one shared with an audience goes on air.

Search documents: `live` (PUBLIC, upcoming or on air, not suspended, owner not locked) and `clip` (READY and its source
is public).

## Background work

- Job `live.announce` — one batch of reminders, subscribers or friends, then queues the next.
- Job `live.archive` — joins the recording segments from going on air to the end, creates the asset and the video (same
  title, description, tags, audience; `VIDEO_ORIGIN_LIVE_ARCHIVE`), links the stream's clips to it, deletes the
  segments; resumable, FAILED keeps the recording for a retry.
- Job `live.clip` — cuts a clip with ffmpeg and stores it as an asset.
- Reconciler — follows MediaMTX, ends abandoned and over-long streams, samples viewers; one worker at a time (Valkey
  lock).
- Polls (every second) — close polls whose time is up and push held-back vote counts.
- Sweep (every five minutes) — recordings nobody needs, trims the recording of an unarchived stream on air to the DVR
  window, requeues stuck archives, fails stuck clips, erases deleted streams past retention, finishes interrupted gifts.

## Registrations

- Subjects: `SUBJECT_TYPE_LIVE_STREAM` (UUID or short ID; resolves when the viewer may open the stream, and for a deleted
  stream while kept; owner the channel owner; no interactions on deleted or cancelled streams), `SUBJECT_TYPE_CLIP` (the
  viewer may watch the clip's source and the clip is READY; always for its creator and the channel owner),
  `SUBJECT_TYPE_LIVE_CHAT_MESSAGE` (reports only; also removed messages and deleted streams while kept; server notices
  do not resolve).
- Topic guards `live` and `overlay`; exporter `live` (streams without keys, chat, gifts, clips, overlays without tokens,
  banned words, moderator seats, restrictions, reminders, votes).
- Asset holders `live:stream:<id>` (thumbnail) and `live:clip:<id>`; the archive upload (`ASSET_PURPOSE_LIVE_ARCHIVE`,
  owned by the channel's owner) is held by the video it becomes.
- Analytics `live.view`, `live.watch`, `live.chat`, `live.gift` (subject `("live_stream", id)`, owner the channel's
  owner); the streamer's own heartbeats are not tracked.

## Settings

Groups: MediaMTX API and secrets (`TOKULY_MEDIAMTX_API_URL`, `TOKULY_LIVE_HOOK_SECRET`, `TOKULY_MEDIAMTX_API_SECRET`:
both secrets 16+ characters and different, required when the API URL is set; without the URL streams can be managed
but `GetIngestInfo` / `StartStream` answer `MEDIA_SERVER_NOT_CONFIGURED`), public ingest and playback URLs, recordings
directory, reconcile cadence and reconnect grace, stream length, DVR window, recording and deleted-stream retention,
per-channel stream and raid limits, announce batch size, ffmpeg paths. Keys and defaults are in
`tokuly.example.toml`.

# shorts — ショート

Crate `tokuly-shorts`, migration `1000_shorts.sql`, API `tokuly.shorts.v1`
(`ShortService`, `ShortFeedService`, `ShortDiscoveryService`,
`ShortAnalyticsService`; no realtime event). Depends on `identity`, `social`,
`media` and `video`. No ClickHouse table of its own.

Vertical videos on the channels of [video](video.md).

## Behaviour

- A short is created from an upload or from a clip of a live archive, with a
  caption (hashtags and mentions), a cover frame or image, a visibility,
  comments on or off and an optional sound attribution. It is published when
  its upload is processed, or fails with the media error, `SHORT_TOO_LONG` or
  `SHORT_NOT_VERTICAL`.
- Feeds are for-you (ranked), following and friends, cursor-based with
  seen-tracking so items do not repeat, plus "not interested". Likes, saves,
  shares and view/loop/watch-through signals feed ranking, hashtag pages,
  sound pages and the creator's profile grid. Creator analytics exist.
- Shorts take the audiences of videos ([video](video.md#audiences)); `CIRCLE`
  reads as `FOLLOWERS` to everyone but the owner. A short is **listed** when
  it is published, public, not suspended and its owner not locked. Only
  listed shorts are on hashtag and sound pages, remix lists, among for-you
  candidates and in search, and only they count (`use_count`, `remix_count`).
  A lock applies at the next read. The channel of a locked account looks like
  one without shorts to everyone but the owner's followers and friends.
  Mentioned accounts are told only while they are in the short's audience.
- A clip cut from someone else's stream or video is offered as a short source
  only while everyone may watch that source, so a friends-only clip cannot
  leave its audience; the owner of the source channel is not held to that.
- **Deleting.** `DeleteShort` removes the row, counts, search document, saves,
  statistics and the upload (unless something else holds it; clip media is
  never deleted). A short that has been reported, or that notified someone of
  a mention, is *withdrawn* instead (`SHORT_STATUS_WITHDRAWN`): gone for
  everyone including its owner, `shorts.short.deleted` emitted, but row and
  media kept so moderators (never for their own shorts) can still open it and
  the notified accounts can still report it. It is deleted for good a
  retention period after the withdrawal, or at once by a takedown.

### For-you ranking

- **Score** per short is written by a worker from hourly buckets of views,
  loops, likes, comments, shares and saves with a half-life, the average
  watch-through (pulled towards the middle while samples are few) and the
  short's age. A short nobody has seen scores lowest, not zero.
- **Signals count once** per account and short in a period (a view and a watch
  sample per viewer and a few hours; a like, comment, save and share per
  account and week). The owner's own actions never count, and a claimed
  signal is given back if its write fails.
- **Only accounts that have been around carry weight.** Visitors (counted
  per IPv4 address or IPv6 /64) and young accounts add to the shown view count
  and to nothing else: no hourly statistics, watch sample or share count.
- **Candidates** for a viewer: newest public, best scored, newest from
  followed channels, newest from friends' channels (friends-only included) and
  best scored with a hashtag of shorts the viewer liked or saved recently.
  Never their own, "not interested" ones, those of anyone in a block with
  them, suspended authors or seen shorts (unless nothing else is left: then
  items are ranked again and flagged `repeat`).
- **Personal rank** boosts friends' and followed channels and liked hashtags
  and damps channels and hashtags marked "not interested", then spreads so no
  channel appears twice within three places. It is deterministic.
- A ranked batch is stored per viewer; the cursor is its token and an
  offset, so pages do not shift while shorts arrive. Served shorts are left
  out of the next batch. Visitors share one batch without the personal
  factors. Lists ordered by a moving value (hashtag top, channel grid) page on
  a short-lived snapshot of the order.
- Trending hashtags are the summed `trending` of their public shorts, those
  carried by at least two channels.

## For other domains

```rust
tokuly_shorts::shorts::find(core, &Ref) -> AppResult<Option<ShortRow>>      // UUID or short ID, any state
tokuly_shorts::shorts::find_ref(core, "uuid | short id") -> AppResult<Option<ShortRow>>
tokuly_shorts::access::can_watch(&Viewer, &short.facts()) -> bool          // Viewer is tokuly_video::access::Viewer
Shorts::set_clip_directory(Arc<dyn ClipDirectory>)
```

`ClipDirectory::clip_of(user_id, clip_id)` answers with the clip's media when
the caller cut it and it is ready; the server bridges it to the live domain
(`ClipsForShorts` in `crates/server/src/bridges.rs`, using
`tokuly_live::clips::source_of`). Without a directory (tests, tools) "create a
short from a clip" accepts only media the caller owns.

## Events

Payload `tokuly_shorts::events::ShortEvent` (`id`, `short_id`, `channel_id`,
`owner_id`, `visibility`, `first_publication`, `reason`), written in the
transaction of the change.

Emitted:

- `shorts.short.created` — a draft was created.
- `shorts.short.published` — a short went live or first reached an audience;
  `first_publication` is true exactly once per short.
- `shorts.short.visibility_changed` — a published short got another audience,
  or its owner locked or unlocked their account. Same `visibility` and
  `visible_to` rules, bound and warning as in
  [`video.video.visibility_changed`](video.md#events): **never forward to
  outside parties.**
- `shorts.short.deleted` — a short is gone for everyone; `reason` is `owner`,
  `channel_deleted`, `account_deleted`, `moderation` or `asset_deleted`.
  Emitted once, also for a short that is only withdrawn.
- `subject.deleted` — a short's row was deleted. A withdrawn short is
  announced only when the retention purge removes it.

Consumed (durable consumer `shorts`; delivery is at least once and unordered,
so every handler gives the same result for a duplicate, late or reordered
event, or one about a row that is gone):

- `media.asset.ready` / `.failed` — the draft playing the asset is published
  (streams, size, poster copied in) or fails; a short waiting for it as its
  cover frame shows it or falls back to the poster; the owner is notified of
  a failure.
- `media.asset.deleted` — the short playing it is deleted; a cover falls back
  to the poster.
- `identity.user.deleted` — the user's shorts, saves, copied likes and
  follows, "not interested" marks, seen list and mentions of them go.
- `identity.user.banned` / `.unbanned` — reads the ban state (the event is
  only a hint) and suspends or restores the account's shorts in counts and
  search.
- `social.user.blocked` — the two lose each other's shorts from their saved
  and liked lists; reads hide them at once without the event.
- `social.follow.settings_changed` — re-reads whether the account is locked
  and applies it short by short: the copy, `listed`, counts, hashtag pages,
  search, and one `visibility_changed` per published open short.
- `admin.content.removed` — `SUBJECT_TYPE_SHORT`: deleted for good, withdrawn
  or not; its own upload is deleted whatever holds it.
- `video.channel.deleted` — the channel's shorts are deleted.
- `video.channel.subscribed` / `.unsubscribed` — sets the follow copy to what
  `channels::is_subscribed` says now; a subscription soon after watching one of
  the channel's shorts credits that short.
- `engagement.reaction.changed` — keeps likes (the latest change by event
  time wins); a new like counts towards ranking once per account and week.
- `engagement.comment.published` — counts towards ranking once per commenter
  and week, never the owner.
- `engagement.report.created` — marks the short reported: the owner can no
  longer delete it out of moderators' reach.
- `search.reindex.requested` — kind `short` or `hashtag` queues `shorts.reindex`.
- `shorts.short.published` (own) — with `first_publication` queues
  `shorts.announce`.

## Notifications

None has an actor (the channel speaks; a channel does not reveal its account).
Title is the channel name.

| Kind | Recipient | Channel |
|---|---|---|
| `shorts.published` | subscribers | level all: inbox + push; personalized: inbox, push if they liked or saved a short of the channel recently; none: nothing |
| `shorts.mention` | mentioned accounts | once per account and short, when it can first open it; never across a block |
| `shorts.processing_failed` | owner | `data.error` is the media reason, `SHORT_TOO_LONG` or `SHORT_NOT_VERTICAL` |
| `shorts.milestone` | owner | at 1 000, 10 000 and 100 000 views |

- `shorts.published` goes to the subscribers inside the short's audience,
  once each (progress is stored), and at most a few shorts per channel and day.

Activity: `short.published`, audience friends of the owner (the owner alone
for close-friends and circle shorts), once per short when first published and
public or shared with an audience.

Search: `short` (listed shorts only) and `hashtag` (while a public short
carries it; rewritten by the ranking worker when its count moved).

## Background work

- `shorts.announce` — subscriber notifications in batches.
- `shorts.cover` — cuts a cover frame with ffmpeg from the original.
- `shorts.reindex` — republishes search documents.
- Flush — moves buffered playback counters to the short and its hourly
  statistics; fires view milestones.
- Ranking — scores shorts, trending hashtags and hashtag search documents;
  catches up missed processing results; hourly prunes old marks and
  taken-back likes and purges withdrawn shorts.

## Registrations

- Subject `SUBJECT_TYPE_SHORT` (UUID or short ID), resolved when the viewer may
  watch the short. `interactions_enabled` = comments on and published:
  engagement has one switch, so a short with comments off takes no new likes
  either. Like and comment counts follow `counter_changed`; engagement's
  bookmark and share counters are ignored (saves and shares are this
  domain's).
- Media holder `shorts:short:<id>`: the video, an image cover and a frame
  cover (a thumbnail asset this domain cuts and creates through
  `tokuly_media::create_asset_from_file`).
- Analytics events (subject `("short", id)`, owner = channel owner):
  `short.watch`, `short.view`, `short.like`, `short.comment`, `short.save`,
  `short.share`, `short.follow`, `short.not_interested` (not shown to
  creators). Creator analytics cut days in the owner's time zone; watch
  behaviour is reported only as sums over one short and one finished day with
  enough distinct accounts, so two reports never differ by one person's
  viewing, and no live figures of this kind exist.
- Exporter `shorts`: own shorts (withdrawn included), saved and liked shorts
  the user may still open, "not interested" marks, followed channels.
- Counts (`use_count`, `short_count`, `remix_count`) are adjusted per viewer for
  blocks, so a number matches the list behind it.

## Settings

`TOKULY_SHORTS_*`: duration and aspect limits, view thresholds, ranking
cadence and half-life, feed batch size, announcement caps, retention of
withdrawn shorts, the account age from which activity counts and the ffmpeg
path. Defaults are in `tokuly.example.toml`; limits on captions, hashtags and
mentions are in `tokuly_shorts::validate`, rate limits in the handlers.

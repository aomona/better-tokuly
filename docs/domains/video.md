# video — 動画

Crate `tokuly-video`, migration `0800_video.sql`, API `tokuly.video.v1`
(`ChannelService`, `VideoService`, `PlaybackService`, `PlaylistService`,
`VideoFeedService`, `WatchPartyService`, `StudioAnalyticsService`, realtime
`VideoEvent`). Depends on `identity`, `social` and `media`.

YouTube-like long-form video. Its channels and visibility rules are the base
that `live` and `shorts` build on.

## Behaviour

- An account owns several channels (a limit in settings). A channel never
  reveals which account owns it: show `ChannelSummary`, not the owner.
  `ChannelSummary.verified` is the channel's own badge or the owning account's.
- A video is created from an uploaded asset and published at once, on a
  schedule or when processing ends. Its status (`DRAFT`, `SCHEDULED`,
  `PUBLISHED`) is separate from the processing state of its upload
  (`PROCESSING`, `READY`, `FAILED`); a deleted upload deletes the video.
- Views count after a minimum watch time and are de-duplicated per viewer
  over a period; the channel owner's own sessions are not tracked. Resume
  position and `?t=` deep links come from the same playback session.
- Subtitles are WebVTT or SRT per language with a default track. The upload
  is only a way to deliver the file: the track is stored as its own object and
  the upload deleted.
- Playlists are public, unlisted or private. Watch later, liked videos and
  watch history are built-in lists; history can be paused and cleared.
- Watch parties: host-controlled synchronized playback with party chat, a
  seat limit and guests by link. A party ends when its video's audience
  narrows, when the host is gone, or after its lifetime.
- Creator analytics describe an audience only above a minimum number of
  distinct viewers, so reports cannot be compared to expose one person.
- Locked accounts and audiences follow [Audiences](#audiences) below.

### Audiences

Who may watch is decided by `tokuly_video::access`, shared with `shorts` and
`live`, on top of the audiences of `social`
([`docs/domains/social.md`](social.md#for-other-domains)). Never across a
block and never content of a suspended account.

| Visibility | Who besides the owner may watch |
|---|---|
| `PUBLIC`, `NO_FEED`, `UNLISTED` | everyone with the link; for a **locked** owner only followers and friends |
| `FOLLOWERS` | followers and friends |
| `FRIENDS` | friends; with `allow_link` anyone with the link (a locked owner's: followers and friends) |
| `CLOSE_FRIENDS` | the owner's close friends who still are a friend or follower |
| `CIRCLE` (`circle_id`) | members of that circle; to everyone but the owner it reads as `FOLLOWERS`, so members never learn about the circle |
| `PRIVATE` | nobody |

- A circle must be one of the owner's when the content is saved
  (`CIRCLE_NOT_FOUND`, `CIRCLE_REQUIRED`); a deleted circle reaches nobody.
- Only content of unlocked owners is in search, trending, recommendations
  and other lists for everyone. A lock applies at the next read; an unlock
  when `social.follow.settings_changed` is handled.
- The channel of a locked account stays visible but looks empty to anyone
  who is neither owner, follower nor friend: no videos, shorts, streams,
  trailer, playlists or video count, and it is not recommended. View and
  subscriber counts stay real (a fixed 0 would mark it). A stranger who
  subscribed keeps the subscription and hears of nothing until the unlock.
- Public and unlisted playlists of a locked owner reach only followers and
  friends and leave search.

## For other domains

```rust
tokuly_video::channels::summaries(core, &ids) -> AppResult<HashMap<Uuid, ChannelSummary>>      // unknown IDs are absent
tokuly_video::channels::require_owned(core, user_id, channel_id) -> AppResult<ChannelRow>      // CHANNEL_NOT_FOUND unless it is theirs
tokuly_video::channels::default_for(core, user_id) -> AppResult<Option<ChannelRow>>            // the posting identity
tokuly_video::channels::owned_by(core, user_id) -> AppResult<Vec<ChannelRow>>                  // default first
tokuly_video::channels::find(core, "uuid | handle | @handle") -> AppResult<Option<ChannelRow>>
tokuly_video::channels::subscriber_ids(core, channel_id, NotifyLevel::All) -> AppResult<Vec<Uuid>>   // level >= the given one
tokuly_video::channels::is_subscribed(core, user_id, channel_id) -> AppResult<bool>
tokuly_video::channels::set_verified(core, channel_id, bool) -> AppResult<()>                  // staff tooling
tokuly_video::videos::find(core, &Ref) -> AppResult<Option<VideoRow>>                          // UUID or short ID, any state
tokuly_video::videos::create_from_asset(core, NewVideo { .. }) -> AppResult<Uuid>              // e.g. a live archive
tokuly_video::access::Viewer::load(core, Option<user_id>) -> AppResult<Viewer>                 // then viewer.can_watch(&video.facts())
tokuly_video::games::record_use(core, title) -> AppResult<()>                                  // game title suggestions
```

- `NewVideo::new(channel_id, asset_id, title)` is a private draft. Set
  `visibility`, `origin` (`VIDEO_ORIGIN_LIVE_ARCHIVE`), `origin_id` and
  `publish: true` to publish as soon as the asset is `READY`. The asset must
  be a video owned by the channel's owner, processing or ready, and unused by
  another video (`ASSET_ALREADY_USED`).
- Party chat accepts stamps only after the server calls
  `Video::set_party_stamps` with a `PartyStamps` adapter (video may not depend
  on `stamp`); until then stamps are refused with `STAMP_NOT_USABLE`. The
  wiring is in `crates/server/src/bridges.rs`.

## Events

Payload structs live in `tokuly_video::events`; all are written in the
transaction of the change they describe.

Emitted:

- `video.channel.created` / `.updated` / `.deleted` — a channel was created,
  edited or deleted with its content; actor is the owner, none for takedowns
  and account deletion.
- `video.channel.subscribed` / `.unsubscribed` — a subscription began or ended
  (also when a block ends it); not for a level change nor for subscriptions
  that vanish with a deleted channel or account.
- `video.video.created` — a draft was created.
- `video.video.published` — a video went live or became visible to an
  audience for the first time. `first_publication` is true exactly once per
  video: when it is first both published and public or friends.
- `video.video.unpublished` — a published video went back to draft.
- `video.video.visibility_changed` — a published video got another audience,
  or its owner locked or unlocked their account. Carries `visibility` (the
  audience now in effect), `visible_to` and `changed_at` (orders two changes).
  `visible_to` is `null` for everyone, otherwise the people besides the owner
  who may still watch, blocks left out. More than
  `tokuly_core::events::MAX_VISIBLE_TO` people are narrowed to those this
  domain may have told, or to nobody: too much is withdrawn, never too little.
  **Never forward to outside parties: `visible_to` is the owner's follower
  list.**
- `video.video.deleted` — a video is gone (owner, channel or account,
  takedown, or its upload was deleted); consumers drop what they keep.
- `video.playlist.deleted` — a custom playlist is gone.
- `subject.deleted` — for a channel, video or playlist
  ([`subject.deleted`](../develop/backend/cross-domain.md)); not for
  unpublishing or an audience change.

Consumed (durable consumer `video`, every handler idempotent):

- `media.asset.ready` — the video playing the asset becomes ready (streams,
  duration, poster copied in, chapters past the end dropped, a pending
  publication goes live); the owner is notified and pushed `video_updated`.
- `media.asset.failed` — the video's processing fails, a pending publication is
  cancelled, the owner is notified.
- `media.asset.deleted` — the video playing it is deleted; a custom thumbnail
  falls back to the poster; channel art is cleared (forced deletions only,
  holds prevent the rest).
- `identity.user.deleted` — channels with all content, playlists,
  subscriptions, ratings, history, settings, "not interested" marks and party
  seats go; hosting is handed over or the party ends.
- `identity.user.banned` / `.unbanned` — the account's channels, videos and
  playlists read as not found for everyone else and leave search.
- `social.user.blocked` — subscriptions between the two end in both
  directions (lists and lookups hide the other's content without the event).
- `social.follow.settings_changed` — re-reads whether the account is locked
  and applies it: search documents follow, one `visibility_changed` per
  published open video, and the watch parties of those videos end.
- `admin.content.removed` — `SUBJECT_TYPE_VIDEO`, `_CHANNEL` and `_PLAYLIST`
  are deleted (an upload by force); other types are ignored.
- `video.video.published` (own) — with `first_publication` queues the first
  `video.announce` job.
- `video.playlists.stale` (own) — queues a `video.playlists.search` job.

## Realtime

`VideoEvent`:

| Event | Sent to |
|---|---|
| `video_updated` | the owner: processing finished or failed, a scheduled video went live |
| `party_playback`, `party_member_joined`, `party_member_left`, `party_member_updated`, `party_message`, `party_updated`, `party_ended` | the party's topics |

- Party topics are `party:<party_id>` for signed-in members and
  `party:<party_id>:<key>` per guest; `JoinParty` returns the guest topic as
  `realtime_topic`. The `party` topic guard admits signed-in subscribers with
  a seat and anyone presenting the key of a seat of an open party. Every event
  goes to the member topic and to each guest topic.
- `party_updated` carries the video card only when anyone with the link may
  watch the video; members of a friends-only party get it from `GetParty`.
- Subscriptions end with the seat (`ServerFrame.unsubscribed`): a member who
  left loses the member topic, a guest their own, and `party_ended` closes
  every topic. The gateway checks a subscription once, so a removed
  signed-in member keeps an open subscription until they resubscribe.

## Notifications

| Kind | Recipient | Channel |
|---|---|---|
| `video.published` | subscribers | level all: inbox + push; personalized: inbox, push if they watched the channel in the last 30 days; none: nothing |
| `video.processing_done`, `video.processing_failed` | owner | inbox + push |
| `video.subscribed` | channel owner | inbox + push |
| `video.party_invite` | invited friend | inbox + push |

- `video.published` has no actor (the channel speaks, not the account), is
  collapsed per video, goes to the subscribers inside the video's audience and
  is skipped when the video has `notify_subscribers` off.

Activity: `video.published` — once per video, when first published and public
or shared with an audience. The audience is friends of the owner (the owner
alone for close-friends and circle videos), also for public videos, since a
channel does not reveal its owner to everyone.

Search: `channel` (owner not suspended), `video` (published, public, owner
neither suspended nor locked), `playlist` (custom, public, owner neither
suspended nor locked).

## Background work

- `video.announce` — one batch of `video.published` notifications per job,
  then queues the next.
- `video.playlists.search` — rewrites the search documents of public
  playlists listing a video, so their picture never shows a video that left
  the public.
- Publishing sweep — publishes due scheduled videos and catches up videos
  whose `media.asset.*` event was missed.
- Trending — recomputes `trending_score` from the last week's views and
  likes with a half-life, and prunes old hourly stats.
- Party sweep — drops members without a heartbeat (hosting is handed over),
  ends parties past their lifetime, deletes ended parties after a day.

## Registrations

- Subjects: `SUBJECT_TYPE_CHANNEL`, `_VIDEO` (comments on and published =
  interactions enabled; `comment_count` is kept here, `like_count` changes are
  ignored since video likes go through `RateVideo`) and `_PLAYLIST` (never for
  built-in lists).
- Media holders: `video:video:<video_id>` (upload and custom thumbnail),
  `video:channel-icon:<channel_id>`, `video:channel-banner:<channel_id>`.
  Deleting a video detaches and deletes its upload unless something else (a
  clip, a short) holds it; takedowns delete regardless.
- Subtitle tracks are served from the media bucket under
  `subtitles/<video_id>/…`, revalidated so a removed track stops at once
  ([media](media.md#caches-and-cdns)).
- Analytics events (owner = the channel's owner, read by
  `StudioAnalyticsService`): `video.play`, `video.watch`, `video.view`,
  `video.like`, `video.dislike`, `channel.subscribe`, `channel.unsubscribe`.
- Topic guard `party`; exporter `video` (channels, videos with subtitles,
  playlists, subscriptions, ratings, history, "not interested" marks).

## Settings

`TOKULY_VIDEO_*`: per-account limits (channels, playlists, playlist items),
view counting, trending, announce batch size, party limits and the analytics
minimum audience. Defaults are in `tokuly.example.toml`; limits on text
lengths and tag counts are in `tokuly_video::validate`, rate limits in the
handlers.

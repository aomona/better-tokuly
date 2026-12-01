# feed — ログ・マップストーリー・ニュース

Crate `tokuly-feed`, migration `1300_feed.sql`, `1301_feed_news_training.sql`,
API `tokuly.feed.v1` (`ActivityService`, `MapStoryService`, `HomeFeedService`,
`NewsService`, `NewsAdminService`, `RecapService`; no realtime event).
Depends on `identity`, `social` and `media` (the image proxy).

The activity log and everything read from it: a person's own log, the
friends' feed, profile activity, map stories, the home feed and recaps; plus
the news reader.

## Behaviour

Domains record what happened with `outbound::activity`
([cross-domain](../develop/backend/cross-domain.md)); the consumer `feed`
stores one row per `activity.recorded`. Nothing is fanned out: every list is a
read that decides **when it is read** what the reader may see.

1. **Audience** of the entry: the owner sees everything; friends see
   `Friends` and `Public`; everyone else, signed in or not, sees `Public`.
2. **Hidden kinds**: a kind (or kind prefix, such as `geo`) the owner hid is
   shown to nobody but the owner.
3. **Blocks**: authors hidden from the reader by a block in either direction
   are left out, and so is any entry that is *about* or *names* such a person
   (`subject` of type user, `with_user_ids`), because its summary carries their
   name.
4. Entries of banned or deleted accounts are not shown to others.

A friendship that ends, a block or a changed preference therefore needs no
clean-up. What the *content* behind an entry became is not known at read time,
so the producing domains' events are followed (see [Events](#events)): entries
about gone content are deleted, entries follow a changed audience or
publication state and an expired story's entry becomes its owner's own
memory. The latest change per subject is remembered for a few days, so an
`activity.recorded` delivered after the change gets the same treatment, and an
older change delivered after a newer one is ignored. The consumer is
idempotent on the event ID, which also keeps an entry its owner deleted from
coming back on a redelivery.

- **Map stories** are recent entries of friends that carry a location,
  grouped per friend into reels with seen state. Viewing one is private:
  `MarkMapStorySeen` emits nothing and tells nobody.
- **Home feed** mixes typed cards of friends' notes, stories, lives, videos
  and more. Entries without a card type appear in logs and the friends' feed
  but not here. Entries of one person and kind close together collapse into
  one card.
- **Recaps** (monthly and yearly) are computed on demand and cached; deleting
  or clearing entries invalidates them at once, names and blocked people are
  resolved on every request.
- **News**: RSS/Atom/JSON feeds fetched on a schedule, tagged, ranked per
  reader from their click history with a share of random picks (flagged
  `random_pick`), click tracking, plus product announcements (the update
  log). Readers may let their clicks train the recommender (off by default,
  adults only); `tokuly news-training-export --out <dir>` writes the consented
  clicks as an IDEA dataset that `tools/news-recommender` reads.

### News

- **Sources** are managed by admins (`NewsAdminService`; removing an article
  is also open to moderators) and seeded from `TOKULY_NEWS_FEEDS` when a
  worker starts; a configured source cannot be deleted, only switched off.
- **Fetching is SSRF-safe**: http/https only, no credentials, default ports
  only, and never a loopback, private, link-local, carrier-NAT, multicast or
  otherwise special address, checked on the URL, on what the host resolves to
  at connect time, on the peer actually connected to and on every redirect.
  `TOKULY_NEWS_ALLOW_LOOPBACK` (refused in production) permits loopback for a
  local feed server. One fetch is bounded in time and size.
- **Articles** are stripped to plain text; the canonical URL (no fragment, no
  tracking parameters) identifies one, so an article carried by two feeds is
  stored once for the source that brought it first. Tags are the source's
  default tags, the feed's categories and keyword matches, normalised.
- **Failures** are recorded on the source and retried with exponential backoff.
  Articles are pruned after a retention period once they left their feed, or
  when their source is off or silent for a week.
- **Personalisation**: a reader's first click on an article raises their
  interest in its tags, "more/less like this" moves it more, interests decay
  by half-life. The recommended order ranks recent articles by freshness and
  interest and fills a configured share of positions with random unopened
  ones. Optionally an ONNX model reranks the top articles from the reader's
  recent clicks when `TOKULY_NEWS_RANKER_MODEL_DIR` holds an artifact from
  `tools/news-recommender` whose `model.onnx` has the pinned
  `TOKULY_NEWS_RANKER_MODEL_SHA256`; anything missing or mismatched keeps the
  plain ranking. Click history never leaves the server.
- **Pictures** (an article's image, a source's icon) are stored as the feed
  gives them and handed out only as URLs of the image proxy of
  [media](media.md): readers' apps never contact the news sites.

## For other domains

Record what happened with `outbound::activity`, in the transaction of the change.

The entry is stored as given, after sanitising: the kind must be dotted
lowercase or the entry is dropped; summaries become single lines; `path` must
be an in-app path; `image_url` http(s) or root-relative; impossible
coordinates and oversized `data` are discarded. `occurred_at` is the event's
time.

| Field | Used for |
|---|---|
| `kind` | filters, labels, burst collapsing, card type |
| `subject` | card type and link target; duplicate detection in the home feed; `admin.content.removed` |
| `with_user_ids` | "with" avatars; block filtering; bump and new-friend statistics in recaps |
| `location` | makes the entry a **map story** for its window; "areas" in recaps |
| `data.place_name` (or `data.name` on a place subject), `data.region_code`, `data.region_name` | place and region names in recaps |

The card type (`ActivityCardType`) comes from the kind (`account.joined`,
`social.bumped`, `social.friend_added`, `geo.new_region`/`geo.region`,
`geo.new_place`/`geo.place`), else from the subject type, else from the kind
family; see `tokuly_feed::kinds::card_type`. Add display labels in
`crates/feed/src/kinds.rs`. Record a pairwise event (a bump, a new friendship)
once per person with the other as user subject, as `social` does: the home
feed then shows one card when both are the reader's friends.

## Events

The feed domain has no events of its own; it uses the outbound requests of
`tokuly_core::outbound`.

Emitted:

- `notify.requested` — the monthly recap notice.
- `search.changed` — a news article was stored, changed, hidden (source off),
  taken down or pruned: documents of kind `news` (path `/news/articles/<id>`,
  no owner).
- `subject.deleted` — a news article was deleted (`SUBJECT_TYPE_NEWS_ARTICLE`):
  pruned, or with its source. A takedown keeps the row as a tombstone and is
  announced by `admin.content.removed`.

Consumed (durable consumer `feed`):

- `activity.recorded` — stores the entry.
- `identity.user.created` — records `account.joined` (public, path
  `/u/<handle>`).
- `identity.user.deleted` — deletes the user's entries, every entry naming or
  about them, hidden kinds, map-story seen marks, news clicks, feedback and
  interests, recap notices.
- `social.friend.removed`, `social.user.blocked` — forget what the two watched
  of each other's map stories (everything else is filtered at read time).
- `admin.content.removed` — deletes every entry pointing at the subject; a
  `SUBJECT_TYPE_NEWS_ARTICLE` is taken down instead; a user subject is ignored
  (a profile takedown does not erase bumps and friendships).
- Content that went away, deleting the entries about it:
  `notes.note.deleted`, `notes.story.deleted`, `video.video.deleted`,
  `shorts.short.deleted`, `live.stream.deleted`, `stamp.pack.deleted`;
  `ask.answer.deleted` for `ask.answered` entries (not remembered: the question
  can be answered again).
- Content whose audience or state changed, adjusting the owner's entries:
  `notes.note.visibility_changed`, `video.video.published`,
  `video.video.visibility_changed`, `shorts.short.visibility_changed`,
  `live.stream.visibility_changed` map the audience to public, friends or
  private (anything the feed cannot tell the members of, such as close
  friends or a circle, is private; the owning domain announces it to friends
  only). `video.video.unpublished` and `notes.story.expired` make the entries
  private. Ordered by `changed_at`, not by delivery.
- `notes.note.edited` — entries about the note get the new excerpt; an entry
  keeps the newest `version` it was given.

## Notifications

`feed.recap_ready` — inbox only, no actor, once per user and month: in the
first days after a month ended in the user's time zone, to users with enough
entries in it. December's notice announces the year. Collapsed per period,
path `/recap/<YYYY-MM>` (or `/recap/<YYYY>`).

Search: documents of kind `news`.

## Background work

- `feed.news.fetch` — fetches one source; a per-source lock prevents
  concurrent fetches; failures are recorded, not retried by the queue.
- News scheduler — claims due sources and queues their jobs; creates the
  sources of `TOKULY_NEWS_FEEDS` at start.
- Retention sweep (hourly) — old activities, map-story seen marks, handled-event
  markers, news articles, faded interests, old recap markers.
- Recap notices (hourly).

## Registrations

- Subject `SUBJECT_TYPE_NEWS_ARTICLE` for comments, likes and reports
  (official content: no owner, nobody is notified).
- Analytics event `news.click`.
- Exporter `feed`: activities, hidden kinds, map-story views, news clicks,
  feedback and interests, recap notices.

## Settings

`TOKULY_FEED_*` (retention, map-story window, burst window, recap cache and
minimum) and `TOKULY_NEWS_*` (feeds, fetch interval/timeout/size, retention,
random share, affinity half-life, tag keywords, ranker model). Defaults are
in `tokuly.example.toml`. ONNX Runtime is loaded at run time through
`TOKULY_NEWS_RANKER_ONNXRUNTIME`, the same library as the stamp cut-out
(`TOKULY_STAMP_ONNXRUNTIME`): the GPU when CUDA can run, the CPU otherwise.

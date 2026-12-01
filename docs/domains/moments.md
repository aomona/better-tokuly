# moments — いまの瞬間

Crate `tokuly-moments`, migrations `2500_moments.sql`,
`2501_moments_bands.sql`, `2502_moments_sent_by.sql`, API `tokuly.moments.v1`
(`MomentService`, `MomentReactionService`, `MomentAdminService`, realtime
`MomentsEvent`). Depends on `identity`, `social` and `stamp`. Pictures are
uploads of `ASSET_PURPOSE_MOMENT` (the pair) and `ASSET_PURPOSE_REALMOJI`
(selfie reactions).

BeReal's daily photo, with the map: everyone is told at the same moment,
nobody can prepare, and you see your friends only once you shared yours.

## Behaviour

- Once a day per region, at a time drawn at random inside the daytime window
  the region shares, every account there is told 「いまの瞬間を撮ろう!」; the
  time stays secret until then. A moment is the back and the front camera taken
  at once, an optional one-line caption, the location if the poster keeps it
  on, and how often it was retaken (counted by the app). Posted within a short
  window it is on time, later it shows how late (「3時間遅れ」).
- **Not stories, not POV.** Stories ([notes](notes.md)) are posts at any time
  for 24 hours to whoever the owner picks; a POV request ([chat](chat.md)) is
  one friend asking another in their conversation, with no clock shared by
  anyone. A moment is the same moment for everyone, once a day, and you see
  nothing until you share yours. None of them is posted as another.
- **Reactions**: a RealMoji (a selfie making one of five faces, kept in a
  library; ⚡ for one taken on the spot) or a stamp, one per person. A reaction
  holds the library picture it was made with, so changing the library changes
  nothing already sent.
- Today's friends' moments sit on the map; past days stay in the owner's month
  calendar, nobody else's.

### Days and regions

A region is one of six bands of UTC offsets (`rules::BANDS`); an account is in
the band of its time zone's offset right now (kept up to date by the planner,
daylight saving included). Six, because a prompt must fall inside the local
window of every zone of its band: a band spans at most four hours of offsets,
so each zone keeps at least 9 of the 13 hours, and the world gets six prompts a
day instead of one every few minutes somewhere. The seams lie where few people
live.

A band's days are drawn a day ahead: one per date (the date at the band's
western edge), the prompt time uniform inside the part of the configured local
window that the whole band shares; the first draw of a date stays. The prompt
goes out once, through the job `moments.prompt`:

1. **Announce**, under the day's row lock: the region's current day moves to it
   and `moments.prompt.sent` is emitted in one transaction. A day well past its
   time (workers were down) or overtaken by a later date is skipped and never
   starts.
2. **Tell**, in batches in ID order: each account of the region (not bots)
   whose own day is of an earlier date moves to this day, and those that take
   prompts (not suspended, not too young) get one `moments.prompt`
   notification, committed with the cursor. A job that dies, runs twice or in
   two processes tells nobody twice; the planner queues it again until the
   region is fully told.

An admin may send a band's prompt of today **now** (`MomentAdminService.SendPromptNow`):
step 1 at once with the admin as actor, then the job tells the region. Once per
band and date: refused with `PROMPT_ALREADY_SENT` when the day went out or its
time has come. Tests do not use it (it wakes a real region once a day): they
give their accounts regions of their own.

An account's **day** is its own: the latest prompt that reached it, until the
next one. Its date only moves forward, so a date brings one prompt and one
moment wherever the time zone moves: after a change the account keeps its day
and the new zone counts from the next date's prompt that reaches it. The one
other way into a day is to post while the region's prompt is still on its way:
the post fixes the day, and the fan-out then tells nobody who has it already.
On time is up to the announcement plus the window (and an upload grace);
`late_seconds` counts from the window's end.

### Who sees what

| Viewer | Sees |
|---|---|
| the owner | every own moment, every day, in full, with the location |
| a friend (or close friend, by the moment's audience) | the owner's moment of the owner's day; never across a block, never of a suspended or deleted account; without the region, which says roughly where the owner is |
| … without a live moment of their own day | the same, **locked**: pictures as ThumbHash and colour only, no caption, location or reactions; a deleted own moment locks again, and so does a prompt on its way to the viewer |
| … unlocked | everything; the location only while they see the owner's precise live position (`tokuly_core::geoindex::sees_precisely`, `seen_precisely` for a list: recorded recently as geo counts it and no ghost rule hides it from them), judged now |
| anyone else | nothing (`MOMENT_NOT_FOUND`, as for a moment that does not exist) |

Reactions are listed without people on either side of a block with the viewer
and without suspended or deleted accounts. Unlocked moments shown to someone
other than the owner are recorded for reports. The location starts off for
accounts that began as minors.

## For other domains

None. `Moments::new(core, identity, cfg)`, `register`, `spawn_workers` and the
planner entry points (`plan`, `refresh_regions`, `draw_days`, `due_days`,
`send_prompt`, `handle_event`, `erase_account`, `purge`) are public for the
server and tests.

## Events

Payload structs live in `tokuly_moments::events`; each is written in the
transaction of the change. None carries a picture, caption or location.

Emitted:

- `moments.prompt.sent` — a region's day began; once per region and date;
  actor is the admin who sent it now, otherwise none.
- `moments.moment.posted` — a moment was posted (`late_seconds`, `audience`);
  actor the owner.
- `moments.moment.deleted` — `reason`: `owner`, `moderation` (actor the
  moderator), `media_deleted` or `account_deleted`.
- `subject.deleted` — a moment (`SUBJECT_TYPE_MOMENT`) or reaction
  (`SUBJECT_TYPE_MOMENT_REACTION`) went for good: purged after the evidence
  period, or with an erased account.

Consumed (durable consumer `moments`; every handler gives the same result for
a duplicate; blocks, unfriendings and suspensions need none, since every read
asks the social graph and the account's state):

- `identity.user.created`, `identity.user.birthdate_given` — store the defaults
  of the age group: location on for adults, off for minors (no `minor` reads as
  a minor's); never once the person set it themselves.
- `identity.user.deleted` — its moments with every reaction on them, its
  reactions on others', its RealMoji library, settings and deliveries go at
  once; uploads released.
- `admin.content.removed` — `SUBJECT_TYPE_MOMENT`: deleted (`moderation`),
  kept for reports like an owner's deletion; `SUBJECT_TYPE_MOMENT_REACTION`:
  taken down.
- `media.asset.deleted` — a moment showing the upload is deleted
  (`media_deleted`), a reaction taken down, a library entry removed.

## Realtime

`MomentsEvent`, user-scoped only; nothing to subscribe to.

| Event | To |
|---|---|
| `prompt` (`MomentDay`) | each account told, with its page |
| `friend_posted` (`MomentRef`) | the moment's audience; clients fetch it to see it as they may |
| `deleted` (`MomentRef`) | the audience and the owner |
| `reactions_changed` | the owner (the count the owner sees) |

## Notifications

| Kind | Recipient |
|---|---|
| `moments.prompt` | everyone of the region who takes prompts and has no day of that date; no actor; collapsed |
| `moments.reaction` | the moment's owner; actor the reactor; collapsed per moment and reactor; later ones in an hour arrive silently |

Notify files both under its `moments` category ("いまの瞬間", high delivery
priority: the window is two minutes).

## Background work

`Moments::spawn_workers`:

- Planner (`Moments::plan`) — maps every time zone to its band, draws today and
  tomorrow of each band, queues `moments.prompt` for every due day not fully
  told.
- Job `moments.prompt` (`PromptJob { day_id }`, several attempts; also queued by
  `SendPromptNow`) — `Moments::send_prompt`.
- Purge (`Moments::purge`, hourly) — deletes for good what was kept for reports
  past the evidence period: deleted moments with their reactions, replaced or
  taken-back reactions; uploads released, `subject.deleted` emitted.

## Registrations

- Subjects `SUBJECT_TYPE_MOMENT` and `SUBJECT_TYPE_MOMENT_REACTION` (no comments
  or engagement reactions). For a report a moment resolves also after its
  deletion or its day, for its owner and everyone it was shown to unlocked; a
  reaction also after it was replaced or taken back, for the reactor, the
  moment's owner and everyone the moment was shown to; until the purge.
- Exporter `moments`.
- Stamps sent as reactions are recorded with `SendContext::Comment`.
- Media holders `moments:moment:<id>`, `moments:reaction:<id>` and
  `moments:realmoji:<user>:<emoji>`.
- One moment per person and day (`UNIQUE (user_id, day_id)`; a deleted one keeps
  its row until the purge) and one live reaction per person and moment (a
  partial unique index with a per-pair advisory lock around replacing it).
  `moment_days` and the region's current day change only under the day's row
  lock.

## Settings

`TOKULY_MOMENTS_*`: the on-time window and upload grace, the local hours the
prompt may fall in (a band is more than four hours wide, so the span must be
larger), the planner interval and the evidence period. Defaults are in
`tokuly.example.toml`.

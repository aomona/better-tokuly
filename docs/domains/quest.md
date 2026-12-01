# quest — missions, badges, levels, streaks

Crate `tokuly-quest`, migration `1900_quest.sql`, API `tokuly.quest.v1` (`QuestService`, `MissionService`,
`BadgeService`, `StreakService`, `LeaderboardService`, `QuestAdminService`; realtime `QuestEvent`). Depends on
`identity`, `social` and `wallet`; everything else reaches it as events.

Rewards for using the app with friends: XP and levels, daily and weekly missions, badges, friend streaks,
leaderboards and monthly seasons. Nothing is "done" through its RPCs; they read progress and collect rewards. XP is
never taken away, a day off costs nothing but the streaks that needed it, and the only thing that can be bought is
one streak restore a month.

## Behaviour

How an event becomes a reward: the consumers (domain events and analytics events) look the event up in the rule
table (`tokuly_quest::rules::RULES`, also served to clients by `QuestService.ListEarningRules`; XP, daily caps and
counted metrics live there, not here). A reader in `payloads.rs` says who did it, how much and towards whom. Deeds that
count once are claimed in `quest_once`. A Valkey script applies the deed once per event ID, caps XP per source and
local day and adds counters; a flush delay later, per player, one PostgreSQL transaction writes XP, level, counters,
mission progress and badges. Level-up coins go to the wallet and `QuestEvent` is pushed. Something done towards a
friend also records the doer's part of the streak day with that friend.

- Idempotent: a deed is applied once per event ID; events older than the replay window are not counted at all, so a
  replayed stream cannot pay twice. The streak machine ignores parts it already has, at any age.
- Tolerant: a topic the table does not know and a payload that cannot be read are no-ops (the latter logged). Payload
  structs are the crate's own, with every field optional.
- On the player's calendar: days are local dates in `users.time_zone` taken from the event's `occurred_at`; a late
  event counts for the day it happened. Deleted and banned accounts earn nothing.
- What is hidden earns nothing: XP, counters, badges and streaks are seen by other people, so an event whose producer
  hides who did it, or from whom, is not counted: private notes, close-friends stories, answers only the asker may
  read, comments written as a channel, non-public videos, and activity entries recorded as private (a check-in in
  ghost mode, a new region while footprints are hidden). Study counts only through the activity entry school records
  for players who show it, never through `school.study.session_ended`.
- Asking a question and spending coins earn nothing, on purpose: questions are anonymous, and anything a rule gave the
  asker would be a hint.
- Only XP has a daily cap; counters behind missions and badges have none, so every rule must answer "can one action be
  repeated, undone and redone, or done on one's own content to move a counter?". Where it can, the reader gives the
  deed a key credited once per player (`quest_once`, for good or once per local day where doing it again tomorrow is
  honest); a redelivery of the claiming event passes again, any other event for the key earns nothing. Nothing a
  player does to their own content counts, for either side. Not keyed, because each is a real separate action:
  messages and stamps sent, notes and stories posted, calls of a minute or more, notes replied to; they are bounded by
  the XP cap of their source.
- A rule is live while it fired for anyone within `live_rule_days` (`quest_rule_activity`); missions are drawn only for
  live rules, so a feature nobody uses on a server never shows up there.

Missions: three daily (local midnight) and one weekly (Monday), drawn from `missions/pool.rs`. A mission counts one
metric over its period and is drawn only for a player who can do it (has the friends it takes, has created before for
creator missions, and the metric is fed by a live rule). A day mixes difficulties and never two missions counting the
same thing; draws are a function of player, period and attempt. One reroll per local day. A finished mission stays
claimable for a while after its period. Claiming every daily mission adds a bonus.

Badges (`badges/catalog.rs`): families of bronze/silver/gold lines counted at thresholds, plus single and secret badges;
gold tiers and some single badges unlock a title. Counted badges unlock when the threshold is crossed (and are caught
up when the catalogue is opened, for badges added later). Secret badges are listed without name, description or real
key until earned (asking for the real key of one the caller does not own finds nothing). The showcase and title are
what a player chose to show; the full list with dates is for the player and their friends (`ListUserBadges` gives
anyone else the showcase only). Rarity is the share of active players owning a badge, published only while enough
players are active (below that, a share says who owns a badge, not how rare it is). Staff award and revoke by hand
(`QuestAdminService`), never for themselves (`SELF_AWARD`) and never without a reason (`REASON_REQUIRED`); each call is
recorded in `quest_badge_actions` before the badge moves.

Levels: XP thresholds grow with the level and there is no top level; each level-up grants coins, more every tenth level.

Friend streaks: a streak day is a calendar date. A friend does their part for a date by doing something towards the
other while it is that date on their own clock; the date is complete once both did, and the streak counts consecutive
complete dates.

- A time zone never shortens anybody's day: each has their whole local day, so the two parts of one date may arrive up
  to a day apart. A running streak ends at the earliest local midnight among the friends whose part of the open date
  is missing (`Streak.expires_at`); within four hours of it the streak shows the hourglass (`STREAK_STATE_EXPIRING`).
- A running streak is declared lost only a grace period after that midnight (events arrive a moment after they
  happen); read through the API, a streak past its deadline is already lost.
- A lost streak can be restored for 24 hours by either friend, for coins, once per player and calendar month; it
  forgives every date up to yesterday and gives both until tonight. A restore is an order stored, with the loss it is
  for, before any coins move; then the wallet is charged (idempotent on the order) and the streak restored. An
  interrupted order is finished from wherever it is seen next (`RestoreStreak`, `GetStreak`, `ListStreaks`, the
  `payouts` worker): applied, or, when there is nothing left to restore, refunded and withdrawn, which also gives the
  month's restore back. An order that cannot be paid is withdrawn.
- Milestone days earn a badge for both. Losing a streak sends no notification on purpose: the only thing to do about
  it costs coins. The state machine (`streaks/days.rs`) is pure and tested against the definition.

Leaderboards and seasons: a board ranks the caller and their friends only; players who switched
`show_on_leaderboards` off are left out (they still see their own row). Boards: XP (week, season, all time) and
longest running streak. There is no board for what another domain measures (area explored, study time): who may see
that is the owning domain's setting, so a ranking kept here could go on showing a player who has since hidden it.
A season is a calendar month on each player's own calendar, finalized when it is over in every time zone, with a
snapshot of XP and rank among friends who took part; the top third of each group wins the month's badge, first place
in a group of three or more is a champion, groups of one have no contest.

Coins settle exactly once and are never lost: grants follow the change they reward, which records that they are owed
(`paid_at` on a claimed mission, `bonus_paid_at`, `rewarded_level`); what is still owed is granted from every later
entry point and by the `payouts` worker.

Concurrency: no transaction of this domain asks the pool for a second connection (what it needs from another domain or
the pool is read before it opens; wallet movements happen after it committed). Everything that changes a player's
numbers locks their `quest_profiles` row first; a streak locks its pair's row, then the two profiles (lower user ID
first), then a restore order. Decisions that must hold under concurrency (who claims a mission, uses the day's
reroll, places a month's restore, sends a reminder, settles a season result) are made by the database through a
conditional update or a unique key.

## Events

No domain events of its own; the wallet movements and generic outbound topics below are its only outputs.

Consumed by two durable consumers named `quest`, one per stream (domain events, analytics). Filters matter to
producers:

- `identity.user.created` — the new user (untimed, so no early-bird badge for signing up).
- `wallet.balance.changed` — `reason = "daily_bonus"`, for `user_id`.
- `social.friend.accepted` — both, the first time these two become friends. `social.bump.created` — both, only with
  `friends: true`. `social.intro.created` — the inviter. `notify.requested` with kind `social.map_reaction`,
  `social.buzz` or `social.knock` — the actor, towards the recipient.
- `chat.call.ended` — every participant when 60 s or longer with two or more participants.
- `stamp.pack.installed`; `stamp.pack.published` — the creator, not official packs.
- `notes.note.created` — the author, not a reply, not private. `notes.story.created` — not for close friends only.
  `activity.recorded` kind `note.replied`, not private — towards the author answered.
- `video.video.published` — only public and `first_publication`.
- `engagement.reaction.changed` — a like or emoji where there was none, not on one's own content: the reactor, and the
  subject's owner as the one reacted to. `engagement.comment.published` — not written as a channel, not on one's own
  content. `engagement.share.recorded`.
- `ask.answer.published` — only the first answer and not private. `ask.round.completed` — at least one vote.
- `plans.plan.created` — the host.
- `activity.recorded` kinds `geo.visit` (check-ins, with `data.check_in`, not private), `geo.new_region`, and
  `school.studied` — only entries the producing domain recorded as shared.
- Analytics events: `chat.message.send` (direct conversations also count towards the other member's streak),
  `stamp.send`, `note.like` (not one's own note). No other analytics traffic reaches the consumer.

A unit test (`rules::tests::a_consumed_topic_is_one_its_domain_emits`) reads the producing crates' sources: each domain
event topic must be a `pub const` of the crate it is named after and each analytics name, activity and notification
kind must be written out there, so a renamed event fails the test instead of silently stopping a rule.

Housekeeping topics:

- `identity.user.deleted` — everything about the player goes, including the streaks they had with others.
- `social.friend.removed` (unfriend or block) — the streak of the two is deleted for good and both get
  `STREAK_CHANGE_ENDED`; only a streak that existed when the event occurred, so a redelivery after they made up leaves
  the new streak alone.
- `chat.conversation.created` — for direct conversations, remembers the two members (`quest_direct_chats`), because
  `chat.message.send` names the conversation, not the recipient. `tokuly_chat::direct_members` fills the gap for
  conversations older than this consumer (the server bridges it through `DirectChats`).

## For other domains

```rust
// Give a player a badge of the catalogue. Returns whether they got it now. Notifies and pushes.
// Errors: BADGE_NOT_FOUND, USER_NOT_FOUND.
tokuly_quest::badges::award(core: &Core, user_id: Uuid, badge_key: &str) -> AppResult<bool>

// Bridge the server plugs in: who a direct conversation is between.
trait tokuly_quest::DirectChats { async fn members(&self, conversation_id: Uuid) -> AppResult<Option<(Uuid, Uuid)>>; }
Quest::set_direct_chats(&self, lookup: Arc<dyn DirectChats>)
```

Worker entry points, also what tests drive: `handle_event`, `handle_analytics`, `flush_user`, `flush_due`,
`drain_analytics`, `sweep_streaks`, `finalize_season`, `finalize_due_seasons`, `recompute_rarity`, `pay_stragglers`,
`reward_stragglers`, `prune`.

Wallet reasons (idempotency key in parentheses): `quest.level_up` (`quest.level:<user>:<level>`), `quest.mission`
(`quest.mission:<id>`), `quest.daily_bonus` (`quest.daily_bonus:<user>:<date>`), `quest.streak_restore`
(`quest.streak_restore:<order id>`, refunded with `quest.streak_restore.refund`).

## Realtime

`QuestEvent`, always to the player concerned:

- `xp_gained` — everything since the last push, per source, with the new level standing; at most one per player per
  flush delay.
- `level_up`, `badge_unlocked`, `mission_completed` (the reward waits to be claimed).
- `streak_changed` — to both friends, each with their own view: `EXTENDED`, `MILESTONE`, `EXPIRING` (when a reminder
  went out), `LOST`, `RESTORED`, `ENDED` (the friendship ended).

## Notifications

Through `tokuly_core::outbound::notify`; notify files them under its `quest` category.

| Kind | Recipient | Channels | Notes |
|---|---|---|---|
| `quest.badge` | the player | inbox + push | A badge was earned. Not for badges that come with signing up. |
| `quest.streak_expiring` | a friend whose own part is missing close to their own midnight | inbox + push, not urgent | Once per player and streak day, only for streaks of a minimum length, not when the player switched `streak_reminders` off. Actor: the friend, so a muted friend stays silent. |
| `quest.streak_restored` | the other friend | inbox + push | Actor: who restored. |
| `quest.season` | every participant of a finished season who had rivals | winners inbox + push, others inbox only | Collapsed per month. |

Signing up is quiet: the `welcome` badge (`BadgeDef::quiet`) is stored and pushed to open clients
(`QuestEvent.badge_unlocked`) but sends no `quest.badge`, so a brand-new account's inbox stays empty. A catalogue test
keeps it that way: every badge the sign-up alone earns is quiet, and no other is.

Activity entries (friends; private while the player keeps their progress off their profile): `quest.badge` (a badge
that comes with a title; secret badges never) and `quest.level_up` (every fifth level).

Profile cards through `tokuly_identity::ProfileExtension`: `quest.level` (everyone who may see the profile, unless the
owner switched `show_on_profile` off: level, title, showcase) and `quest.streak` (the friend the streak is with, while
it runs: days, state, next milestone).

## Background work

`Quest::spawn_workers` (worker processes only; every job may run in several processes). No job-queue jobs.

- Event and analytics consumers `quest`.
- Flush (every 500 ms) — days whose delay is over go to PostgreSQL; one process per player at a time.
- Streak sweep (every minute, first after the grace) — ends overdue streaks, sends "expires soon" reminders.
- Payouts (every minute) — coins of mission claims and level-ups a stopped process left ungranted; streak restores it
  left unfinished.
- Seasons (every 10 minutes) — finalizes months that are over everywhere; each participant is settled by whichever
  process gets to them first.
- Badge rarity — recomputed on an interval.
- Pruning (every 6 hours) — missions past their claim window, per-day metric rows, once-a-day keys.

The day hashes in Valkey hold absolute values and PostgreSQL only takes the difference, so losing Valkey loses at most
the seconds not yet written, and writing a day twice changes nothing.

## Registrations

- Profile extension (above); exporter `quest` (profile, XP by day, counters, badges, missions, streaks, restores,
  season results).
- Analytics events `quest.xp`, `quest.level_up`, `quest.badge`, `quest.mission.{complete,claim,daily_bonus,reroll}`,
  `quest.streak.{milestone,restore}`, `quest.season.badge`; none is in the rule table, so the domain never feeds
  itself.

## Settings

Groups: flush delay, level-up and milestone coins, restore price, streak grace and reminder threshold, live-rule
window, rarity interval, and the Valkey keyspace (`TOKULY_QUEST_KEYSPACE`, so deployments sharing a Valkey do not share
a write queue). Keys and defaults are in `tokuly.example.toml`.

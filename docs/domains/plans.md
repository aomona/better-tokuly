# plans — ひま・あそぶ予定・日程調整・記念日

Crate `tokuly-plans`, migration `2000_plans.sql`, API `tokuly.plans.v1` (`FreeService`, `PlanService`, `PollService`,
`AnniversaryService`, `CalendarService`), realtime `PlansEvent`. Depends on `identity` and `social`.

Everything here is among friends; nothing is public and nothing is indexed for search. The "ひま" status (free now,
today, this weekend, with a note, window and audience: friends, best friends or chosen people; friends answer
「あそぼ!」 in one tap; expires by itself), plans (time or "to be decided", place, invitees, RSVP going / maybe / no
with a comment, reminders, a checklist, a cost split 割り勘), date polls (調整さん: candidate slots, ○ △ ×, finalizing
turns the poll into a plan), countdowns and anniversaries ("days since" with milestones for friendships and couples),
and a calendar view of the month.

## Behaviour

- **Blocks are silent and equal to unfriending.** Inside this domain a block does exactly what the end of a
  friendship does, and nothing the blocked person could see: a plan or poll shared by two people in a block keeps
  both, listed in `Plan.participants` like everyone else, with no marker. No notification goes between them (plan
  changes, answers, settlements; a plan's reminders do not reach someone in a block with its host). Nobody is brought
  into a plan whose host they are in a block with (a co-host's invite just reports that friend as not invited).
  Lists of things addressed to one person leave the other out (`ListFreeAnswers`, `FreeStatus.answer_count`,
  counters, birthdays).
- **Suspended and deleted accounts.** A suspended account's status is shown to nobody while the suspension lasts; its
  plans, polls and counters stay, since others share them. A deleted account is removed as described under
  `identity.user.deleted` below.
- **What an answer gives away.** What the caller may not see is reported as not found with the reason of something
  that does not exist: a status whose audience excludes the caller, an unshared countdown, a poll they were not
  invited to, a plan they are not in. A couple invitation whose sender has joined another couple is withdrawn like any
  withdrawn invitation (`ANNIVERSARY_NOT_FOUND`); `ALREADY_IN_COUPLE` only ever speaks about the caller.
- **Best friends** come from `tokuly_social::graph::friend_link` (since when, and whether a friend is one of the
  user's best friends), served from social's cache. The best-friends audience is checked one pair at a time, so such
  a status is pushed only to friends who opted in to alerts (at most the 100 most recent requests are checked), and an
  answer can lag a changed ranking by a few minutes (cached).
- **Birthdays** are identity's (`users.birthdate`, `birthday_visible_to`, `birthday_show_year`), read through
  `tokuly_identity::birthdays::shared_birthdays`. `AnniversaryService.UpdatePlansSettings` (`share_birthday`) is the
  switch on this domain's screen and writes identity's setting (on: friends, or everyone when it already was; off:
  nobody). Only month and day are returned here.
- **Attendance** (`plans.plan.attended`) counts once per plan, only for plans that existed before they started (one
  written down afterwards to split a bill counts nobody), and a plan moved to another day after counting is not counted
  again, so whatever other domains grant for attendance is granted once.
- **The cost split cannot be used against someone.** An expense names only people who are going, as payer and share
  holders (`PAYER_NOT_GOING`, `SHARE_NOT_GOING`); nobody is kept in a plan by a share they did not agree to
  (`HAS_EXPENSES`). A transfer is recorded only by its receiver, only up to what is owed between the two
  (`AMOUNT_EXCEEDS_BALANCE`), so a debtor cannot declare a debt paid. Taking a transfer back keeps the row with who and
  when (`removed_settlements`) and notifies the payer. Money is in the currency's minor unit and currencies never mix.
- **Leaving.** `LeavePlan` is for good: later invitations skip the person without a notification. `LeavePoll` removes
  the caller and their answers; the creator cannot invite them again, but through the link of an open poll they can
  come back; `RemovePollParticipant` takes someone out until they are invited again. A poll takes no answers after its
  deadline whether or not the worker has closed it, and its link can be switched off in any state.
- **Concurrency.** A request holding a transaction uses only that transaction's connection; what has to be asked of
  social or identity is asked before it starts (`tests/concurrency.rs` calls every locking RPC more often at once than
  the pool has connections). Everything that changes a plan runs under its row lock, everything that changes a poll
  under the poll's: two people cannot take the last place, a poll becomes one plan however often it is finalized.
  Per-account unique or limited state (the one free status, alerts, countdown pins, counters, the one couple) uses
  transaction-scoped advisory locks.
- **Rate limits** are per account and refused with `RATE_LIMITED`; changes of a plan's time or place (each notifies
  everyone in it) are limited per plan. Values are in the code (`plans:*` keys).

## For other domains

- `Plans::plans_for_assistant(user_id) -> AppResult<Vec<AssistantPlan>>` — the user's plans that are not over, as
  title, time, place and their own answer only (no other people, descriptions or comments), for their own assistant
  (Tokuly Bot, with their leave). A plan keeps, per field, everyone who ever wrote its title or place, former
  organizers too, so their words leave only with all their consent.
- Attendance is announced by `plans.plan.attended`; consumers grant by it, not by polling plans (see
  [quest](quest.md#events)).

## Events

Payload structs are in `tokuly_plans::events`; all are written in the transaction of the change. None carries
user-written text or a position.

Emitted:

- `plans.free.set` — a user said "ひま" (also when replacing the status).
- `plans.plan.created` — a plan was created by `CreatePlan`, or by finalizing a poll (`poll_id` set). `starts_at` is
  null while the time is to be decided.
- `plans.plan.cancelled` — the host called a plan off.
- `plans.plan.rsvp_changed` — a participant's answer changed, including moving up from the waitlist.
- `plans.plan.attended` — the plan's time has passed and `user_id` was going: one event per person who was going,
  `attendee_ids` lists all.
- `plans.poll.created` — a date poll was started.
- `plans.poll.finalized` — a poll became a plan (`plans.plan.created` follows alongside).
- `plans.anniversary.started` — a "days since" counter came into being: a friendship counter started, or a couple
  invitation accepted.
- `subject.deleted` — a plan was deleted (`SUBJECT_TYPE_PLAN`): its host's account was erased and nobody was left to
  take it over. A cancelled plan stays readable and is not announced.

Consumed (durable consumer `plans`, `Plans::handle_event`; idempotent, and judging by the state found rather than by
arrival order: an event about a restored friendship changes nothing, one about a lifted block counts as the end of the
friendship, one about a missing row is not an error):

- `identity.user.deleted` — deletes the user's status, answers, alerts, countdowns, counters, polls, poll answers and
  settings, and takes them out of others' chosen audiences. Plans they hosted pass to a co-host (else someone going,
  else anyone); a plan with nobody else is deleted. Their participation is deleted, except where they are part of a
  cost split: the row stays as a declined guest without comment so the others' balances add up.
- `social.friend.removed` — the two leave each other's audiences (chosen friends of a status or countdown, free alerts,
  「あそぼ!」 answers); unanswered plan invitations between them are withdrawn; each leaves the other's polls with their
  answers; counters and couple invitations end. Plans they both answered keep both.
- `social.user.blocked` — exactly the same, so nothing tells a blocked person from an unfriended one.
- `admin.content.removed` — `SUBJECT_TYPE_PLAN`: the plan disappears for everyone in it (`PLAN_NOT_FOUND`), its
  reminders are dropped.

## Realtime

`PlansEvent`, always user-scoped; plan and poll events carry IDs and counters, never names or comments, so the same
event is right for every participant.

| Event | Sent to | When |
|---|---|---|
| `free_status_changed` | friends in the status's audience | A status was set or ended early; people who saw the previous status and are not in the new audience get the "ended" form. Not sent when a window runs out. For the best-friends audience only friends who asked to be told. |
| `free_answer` | the status owner | Someone answered 「あそぼ!」. |
| `plan_changed` | participants | `INVITED` to new invitees; `UPDATED`, `CANCELLED`, `PARTICIPANTS` to everyone in the plan; `REMOVED` to someone who left, was removed, lost a pending invitation or whose plan was taken down. |
| `plan_rsvp_changed` | participants | An answer changed (one event per person, also waitlist promotions), with the new counts. |
| `checklist_changed`, `expenses_changed` | participants | A checklist item or an expense changed; a transfer was marked done or taken back. |
| `poll_changed` | participants | Live tallies after every answer; status changes; `details_changed`; `deleted` (also to someone who left or was taken out). |
| `anniversary_changed` | the other person of a counter | Started, invited to, accepted, changed or ended; a declined invitation is not pushed to its sender. |

## Notifications

Inbox + push unless noted. Notifications never go between two people in a block; everything that notifies another
person is limited per sender, invitations also per recipient.

| Kind | Recipient | Notes |
|---|---|---|
| `plans.nudge` | owner of a free status | 「あそぼ!」, once per sender and status |
| `plans.friend_free` | friends who opted in (`SetFreeAlert`) | A friend they asked about set a status they may see; at most once per window and once an hour per friend |
| `plans.invited` | each invitee | actor = whoever invited |
| `plans.updated` | participants who have not declined | only when time or place changed |
| `plans.cancelled` | participants who have not declined | |
| `plans.rsvp` | the host | actor = the participant |
| `plans.promoted` | someone moved up from the waitlist | no actor |
| `plans.reminder` | participants going or maybe | the day before and N minutes before the start, each once per start time (a new start time sends again); actor = the host |
| `plans.settled`, `plans.settlement_removed` | the payer of a transfer | the receiver marked / took back the transfer |
| `plans.poll_invited` | each invitee | |
| `plans.poll_answer` | the creator | each participant's first answer |
| `plans.poll_reminder` | invited people who have not answered | once automatically, and on `RemindPollParticipants` |
| `plans.poll_closed` | the creator | closed at its deadline; no actor |
| `plans.countdown` | the owner | on the morning of the day, in the owner's time zone |
| `plans.counter_started` | the friend | inbox only |
| `plans.couple_invite`, `plans.couple_accepted` | the invited friend / the inviter | |
| `plans.milestone` | both people of a counter | 100/200/300/500 days, every 1000 days, half a year, every anniversary; on the morning of the day in the recipient's own time zone, once per milestone |

Activity entries (`Private`, every person gets one in their own log naming the others, so visible to participants
only): `plans.created` (the host; subject `SUBJECT_TYPE_PLAN`, invitees, the place's location) and `plans.attended`
(everyone who was going, when the plan is over).

## Background work

`Plans::spawn_workers` starts the event consumer and one timer calling `Plans::run_due_work` every
`TOKULY_PLANS_WORKER_INTERVAL_SECONDS`. A pass, in order: delete ended free statuses; day-before reminders (for a plan
on a day without a time, the evening before at `TOKULY_PLANS_DAY_BEFORE_HOUR`); "soon" reminders
(`remind_minutes_before`); attendance (`plans.plan.attended` plus activity, at the end, or 3 hours after a start
without an end); poll deadlines (close, `plans.poll_closed`); poll reminders (24 h before the deadline, or 48 h after
creation without one; once per poll); countdown notices (`TOKULY_PLANS_MORNING_HOUR` on the day; yearly ones are
rescheduled); milestone notices (the earlier of the two people's mornings).

Rows are claimed with `FOR UPDATE SKIP LOCKED` in batches, so several workers can run, and a `*_due_at` column is
cleared or moved in the same transaction that sends. Nothing is sent late: a reminder that would come after the start,
or a "today" notice after the day, is dropped.

## Registrations

- **Subject** `SUBJECT_TYPE_PLAN` (owner = host, path `/plans/<id>`): a plan resolves for its participants;
  interactions are off once it is cancelled; `comment_count` is kept on the plan. It also resolves, with interactions
  off and under the title they last saw, for people who *were* in it (`plan_past_participants`: removed, gone by their
  own choice, or uninvited by a friendship's end or a block), so a plan stays reportable for everyone it was shown to.
  A plan a moderator took down resolves for nobody. Polls and "ひま" notes have no subject type; they are reportable
  only through their author's profile.
- **Profile cards** (shown to the owner and friends only): `plans.free` while the owner has a status and the viewer is
  in its audience; `plans.anniversary` for a couple counter both partners chose to show; `plans.countdown` for up to
  three pinned countdowns, nearest first.
- **Data exporter** `plans`.

## Settings

`TOKULY_PLANS_*`: the participant cap of a plan or poll, how long "free now" lasts, the worker interval and the local
hours of the day-before and morning notices. Keys and defaults are in `tokuly.example.toml`.

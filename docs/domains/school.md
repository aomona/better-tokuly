# school — timetable, study, exams

Crate `tokuly-school`, migrations `2100`–`2102`, API `tokuly.school.v1` (`SchoolService`, `TimetableService`,
`StudyService`, `StudyRoomService`, `ExamService`, `AssignmentService`; realtime `SchoolEvent`). Depends on
`identity` and `social`.

School life: a shared timetable, a study timer with rankings and rooms, exams and assignments.

## Behaviour

- Timetable (時間割): terms, period times, subjects, a weekly grid with A/B weeks and one-off changes, shared with
  chosen friends; a classmate's can be copied as a starting point; "who shares my free period" (空きコマ); the current
  or next class as a status. A grid slot holds one class every week, or one for week A and/or B; writes replace what
  they collide with. A deleted subject leaves the timetables, or is archived when sessions, exams or assignments use
  it. Japanese public holidays are computed; a term may ignore them and a class-day override beats them.
- Study sessions: a stopwatch or pomodoro timer per subject, daily and weekly totals, a goal and streak, a heatmap,
  "勉強中" shown to friends, a weekly ranking among friends.
- Study rooms (もくもく部屋): a shared timer everyone in the room follows, presence, cheers and reactions; public or
  friends-only. A room's members are the active sessions pointing at it, so presence and counted time are one fact.
- Exams and assignments: exam periods with countdowns ("テスト期間" on the profile), assignments with due dates and
  reminders.

Time rules:

- The server keeps the clock. A timer is a position on a timeline of work and break phases; clients only correct for
  their clock offset and never report elapsed time.
- Study time is counted into segments whenever the client is heard from and when a room's timer changes. A session
  the server has to end (silence past the idle limit, a pause past its limit, room closed, member removed) is cut
  back to how far the client was believed: its last sign of life.
- A running pomodoro phase is believed to its planned end, because a locked phone sends no heartbeats; the idle time
  counts from there. The stopwatch is believed only to its last heartbeat.
- Days are the user's: every per-day figure (totals, goal, streak, heatmap, countdowns, today's classes) uses
  `users.time_zone`, and a session across midnight counts towards both days. The weekly ranking uses the viewer's
  week for everyone in it.

Privacy rules:

- Answers about someone else's data never say why: not a friend, blocked, hidden by a setting, suspended and
  nonexistent give the same reason (`TIMETABLE_NOT_SHARED`, `STUDY_NOT_SHARED`, `NOT_STUDYING`, `NOT_FRIENDS`,
  `ROOM_NOT_FOUND`). A suspended or deleted-not-yet-purged account is shown nowhere; the data stays and lifting the
  suspension brings it back.
- A user who hides their studying (`study_visibility` nobody) is absent from friends' lists, their profile card,
  the heatmap and friends' feeds.
- Friendship and blocks are checked at read time (`tokuly_social::graph`); the consumed events only clean up stored
  rows and people already inside rooms. In a room, people in a block with the viewer are neither listed nor counted.
- The weekly ranking counts only time the server timed. Hand-logged sessions appear in the user's own totals and
  heatmap, labelled by their source, never in the ranking; a timed session can be edited shorter, never longer.
- Ranking, cheers and room presence name only people who chose to take part; there are no anonymous aggregates.

## Events

Payload structs live in `tokuly_school::events`; written in the transaction of the change, actor the user (the host
for room events).

Emitted:

- `school.study.session_ended` — a session of at least one minute entered the log: stopped by the user or the
  server, a stay in a room ended, or time logged by hand (`manual`). Carries counted minutes without pauses and
  breaks. Not emitted again when a logged session is edited. Consumers that reward study time cap `manual` time.
- `school.study.goal_reached` — a session took the user's study time for a day from below their daily goal to at or
  above it; at most once per day per user, only for users with a goal.
- `school.room.opened` / `school.room.closed` — a study room was created / closed (`RoomCloseReason`: host closed,
  stood empty, taken down or the host's account is gone).

Consumed by durable consumer `school` (at least once, not always in order; handlers are idempotent and look at the
state as it is now):

- `identity.user.deleted` — their open rooms close, their session ends, and every row about them goes. Other people's
  terms copied from theirs keep their content and lose the reference.
- `identity.user.banned` — rooms they host close and their session ends; nothing is deleted. Ignored when the
  account is not suspended.
- `social.friend.removed` — each leaves the other's timetable audiences, invitations between them are withdrawn,
  neither stays in a non-public room the other hosts. Ignored when they are friends again.
- `social.user.blocked` — everything `social.friend.removed` does, plus neither stays in any room the other hosts.
- `admin.content.removed` — `SUBJECT_TYPE_STUDY_ROOM`: the room closes.

## Realtime

`SchoolEvent`. User-scoped (every device of the user):

- `session` — the user's session changed, also when the server ended it.
- `friend_studying` — to friends of a user who shows their studying: started, paused, resumed, stopped, or switched
  `study_visibility`.
- `cheer` — to the user cheered on.
- `room_invitation` — to each new invitee.
- `room_left` — to a member who is out of a room without having left (idle, removed, room closed), with the ended
  session.

Topic `study:{room_id}` is guarded (`TopicGuard` for the `study` kind): only signed-in people who may enter the room
subscribe, and the subscription ends when that stops being true (`ServerFrame.unsubscribed`,
[`realtime.md#ending-subscriptions`](realtime.md#ending-subscriptions)). Leaving, removal, a ban or a withdrawn
invitation re-checks the person; a block or unfriending re-checks both people; a narrower audience re-checks everyone;
a closed room closes the topic after `room_closed`. Events: `room_timer` (timer started/paused/resumed/skipped/reset,
lengths changed, a phase ended by itself; carries a `TimerSnapshot` with `server_time`), `room_member_joined`,
`room_member_left`, `room_member_updated`, `room_reaction`, `room_updated`, `room_closed`.

## Notifications

Through `tokuly_core::outbound::notify`; the notify domain files them under its `school` category.

| Kind | Recipient | Channels | Notes |
|---|---|---|---|
| `school.class_soon` | the user | inbox + push | Opt-in (minutes before the first class of the day that takes place); once per day. |
| `school.assignment_due` | the user | inbox + push | Opt-out per user and per assignment; one the evening before the due date and one an hour before; reminders already past when the assignment was saved, or long late, are dropped. |
| `school.cheer` | the cheered friend | inbox + push | Opt-in; otherwise a cheer is only the realtime event. Actor: the friend. |
| `school.room_invite` | each new invitee | inbox + push | Actor: the host; subject: the room; collapsed per room and capped per host and invitee, however often the invitation is withdrawn and made again. |

Activity entry `school.studied` (`tokuly_core::outbound::activity`, audience friends): a timed session of at least
10 minutes entered the log, only when the user shares study activity, shows their studying to friends and shares
activity at all (identity's `share_activity`). Not for hand-logged time; names no room.

Profile cards through `tokuly_identity::ProfileExtension`, for the owner and their friends only (strangers and
anonymous viewers get none): `school.studying` (order 20, a live session shown to friends), `school.now` (30, the
class in progress or next, for viewers in the audience of today's term), `school.exam` (40, an exam shown on the
profile or starting within two weeks). The map reuses `school.now` and `school.studying` from the profile cards.

## Background work

No job-queue jobs. `School::spawn_workers` starts the event consumer and a sweep (`School::sweep`) every
`sweep_interval_seconds`. One pass:

1. pushes `room_timer` for rooms whose phase ended by itself;
2. ends overdue sessions (idle, paused too long, or longer than a session may last) where they were last believed;
3. closes rooms that stood empty;
4. sends the class reminders that are due;
5. sends the assignment reminders that are due.

Every step claims rows with locks (`SKIP LOCKED` where it matters), so several worker processes can run it. The limits
also apply when a user's own client shows up again, so they hold where no worker runs.

## Registrations

- Subject `SUBJECT_TYPE_STUDY_ROOM`: a room resolves for signed-in people who may enter it, and for everyone it was put
  in front of (invited, inside, removed by the host) even after the invitation was withdrawn, the friendship ended or
  the room closed; owner is the host, reports only (`interactions_enabled` false). Withdrawn invitations stay as rows
  for exactly this: taking something back does not take away the means to report it.
- Exporter `school`: settings, subjects, terms with grid, changes, overrides and shares, timetables shared with the
  user, sessions and segments, cheers, rooms hosted, invitations, exams, assignments.
- Topic guard `study`; analytics event `school.study.session` (value = counted seconds).

## Settings

Groups: session idle, pause and length limits, heartbeat interval, room defaults, reminder hour and sweep interval;
all in `tokuly.example.toml`. Settings are initial values; those the staff console may change are listed in
`SchoolConfig::CONSOLE_EDITABLE`.

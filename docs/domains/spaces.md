# spaces — たまり場（音声ルーム）

Crate `tokuly-spaces`, migration `2200_spaces.sql`, API `tokuly.spaces.v1`
(`SpaceService`, `HangoutService`, realtime `SpacesEvent`). Depends on
`identity`.

Drop-in audio rooms on LiveKit: Twitter Spaces for public talk, an always-on
Discord-style voice room (the たまり場, a *hangout*) for a friend group.
Audio runs through `tokuly_core::livekit` (`core.livekit`, settings
`TOKULY_LIVEKIT_*`). Without them the RPCs that need audio answer
`AUDIO_NOT_CONFIGURED` and everything else works.

## Behaviour

- A room has a title, tags, an audience (public, friends, invited), a host,
  co-hosts, speakers on stage and listeners. People raise a hand, are invited
  to the stage, muted, removed or banned; emoji bursts; a pinned note or link;
  scheduled rooms with reminders. A person is inside one venue at a time.
- A hangout is a persistent room owned by a group of friends that is simply
  "open"; who is inside shows on friends' lists and the map. A hangout with
  other members passes to the longest-standing one when its owner goes.
- Live-now among friends and trending public rooms; notifications when a
  friend opens a friends room or invites you. Nobody else hears of a public
  room.
- **Who can see who is inside.** The stage is visible to everyone who may see
  the room, ordered by role and by when people came on it. The audience is
  listed only to people inside and to moderators; the past only to people who
  were inside (to moderators everyone who left, to others only departures from
  the stage). Non-moderators do not get people on either side of a block with
  them, and listeners who hide their online status are counted
  (`hidden_count`), not named.
- **Hidden listeners** (in the audience, not sharing their online status) are
  named only to the room's moderators and themselves. Everyone else, including
  anyone following `space:<id>` (no sign-in needed for a public room), learns
  at most that somebody did something:
  - A hand raised while hidden, and its lowering, dismissal, a declined stage
    invitation or leaving with it up, is pushed to moderators and the person
    only; the topic sees `counts.hand_count` move. An end of a hand is
    announced to the room only if it went up in plain view and its owner still
    shares their status.
  - Emoji bursts never name their sender; the sender's client recognises its
    own by the random `nonce` it sent.
  - Nothing from a hidden time comes out later: to non-moderators `joined_at`
    is when someone came on stage (unset for listeners) and the audience is
    ordered by ID, not by arrival. "Friends in rooms" and the profile card
    follow the same rule.
  - From the moment someone is on stage, or shares their status, the normal
    events apply; stepping down is announced, what follows is not.
  - Not hidden by design: inviting a friend names the inviter to the invitee
    they chose.
- On LiveKit, listeners connect as hidden participants; the stage is visible.
  Promotion and demotion switch it on the open connection.
- A ban hides the room from the banned person (`SPACE_NOT_FOUND`, no listing,
  no new subscription to `space:<id>`) and ends the subscription they had.
- **Tokens and removal.** LiveKit hands every connected client a token valid
  for minutes with the permissions of that moment and the open-source server
  has no revocation, so someone removed, banned or demoted can reconnect with
  what they held. So the LiveKit webhook cuts a connection without a seat
  about a second after it becomes active, the timer does the same for what the
  webhook missed and corrects permissions that do not match the role, and ended
  rooms and emptied hangouts stay under comparison for the lifetime of such a
  token.

## For other domains

```rust
spaces.friends_in_rooms(viewer) -> AppResult<Vec<FriendInRoom>>   // friend lists, the map
```

`Spaces::with_livekit(core, identity, cfg, livekit)` builds the domain around a
given LiveKit client (tools and tests). `handle_event`, `reconcile`,
`reconcile_venue`, `settle_rooms` and `sweep` are public for the workers and
tests.

## Events

Payload structs live in `tokuly_spaces::events`; `audience` is
`SpaceAudience` as its number. Each is written in the transaction of the
change.

Emitted:

- `spaces.room.started` — a room went live (created on the spot, or a
  scheduled one started); actor is the host.
- `spaces.room.ended` — a live room is over, with the `SpaceEndReason`,
  minutes, peak and total listeners.
- `spaces.room.joined` — someone entered a room for the first time (not on
  re-entering; not the host starting it).
- `spaces.hangout.joined` — someone entered a hangout's voice room; `first`
  when they opened it.
- `subject.deleted` — a room or hangout was purged (`SUBJECT_TYPE_SPACE`), by
  the sweep after the retention or evidence period. A room its host deleted
  and a closed hangout stay reportable until then and are not announced
  earlier.

Consumed (durable consumer `spaces`; every handler gives the same result for a
duplicate, and the two about a state that can be undone look at the current
state, so late news of a lifted suspension or block does nothing):

- `spaces.room.started` (own) — fan-out: `spaces.reminder` to everyone who
  asked, `spaces.started` to the host's friends for a friends room; once per
  room and not more often than a pause per host.
- `identity.user.deleted` — the account's live room ends, its rooms and
  hangouts are deleted (ownership of a hangout with other members passes on),
  every trace in other rooms goes.
- `identity.user.banned` — while suspended: the person leaves whatever they
  are inside, their live room ends and their upcoming rooms are cancelled
  (`ACCOUNT_CLOSED`, shown to others as `HOST_LEFT`).
- `social.user.blocked` — in what the blocker runs, the blocked person is
  removed (room, invitation, co-host role, hangout); in what the blocked person
  runs, the blocker just leaves and nothing else changes there, so the block
  stays silent. Open hangout invitations between the two go; reminders never
  fire.
- `admin.content.removed` — `SUBJECT_TYPE_SPACE`: a live room ends
  (`MODERATION`), an upcoming one is cancelled, a hangout is closed.

## Realtime

`SpacesEvent` on topic `space:<space id>`, guarded: whoever may see the room
may follow it (public rooms: anyone, also without signing in). Subscriptions
end when that does (`ServerFrame.unsubscribed`,
[realtime](realtime.md#ending-subscriptions)): whoever leaves the room for any
reason, is banned (also while away) or loses an invitation is re-checked; a
block and an unfriending re-check the two people's `space:` subscriptions; a
narrower audience and a hand-over (a friends room follows the new host's
friendships and blocks) re-check every subscriber; a deleted room closes the
topic.

| Event | To |
|---|---|
| `space_updated` | topic: started, ended, handed over, title/tags/audience/schedule/pin changed |
| `participant_updated` | topic; for the hand of a hidden listener only moderators and the person |
| `participant_left` | topic (stage and announced hands), moderators for a hand only they saw, the person when it was not their doing |
| `counts` | topic: head count, every change up to a size, then throttled |
| `reaction` | topic: emoji burst without its sender, with the sender's `nonce`; not stored and throttled per room |
| `speaker_muted` | topic |
| `stage_invitation`, `space_invitation` | user: invited on stage / to a room, or withdrawn |
| `hangout_updated`, `hangout_removed`, `hangout_invitation` | members / invitees / user |
| `hangout_presence` | members: someone entered or left the voice room |

## Notifications

| Kind | Recipient |
|---|---|
| `spaces.started` | friends of the host (friends rooms only); actor host; collapsed per room |
| `spaces.reminder` | who asked to be reminded; the host at the planned time (no actor) |
| `spaces.invited` | invitee of a room or hangout; actor inviter; limited per inviter and invitee a day, later invitations arrive silently |
| `spaces.hangout_joined` | members who are friends of the first person inside and did not mute the hangout; not more often than a pause per hangout; never urgent |

Notify files these under its `spaces` category ("ルーム", high delivery
priority: a room is happening now).

Activity entry `spaces.started` (public) when a public room starts. Search
documents of kind `space` for public rooms that are upcoming or live, removed
when they end, are cancelled or stop being public.

## Background work

`Spaces::spawn_workers`; no job-queue jobs.

- `reconcile`, then `settle_rooms` — compares live rooms, open hangouts and
  rooms or hangouts that just ended or emptied with LiveKit: removes people
  who are not connected (after a connect and reconnect grace), cuts
  connections of people who are not inside, repairs permissions; then hands
  rooms whose host stayed away to a co-host or ends them, and ends empty
  rooms.
- `sweep` — host nudge at the planned time, cancels rooms nobody started,
  closes LiveKit rooms left open, purges old records.

## Registrations

- Subject `SUBJECT_TYPE_SPACE` (rooms and hangouts). Resolves for whoever may
  see the room and for everyone who was ever inside or invited, also after a
  removal, ban, block or deletion, so it stays reportable.
- Profile card `spaces.in_room` for friends who could enter the same room or
  hangout; exporter `spaces`.
- HTTP `POST /spaces/livekit/webhook` (`Spaces::http_routes()`): LiveKit's
  webhook, verified with `core.livekit.verify_webhook`. Any event about one of
  this domain's LiveKit rooms (`tokuly-space-<id>`, `tokuly-hangout-<id>`)
  triggers a comparison of that venue with LiveKit a second later; the event
  itself is never trusted, so duplicates and reordering are harmless. Events
  about other rooms (chat calls) are answered `200` and ignored. The server
  merges the route outside the auth middleware, and the edge
  (`infra/caddy/Caddyfile`) answers `404` for it: LiveKit reaches the API
  inside the stack. LiveKit is told the URL in `infra/livekit/livekit.yaml`
  (compose) or by `tools/dev/infra.sh` (native), and the key that signs the
  calls is `LIVEKIT_WEBHOOK_API_KEY`, set next to `LIVEKIT_KEYS` because
  LiveKit refuses to start unless it names one of its keys.
- Every change to a room or hangout happens under `FOR UPDATE` on its row;
  entering takes a per-person advisory lock. Rows stay after people leave and
  deletions are flags (`left_at`, `deleted_at`, `revoked_at`), so reports and
  evidence survive.

## Settings

`TOKULY_SPACES_*`: stage, co-host and listener limits, host, empty, connect
and reconnect grace, the reconcile interval, token lifetime, scheduling limits,
retention and evidence periods, announcement pauses, emoji throttling and
hangout limits. Defaults are in `tokuly.example.toml`; rate limits are in the
handlers.

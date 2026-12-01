# social — 友達・フォロー・サークル

Crate `tokuly-social`, migration `0200_social.sql`, API `tokuly.social.v1`
(`FriendService`, `InteractionService`, `FollowService`, `CircleService`,
realtime `SocialEvent`). Depends on `identity`.

Who is connected to whom, and who may see what because of it: friendships,
follows, circles, blocks, the best-friend ranking, nearby discovery, bumps,
map reactions, and the one audience API every content domain asks.

## Behaviour

Three relationships, none of which implies another:

- **Friendship** is mutual, requested and accepted, and carries the map, the
  location and everything private. A request to someone who already requested
  you auto-accepts. Becoming friends follows nobody.
- **Follow** is one way, for public content (notes, shorts, videos, lives,
  communities); it gives no access to location. A **locked** account
  approves its followers (declining is silent; unlocking approves every
  request still waiting). Accounts of minors are created locked, by their
  age on the day the birthdate was given; turning 18 changes nothing. Further:
  removable followers, a per-followee mute (optionally timed) and post
  notifications.
- **Circles** are the built-in close-friends list and custom lists. Members
  are the owner's friends and followers only, and anyone whose tie ends
  (unfriend, unfollow, removal, block, deleted account) leaves all of the
  owner's circles in the same transaction. Members are never told, and no RPC
  answers "which circles am I in".

Blocking is silent: it ends friendships, follows, follow requests and circle
memberships in both directions, keeps new ones out and hides both users from
each other everywhere. Follow lists and counts show active accounts only and
leave out people in a block with the viewer, so a count always matches its
list; the lists of a locked account are shown to the owner, its followers and
its friends.

Best friends are ranked automatically from interactions (messages, stamps,
bumps, calls, time together, map views) with a weekly streak, plus manual
favourites. Interactions between non-friends are ignored.

Nearby discovery pairs users with the add-friend screen open within a short
radius. Minors meet only minors and adults only adults; an account without a
birthdate meets no stranger this way, nor in bumps or school suggestions.
A bump is two shakes within a short time and distance; friends of both get
"A and B bumped!"; strangers bump only when both allow nearby discovery and
share an age group. A buzz needs the two friends close by. Map reactions
("supersends": hearts, eyes, drinks, emoji, stamps) play live or are held
until the recipient opens the app. Invite links and QR codes count "intros".

Mutual friends (profiles, search, requests, suggestions) follow the other
user's friend-list audience, except on a received request: whoever asks shows
whom both know. Someone found by friends of friends only (every minor) is
suggested to them as a friend of a friend and to nobody else.

**Claimed positions.** `DiscoverNearby` and `Bump` match on a position the
client sends. The geo domain checks it first (`claims::PositionCheck`, plugged
in by `Geo::new`; see [geo](geo.md)). The verdict is about the caller's own
claim, never a position or distance, so social holds nothing derived from a
true position. A failing claim is refused with `LOCATION_NOT_VERIFIED`
(`LOCATION_TOO_COARSE` while the device gives only approximate locations);
without a check plugged in every claim is refused.

## For other domains

`tokuly_social::graph`:

```rust
friend_ids(core, user_id) -> AppResult<Vec<Uuid>>                     // cached
are_friends(core, a, b) -> AppResult<bool>
is_blocked_either(core, a, b) -> AppResult<bool>
blocked_ids_either(core, user_id) -> AppResult<Vec<Uuid>>             // cached
relationship(core, viewer, other) -> AppResult<Relationship>
allows(core, owner, viewer: Option<Uuid>, audience: Audience) -> AppResult<bool>
mutual_friend_count(core, a, b) -> AppResult<i32>
record_interaction(core, from, to, kind: InteractionKind, weight: i32) -> AppResult<()>
friend_links(core, user_id) / friend_link(core, user_id, friend_id)   // FriendLink: since, best_friend_rank, favorite, muted
friends_since(core, a, b) / friends_since_many(core, user_id, &others)
best_friend_ids(core, user_id)                                        // ranked in order, then starred
muted_friend_ids(core, user_id) / muted_by(core, friend_id, &user_ids)
follows(core, follower, followee) -> AppResult<bool>
follower_ids(core, user_id) / following_ids(core, user_id)            // cached; any account state
muted_followee_ids(core, user_id)                                     // for following timelines
post_notification_recipients(core, owner)                             // bell on, not muted, active, no block
```

- `allows`: the owner always passes; a block in either direction never does;
  anonymous viewers pass only `EVERYONE`; an unset audience counts as friends
  only.
- `record_interaction` feeds the ranking. `weight` is a count for `Message`,
  `Stamp`, `Bump`, `MapView`, `MapReaction` and **minutes** for `Call` and
  `TimeTogether`. Report `TimeTogether` every few minutes while two friends
  are together, not once at the end: minutes between 00:00 and 05:00 in the
  reporter's time zone count towards `nights_together`. Social records `Bump`,
  `MapReaction` and `MapView` itself; chat records `Message`, `Stamp` and
  `Call`; geo records `TimeTogether`.

`tokuly_social::audience` (re-exported from `graph`) is what content domains
ask instead of writing their own rules:

```rust
enum ContentAudience { Public, Followers, Friends, CloseFriends, Circle(Uuid), Private }
ContentAudience::from_visibility(v: Visibility, circle_id: Option<Uuid>)   // from_stored(i32, …) for a stored number
may_see(core, owner, viewer: Option<Uuid>, audience) -> AppResult<bool>
may_see_many(core, viewer, &[(owner, audience)]) -> AppResult<Vec<bool>>
AudienceViewer::load(core, viewer)     // once per request, then sees(owner, audience, owner_locked) and the id sets for SQL
locked_among(core, &owners) -> AppResult<HashSet<Uuid>>
audience_member_ids(core, owner, audience) -> AppResult<Vec<Uuid>>        // fan-out
ensure_circle_of(core, owner, circle_id) -> AppResult<()>                 // CIRCLE_NOT_FOUND; check when saving
is_close_friend(core, owner, viewer) -> AppResult<bool>                   // for the close-friends mark
```

| Audience | Who sees it besides the owner (never across a block) |
|---|---|
| `Public` | everyone, signed in or not; for a locked owner only followers and friends |
| `Followers` | followers **and** friends, the closer tier |
| `Friends` | friends |
| `CloseFriends` / `Circle(id)` | members of that circle of the owner who are still a friend or follower |
| `Private` | nobody |

An unset or unknown visibility reads as `Private`. The owner's account state
(suspended, deleted), link-only access and age limits stay with the content
domain, which refuses audiences it does not honour with `VISIBILITY_INVALID`
(notes, video, shorts and live honour all of them).

Also public:

- `Social::add_follow_signal(Arc<dyn FollowSignal>)` adds a source to follow
  suggestions (a reason, a weight, candidates with a strength); built in are
  follows-you, friend of a friend, followed by those you follow and popular
  at school. The community domain's signal is plugged in by the server.
- `tokuly_social::suggestions::suggest(core, user_id, suggested_id, reason)`
  feeds "people you may know" from another domain.
- `tokuly_social::bumps::set_bump_place(core, bump_id, place_name)` lets geo
  name the place of a bump.

## Events

Payload structs live in `tokuly_social::events`; all are written in the
transaction of the change they describe. `source` is `FriendSource` as its
number.

Emitted:

- `social.friend.requested` — a request was stored (not when a crossed
  request auto-accepted).
- `social.friend.accepted` — two users became friends; `user_id` accepted (or
  completed a crossed request), `friend_id` had asked first.
- `social.friend.removed` — a friendship ended; `blocked` says it ended
  through a block. Account deletion emits one per friend (`user_id` is the
  deleted account), so domains take two friends apart the same way then.
- `social.friend.prefs_changed` — only mute changes are announced
  (nicknames and stars are private); also with `muted: false` when a
  friendship ends while one side had the other muted. Notify mirrors its
  per-friend mute list from this.
- `social.user.blocked` / `social.user.unblocked` — alongside
  `social.friend.removed` (`blocked: true`) when the two were friends.
- `social.bump.created` — two users bumped; `user_ids[0]` shook first;
  `friends` is false for strangers.
- `social.intro.created` — `user_id` signed up through `inviter_id`'s invite.
- `social.follow.created` — a follow began; `approved` when through an
  approved request or an unlock.
- `social.follow.removed` — `reason` is `unfollowed`, `removed` or `blocked`
  (one event per direction that existed). Account deletion emits none: every
  domain reacts to `identity.user.deleted` itself.
- `social.follow.requested` / `social.follow.request_withdrawn` — someone
  asked to follow a locked account; a request the followee could still answer
  is gone unanswered (withdrawn, unfollowed, dropped by a block; not for
  declines or approvals).
- `social.follow.prefs_changed` — the follower's mute (optionally timed) or
  post-notification level for one account; private to the follower.
- `social.follow.settings_changed` — the account was locked or unlocked.
- `social.circle.created` / `.updated` / `.deleted` — a custom circle was
  made, renamed or recoloured, or deleted (content shared with it is then the
  owner's alone). The close-friends circle is made silently on first use.
- `social.circle.members_changed` — people were added or removed, by the owner
  or because their tie ended. Never shown to members.

Consumed (durable consumer `social`, every handler idempotent):

- `identity.user.created` — stores locked follow settings for a minor (unless
  settings exist). With an `invite_code` of someone: records the intro,
  suggests the two to each other and sends a friend request from the
  newcomer to the inviter (source `INVITE_LINK`; the inviter's request
  audience does not apply, since they handed out the link).
- `identity.user.birthdate_given` — locked follow settings when `minor`
  (unless settings exist).
- `identity.user.deleted` — deletes every row about the user (friendships,
  requests, blocks, intros, bumps, map reactions and views, follows and
  requests, settings, their circles and memberships in others'), drops cached
  lists, emits `social.friend.removed` per friendship in the same transaction
  (a redelivery emits none) and pushes `friend_removed_user_id`.
- `identity.user.privacy_changed` — re-syncs friends' view of the online
  state with `share_online_status` (hidden: pushed as offline, no "last
  seen"); with `nearby_discoverable` off, ends the open nearby session and
  takes the user off the nearby map at once.
- `notify.mute.changed` — mirrors a mute made in notification settings onto
  the friendship's `muted` flag; not re-announced as `prefs_changed`.
- its own friend, block, follow and circle events — drop the cached lists they
  changed, in case the request that made the change was cut off first.

Bus subjects other crates depend on: `sys.presence`
(`tokuly_core::presence::PRESENCE_SUBJECT`, queue group `social-presence`) —
presence transitions from the realtime gateway, fanned out as
`tokuly.realtime.v1.PresenceEvent` to the user's friends unless they hide
their online status.

## Realtime

`SocialEvent`, always user-scoped:

| Event | Sent to |
|---|---|
| `friend_request_received`, `friend_request_cancelled_id` | recipient |
| `friend_request_accepted` | the user who had asked |
| `friend_removed_user_id` | both sides (unfriend, block of a friend, deleted account); a block between non-friends pushes nothing to the person blocked |
| `blocked_user_id` | the blocker alone, so every session forgets what only a block hides; never to the person blocked |
| `bump` | both participants; strangers each get their own shake's position |
| `friends_bumped` | mutual friends of two friends who bumped, throttled per pair and capped; without `location` when either may hide their position (ghost mode) |
| `buzz`, `knock` | the friend |
| `map_reaction` | each recipient; also stored until acknowledged |
| `map_view` | the viewed user (the viewer is named only if they share views) |
| `new_follower`, `follow_request_received`, `follow_request_cancelled_id` | the followee |
| `follow_request_approved` | the requester (also when the account was unlocked) |

Removing a follower, declining a request and every circle change push nothing
to the other side. `ServerFrame.presence` goes to the friends of a user whose
online state changed.

## Notifications

The actor is always the other user, so notify applies per-friend mutes.

| Kind | Recipient | Channel |
|---|---|---|
| `social.friend_request` | request recipient | inbox + push; wording depends on the source |
| `social.friend_accepted` | the user who had asked | inbox + push |
| `social.bump` | both participants (friends only) | inbox only |
| `social.friends_bumped` | mutual friends | inbox + push |
| `social.buzz` | the friend | push only |
| `social.knock` | the friend | inbox + push |
| `social.map_reaction` | each recipient | inbox + push |
| `social.new_follower` | the followee | inbox + push |
| `social.follow_request` | the locked account | inbox + push |
| `social.follow_approved` | the requester | inbox + push |

Activity entries (`outbound::activity`): `social.friend_added` for each of the
two new friends (audience friends, private for a user whose friend list is
visible to nobody) and `social.bumped` for each of two friends who bumped
(no location: ghost mode is geo's to apply). Follows and circles write none.

## Background work

- Best-friend ranking (`Social::rescore_pending`) — rescores pairs with new
  interactions and pairs whose score aged (decay over a window, per-side daily
  caps), then re-ranks the friends of the users involved. Safe in several
  processes.
- Maintenance (`Social::prune`) — drops old interaction buckets, map views and
  reactions, long-declined requests and stale members of the nearby and bump
  sets.

## Registrations

- `ProfileExtension` for identity: relationship, mutual friends, counters,
  blocks hiding profiles and, for signed-in viewers, the follow card. It does
  not set `Profile.distance_meters`: geo fills that, with ghost mode applied.
- Exporter `social`: friendships, follows both ways, requests, follow
  settings, dismissed suggestions and the user's own circles with their
  members.
- Friendships are stored twice (one row per direction, each side's private
  preferences); what the two share (bump count, time together, streak, score)
  lives in `friend_pairs` and survives unfriending.

## Settings

`TOKULY_SOCIAL_*`: friend and following limits, the number of best friends,
the ranking interval and the nearby, bump and buzz radii and windows.
Defaults are in `tokuly.example.toml`; rate limits are in the handlers.

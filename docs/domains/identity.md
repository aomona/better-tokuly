# identity — アカウント・プロフィール

Crate `tokuly-identity`, migrations `0100_identity.sql`,
`0101_identity_minor_defaults.sql`, `0102_identity_sealed_recovery_codes.sql`,
API `tokuly.identity.v1` (`AuthService`, `AccountService`, `ProfileService`).
Depends on `core`, `proto` and `media`. Every other domain depends on it.

Accounts, sessions, profiles and settings. Passkeys, TOTP and device login sit
beside rotating refresh tokens.

## Behaviour

- **プロフ帳.** A profile carries MBTI, blood type, zodiac, pronouns, 推し,
  favourite things as tags, links verified by `rel="me"`, a longer bio, a theme
  colour and style, a song pinned from Spotify, and question-and-answer cards
  (curated prompts or free ones). Every field and card has its own audience;
  fields take public, followers, friends, close friends or private, cards also a
  circle. A block in either direction hides the whole profile. A locked
  account's public parts reach its followers and friends only and stay out of
  search documents and tag suggestions. Tags are suggested once enough people
  show them.
- **Birthdays** follow one privacy setting that every domain reads (nobody,
  friends or everyone; month and day, or the full date; never the year to
  everyone under 18). A birthday is shown through
  `Identity::visible_birthdays`, never read raw.
- **Bots** (made on the developer platform, see [dev](dev.md)) carry the bot
  flag and their owner. Bots never count as people: places where only people
  count (friend suggestions, leaderboards, rankings, nearby discovery, intro
  counts, anonymity group sizes) use `humans_only`.
- **Minors** (under 18) start with defaults of their own, decided by the age on
  the day the birthdate is given and stored, never recomputed: found and asked
  to be friends by friends of friends only (no search, no address books), notes
  for followers, nearby discovery off. They may change them, but discovery and
  friend requests go no wider than friends of friends until they turn 18.
  *Limits* follow the age today. An account without a birthdate is asked on its
  next sign-in and counts as a minor until it answers. A birthdate under the
  minimum age (`TOKULY_MIN_AGE`, 13) makes the account **too young**: it signs
  in only to read why and to delete itself until its 13th birthday (midnight in
  the account's time zone), and cannot answer again. Sign-up refuses under 13.
  Product-wide minors' rules are in [`docs/product.md`](../product.md#rules).
- **Several accounts on one device** (main, 裏垢, creator; a limit of five):
  each is added by a full sign-in with `add_account` and keeps its own session;
  the others are parked (`RefreshToken` answers `SWITCH_REQUIRED` for a parked
  session). `SwitchAccount` activates one without its password, asking for its
  TOTP when two-factor is on and its session on that device has not passed it
  within a set time. `SignOut { all_accounts_on_device }` signs every account
  out (a shared computer). Web clients get the parked refresh tokens in a second
  HttpOnly cookie, `tokuly_ra`. The server never links the accounts. Security
  log entries `ACCOUNT_SWITCHED` and `SIGN_IN` with `added_account`; the
  model and threat model are in `crates/identity/src/device_accounts.rs`.
- **Opening the web from an app (hand-off).** `CreateWebHandoff` (a session's
  own, never an API token's or a hand-off web session's) makes a single-use
  code, valid for a minute, bound to the SHA-256 of a verifier the app made
  (`INVALID_VERIFIER`) and to a checked path of the web app (`INVALID_PATH`).
  `GET <api prefix>/auth/handoff?code=…` needs the verifier in the
  `x-tokuly-handoff-verifier` header, so a link someone was sent signs nobody
  in; it sets `tokuly_rt` and answers `303` to the path, and any failure
  answers `303 /login` without a cookie. The web session is linked to the app's
  session: an app session holds one (a newer hand-off revokes the one before),
  it ends with the app's session and refreshes only while that session is live
  and not parked. Security log entry `WEB_SIGN_IN_FROM_APP`. The model is in
  `crates/identity/src/handoff.rs`.
- **No activity entries for profile edits**: an activity entry goes to friends
  as a whole, while each field has its own audience. Domains that want to react
  follow `identity.profile.updated` and read the field under its audience.

## For other domains

- `users::{summaries, summaries_ordered, summary, pick, filter_active}`,
  `settings::{privacy_of, privacy_of_many}` (settings as they apply: a minor's
  within the limits), `settings::{findable_by_anyone, findable_by_friends_of_friends}`.
- **Minors** (`age`): defaults by the age on the day of the birthdate (the two
  events below say which group), limits by the age today: `is_minor(core, id)`,
  `minors_among(core, ids)`, `minor_on(birthdate, today)`. No birthdate counts
  as a minor, a bot goes by its owner, `ADULT_AGE` is 18. Strangers put in
  touch by position or school meet within their `AgeGroup` only:
  `age_group`, `age_groups_among` (accounts without a birthdate left out),
  `adult_if_born_by(today)` for a query. Too young: `too_young_on`,
  `Me.too_young`, `Identity::too_young(birthdate, time_zone)` for what acts for
  an account without a session; its sessions reach
  `tokuly_core::auth::reachable_while_too_young` only, tokens already out
  included (`Core::hold_too_young`).
- **Bots** (`bots`): `create_bot_account(tx, owner, handle, display_name, bio)`,
  `set_bot_owner`, `service_bot(core, handle, display_name, bio)` (an ownerless
  bot the server runs, made on first use under a handle nobody can claim:
  Tokuly Bot), `is_bot`, `bots_among`, `bot_owners`, `humans_only(core, ids)`
  (or `NOT u.bot` in a join on `users`).
- **Birthdays** (`birthdays`): `shared_birthdays(core, owners, closeness)`
  (batched; the caller says who is a friend), `Identity::visible_birthdays(viewer, owners)`,
  `set_birthday_audience`, `audience_of`.
- **プロフ帳** (`extras`): `search_terms(core, ids, &locked)` (public fields of
  unlocked accounts only, for search documents), `Extras::load(..).view(&Viewer)`,
  `reaches(visibility, circle, &Viewer)` (an allowlist: unknown values reach only
  the owner), `tag_key`.
- **Moderation**: `Identity::extras_for_moderation(user_id)` returns the プロフ帳
  as far as it reaches anybody, with its audiences, never "only me" fields or
  hidden cards. Not an RPC: [admin](admin.md) calls it from
  `ModerationService.GetReportedProfile` for an open case and records
  `case.profile_viewed`.
- **Audiences** come from [social](social.md) through two `ProfileExtension`
  hooks, `audience_tie` (friend, follower or other; locked; close friend;
  circles) and `locked_among`, which the server wires to
  `tokuly_social::graph` (`crates/server/src/bridges.rs`).
- **Sessions**: `Identity::create_session_with(user, client, meta, SessionOrigin { mfa, added_by_switch })`
  beside `create_session`.

## Events

All are written in the transaction of the change (the outbox) except
`identity.export.ready`.

Emitted:

- `identity.user.created` — a person signed up (never a bot); `minor` is
  whether they were under 18 that day: start the account with your defaults for
  minors. Carries `handle` and `invite_code`.
- `identity.user.birthdate_given` — an account without a birthdate gave one
  (`SetBirthdate`), or, once, an account under 18 gave it before the minors'
  defaults existed. Apply what you would have at sign-up, by `minor`, unless the
  person chose otherwise. Emitted with `identity.user.privacy_changed`.
- `identity.user.updated` — the account's public face changed (profile fields,
  verified badge, プロフ帳); search rebuilds its document.
- `identity.profile.updated` — the プロフ帳 changed; `changed` names the groups
  (`mbti`, `blood_type`, `pronouns`, `long_bio`, `theme`, `visibility`, `oshi`,
  `tags`, `links`, `qa_cards`, `pinned_song`). Carries no text: a consumer reads
  what it may show, audiences applying.
- `identity.user.status_changed`, `identity.user.privacy_changed` (also who
  sees the birthday, including when plans changed it), `identity.user.deletion_requested`,
  `identity.user.email_verified` (verification, change or undo of a change).
- `identity.user.deleted` — the account was erased: every domain removes that
  user's data.
- `identity.user.banned` / `.unbanned`.
- `identity.user.recovery_codes_revoked` — the two-step recovery codes stopped
  working (`tokuly rekey --forget-recovery-codes`, a leaked secret).
- `identity.export.ready` — the personal data archive is ready.

Consumed:

- `identity.user.banned` (durable `identity-sessions`) — every session the
  account had when it was banned is revoked and its access tokens refused at
  once, parked sessions on other devices included (`Identity::sign_out_banned`);
  whoever banned does this right after the commit too, the event makes it at
  least once. Sessions made after the ban are left alone.
- `identity.user.deleted` (`identity-sessions`) — dead letters mentioning the
  account are removed (`tokuly_core::dead_letters::erase_users`,
  [dead letters](../develop/backend/cross-domain.md#dead-letters)).
- `identity.user.recovery_codes_revoked` (durable `identity-mail`) — the
  account's address is told, with a link to the two-step settings, once per
  event.

## Background work

- Job `identity.export` — builds the personal data archive (the account, the
  プロフ帳 with its audiences, settings, sessions with their switch marks, every
  domain's exporter) and mails a link to accounts with an address. The archive
  can be downloaded for 7 days; `ListDataExports` shows each request's state and
  hands out a fresh link meanwhile.
- Job `identity.profile.links` (`{ user_id }`) — fetches the account's profile
  links that are due through `tokuly_core::egress` and marks a link verified
  while the page has an `<a>` or `<link>` with `rel="me"` pointing at
  `<public url>/u/<handle>` or `/@<handle>`. Limited per account and day;
  queued after links or the handle change, by `RecheckProfileLinks` and by a
  six-hourly timer for links that are due. Idempotent.
- Hourly timer — erases accounts whose deletion grace period ran out (the
  プロフ帳 and its uploads included) and emits `identity.user.deleted`; removes
  dead letters about accounts erased in the last day that were buried after the
  event was handled.

## Settings

`TOKULY_REGISTRATION_OPEN`, `TOKULY_MIN_AGE`, `TOKULY_SESSION_DAYS` (also the
lifetime of the parked-accounts cookie), `TOKULY_DELETION_GRACE_DAYS`,
`TOKULY_SPOTIFY_*` (now playing and pinned songs; off when empty),
`TOKULY_DEVICE_ACCOUNT_LIMIT`, `TOKULY_ACCOUNT_SWITCH_MFA_HOURS` and
`TOKULY_PROFILE_LINKS_ALLOW_LOOPBACK` (development only; refused in
production). Defaults are in `tokuly.example.toml`.

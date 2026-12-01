# federation — 連合（Misskey・Mastodon）

Crate `tokuly-federation`, migrations `2600_federation.sql` to
`2608_federation_server_deliveries.sql`, API `tokuly.federation.v1`
(`FederationService`, `FederationAdminService`; no realtime event), plus plain
HTTP endpoints for other servers. Depends on `identity` and `media` (the image
proxy). The notes it publishes come through `PublicNotes`, which the server
bridges to `tokuly_notes::listed`; the posts of accounts elsewhere that people
here follow go out through `RemoteTimeline`, bridged to `tokuly_notes::remote`.

ActivityPub, so accounts and their public notes reach Misskey, Mastodon and the
rest of the fediverse. What is allowed, what is checked and what is limited is
[federation-security](federation-security.md).

## Behaviour

- Off for the server unless its operator turns it on (`TOKULY_FEDERATION_ENABLED`,
  not editable in the console); then opt in per account, never for minors. An
  account that federates is `@handle@host` elsewhere: WebFinger, an actor with
  its own rotatable key, an outbox of the notes everyone may see. Turning it off
  removes the account from other servers.
- New public notes go to the followers' servers as signed deliveries with
  retries; edits follow, deletions and narrowed audiences are withdrawn. People
  elsewhere follow it (accepted at once); the owner can remove or block them.
- It follows accounts elsewhere, found by address: their public posts reach its
  following timeline as read-only text, marked as remote and reportable, their
  pictures through this server's image proxy. Accounts elsewhere can be reported;
  a moderator's removal suspends them here. Blocks hold both ways.
- Likes, boosts, public replies and mentions from elsewhere count on our notes and
  are notified. Staff silence, limit or suspend whole servers; anyone can hide a
  server for themselves.

## Endpoints

The edge forwards these to the API unchanged; each answers 404 while the server
does not federate.

| Path | What |
|---|---|
| `GET /.well-known/webfinger?resource=acct:<handle>@<host>` | the actor of an account that federates |
| `GET /ap/users/<actor id>` | the actor (`Person`, `Service` for bots), with its public key |
| `GET /ap/users/<actor id>/outbox` | `Create(Note)` for the notes everyone may see, paged |
| `GET /ap/users/<actor id>/followers`, `/following` | counts only |
| `POST /ap/users/<actor id>/inbox`, `POST /ap/inbox` | activities from other servers |
| `GET /ap/notes/<id>` | a note everyone may see, or a Tombstone (410) once withdrawn |
| `GET /ap/actor` | the server's actor, whose key signs fetches |
| `GET /.well-known/nodeinfo`, `/nodeinfo/2.1` | where the NodeInfo document is; NodeInfo 2.1 |

## For other domains

Nothing calls in. The server bridges two traits, `tokuly_federation::PublicNotes`
(the notes everyone may see, to `tokuly_notes::listed`) and `RemoteTimeline`
(posts of accounts elsewhere that people here follow, to
`tokuly_notes::remote`, in the same transaction). Counts of likes, boosts and
replies from elsewhere are handed to notes through
`tokuly_notes::remote::set_counts`. Moderation reaches it through
`admin.content.removed` and `engagement.report.created` below.

## Events

Payload structs are in `tokuly_federation::events`, written in the transaction
of the change.

Emitted:

- `federation.interaction.withdrawn` — a reply or mention from elsewhere no
  longer counts: its post was deleted or narrowed there, or its account or
  server is gone.
- `federation.interaction.edited` — the post of a reply or mention was edited
  there and is still public: `body` is what its notifications quote now,
  `edited_at` the post's `updated` (never later than its arrival).

Consumed (durable consumers `federation-notes`, `federation-accounts`,
`federation-moderation`, `federation-reports`; every handler reads the note or
account as it is now, so a repeated or late event changes nothing; withdrawals
are handled while the server's switch is off too, publications are not):

- `notes.note.created` — published (`Create` to the followers' inboxes) if its
  author federates and everyone may see it.
- `notes.note.visibility_changed` — a published note nobody outside its
  audience may see any more is withdrawn (`Delete`); a withdrawn one everyone
  may see again is published again.
- `notes.note.edited` — a published note goes out again (`Update`).
- `notes.note.deleted` — a published note is withdrawn for good; what accounts
  elsewhere did to it goes.
- `identity.user.deleted` — the account is taken off the fediverse like one
  turned off (`Delete(Person)`); its blocks, hidden servers and interactions go
  now, its key, publications and deliveries once nothing is left to deliver.
- `identity.user.banned` — the same farewell; the account stays off after the
  suspension is lifted until its owner turns it on.
- `admin.content.removed` — `SUBJECT_TYPE_REMOTE_ACCOUNT` only: the account
  elsewhere is suspended here (follows both ways and its posts go; it is no
  longer heard, looked up or followed).
- `engagement.report.created` — with `forward_to_remote`, for an account
  elsewhere or one of its posts: a `Flag` of this server's goes to that
  account's server, once per report.

## Notifications

Through `outbound::notify`, in the notes category, subject the note
(`SUBJECT_TYPE_NOTE`) where there is one; `data` carries `actor_url`, `address`
and `url`, and for a reply or mention also `interaction_id` (what the events
above name) and `edited_at`.

| Kind | To | When |
|---|---|---|
| `note.remote_like`, `note.remote_boost` | the note's author | an account elsewhere liked or boosted it; gathered per note |
| `note.remote_reply` | the note's author | an account elsewhere replied publicly; quoted, a content warning quoted instead of the text |
| `note.remote_mention` | the account | a public post elsewhere mentioned it; quoted like a reply |

Likes and boosts open the note; a reply or mention opens its author's profile
here (`/fediverse/@name@host`), where they can be blocked and their server
hidden.

## Background work

- Job `federation.deliver` (`{ delivery_id }`) — one attempt at one delivery (a
  note's Create, Update or Delete, an Accept or Reject, a Follow or its Undo, the
  account's Update or Delete): asks whether it may still go, signs it with the
  account's current key, sends it. A short timer queues deliveries whose retry is
  due (the safety net for lost jobs).
- Hourly timer — drops settled deliveries, turned-off accounts (their keys) a day
  after nothing is left to deliver, and remote actors that nobody here follows or
  is followed by.
- Metric `tokuly.federation.posts_dropped` (attribute `cap`: `minute`, `day`).

## Registrations

- Subject `SUBJECT_TYPE_REMOTE_ACCOUNT` (by an ID of its own here, owned by
  nobody) for reports.
- `UpdateFederationSettings` and `RotateFederationKey` are session-only: API
  tokens cannot take an account onto other servers or change its key
  (`crates/core/src/api_access.rs`); the staff service is session-only too.
- Private keys (`federation_accounts.private_key`,
  `federation_instance_key.private_key`) are sealed with the server secret and
  resealed by `tokuly rekey`.

## Settings

`TOKULY_FEDERATION_*`: the switch, request timeout, delivery attempts and retry
delay, follower and following limits, per-server and per-account inbox caps,
and loopback for development only (refused in production). Defaults are in
`tokuly.example.toml`.

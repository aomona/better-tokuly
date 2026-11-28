# Federation — the security model

Tokuly accounts can take part in the fediverse (ActivityPub: Misskey,
Mastodon and the rest). Crate `tokuly-federation`; events, jobs and settings
in [`events/federation.md`](events/federation.md).

## Who takes part

- The server only when its operator sets `TOKULY_FEDERATION_ENABLED=true`
  (off by default). While it is off every endpoint answers 404 and nothing
  is published; withdrawals already owed (a note's `Delete`, an account's
  `Delete(Person)`, also those decided after the switch) still go out.
  Switching off does not by itself tell other servers anything: their copies
  of what was published stay until each account is turned off or erased.
- An account only when its owner turns it on (off by default), and only
  while it is in good standing and an adult today: minors cannot turn it on,
  a bot goes by its owner, and an account that is suspended, deleted or (a
  transferred bot) owned by a minor is not served and sends nothing. Its
  actor then answers 404, exactly as an account that does not exist.
  Suspension also sends `Delete(Person)`, like turning it off; when it is
  lifted, federation stays off until the owner turns it on again.
- Turning it on or off is the person's own decision: API tokens cannot do
  it (`api_access.rs`, `Session`).

## What leaves the server

- The account's public face: handle, display name, avatar, bot or person.
- Its notes that everyone may see — public, account not locked, the same
  condition the notes domain applies to someone who is not signed in
  (`tokuly_notes::listed`) — as text (escaped HTML, links), content warning,
  language and the note they answer when that one is everyone's too.
  Posted after the opt-in they are delivered (`Create`); edits follow
  (`Update`). Older ones are only listed in the outbox.
- Withdrawals: a note deleted, or narrowed so that not everyone may see it
  (another audience, the account locked), is deleted on the followers'
  servers (`Delete`); its URL answers 410 with a Tombstone. Turning
  federation off or erasing the account sends `Delete(Person)`, which takes
  the account and its notes off those servers.
- How many followers it has elsewhere (a count, never the list).

## What never leaves it

Friends', followers', close friends', circle, direct and private notes;
stories, chat, location, moments, the プロフ帳 and every other domain;
attachments (for now); who the account's friends and followers here are;
whether an account that does not federate exists. Other servers learn
nothing a person who is not signed in could not read on the web.

## Signatures

- Every request to another server is signed (draft-cavage HTTP Signatures,
  RSA-SHA256, 2048-bit keys, covering the request line, host, date and the
  body's SHA-256 digest): deliveries with the account's key, fetches with
  the server's own key (`/ap/actor`).
- Private keys are made per account on opt-in, stored only sealed with the
  server secret (`tokuly rekey` reseals them) and can be replaced by their
  owner (`RotateFederationKey`; the followers' servers get the new key).
- An activity posted to an inbox is believed only with a signature that
  covers request line, host, date and digest, a date within an hour of now,
  a digest that matches the body, a `Host` that is this server, and a key
  whose owner is the activity's actor and lives on the actor's server. A
  failing cached key is fetched again once (rotation on the other side).
- A signed request is taken once: its key and what it signed (inbox, date,
  digest) are remembered for the two hours its date can be accepted in, and
  a repeat is refused.

## Requests to other servers

Every URL comes from outside, so every request — key and actor fetches,
deliveries — goes through the egress guard (`tokuly_core::egress`): `https`
only on default ports, no redirects, no proxy, and never an address outside
the public internet, checked on the URL, at connection time on what the
name resolves to, and on the peer that answered. A remote actor's inboxes
must be on its own host. Answers are read up to 256 KiB. Of a remote actor
only the username (ASCII letters, digits, `_ . -`, at most 64), a display
name (control, direction and invisible characters dropped, at most 100),
its inboxes, profile URL and key are kept; actors that follow nobody here
go after a week.
`TOKULY_FEDERATION_ALLOW_LOOPBACK` (development and tests only, refused in
production) admits loopback addresses; private ranges stay refused.

## Abuse limits

- Inboxes: activities of at most 256 KiB; per address 600 a minute, per
  remote server `TOKULY_FEDERATION_INBOX_PER_HOST_PER_MINUTE` (counted once
  the signature holds); fetches to one server at most 60 a minute for each
  requesting address, so nobody can use up another sender's share.
- Reads of documents: 300 a minute per address.
- Followers elsewhere: at most `TOKULY_FEDERATION_MAX_FOLLOWERS` per account
  (follows beyond are rejected). The owner can remove a follower or block it
  (its follows are rejected from then on); its server is told.
- Owners: 10 changes of the setting an hour, 3 key rotations a day.
- Deliveries: retried with a fourfold growing delay up to
  `TOKULY_FEDERATION_MAX_ATTEMPTS`; any 4xx but 408 and 429 ends them. A
  withdrawn note's text leaves the delivery log at once (its unsent
  deliveries are cancelled); the log keeps a week.

Understood from other servers so far: `Follow` (accepted at once), `Undo`
of it, `Delete` of the actor itself. Everything else is acknowledged and
ignored.

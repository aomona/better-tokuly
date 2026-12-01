# federation — the security model

What takes part in the fediverse (ActivityPub: Misskey, Mastodon and the rest),
what leaves the server, what is believed when it comes in, and the limits that
keep other servers from using this one. Behaviour, events and endpoints are in
[federation](federation.md); the crate is `tokuly-federation`.

## Who takes part

- The server only when its operator sets `TOKULY_FEDERATION_ENABLED=true` (off
  by default). While it is off every endpoint answers 404 and nothing is
  published; withdrawals already owed (a note's `Delete`, an account's
  `Delete(Person)`) still go out. Switching off tells other servers nothing:
  their copies stay until each account is turned off or erased.
- An account only when its owner turns it on (off by default), and only while it
  is in good standing and an adult today. Minors cannot turn it on, a bot goes
  by its owner, and an account that is suspended, deleted or a transferred bot
  owned by a minor is not served and sends nothing: its actor answers 404
  exactly as an account that does not exist. Suspension sends `Delete(Person)`
  like turning it off; when it is lifted, federation stays off until the owner
  turns it on again.
- Turning it on or off is the person's own decision: API tokens cannot do it
  (`crates/core/src/api_access.rs`, session only).
- Following accounts elsewhere takes the same standing: only an account that
  federates follows out. Turning federation off, suspension and erasure undo
  every follow (`Undo`).

## What leaves the server

- The account's public face: handle, display name, avatar, bot or person. Other
  servers know it by an actor ID of its own (`/ap/users/<actor id>`), never by
  its account ID.
- Its notes that everyone may see (public, account not locked: the condition
  the notes domain applies to someone who is not signed in,
  `tokuly_notes::listed`) as text (escaped HTML, links), content warning,
  language and the note they answer when that one is everyone's too. Notes
  posted after the opt-in are delivered (`Create`), edits follow (`Update`);
  older ones are only listed in the outbox.
- Withdrawals: a note deleted, or narrowed so that not everyone may see it
  (another audience, the account locked), is deleted on the followers' servers
  (`Delete`); its URL answers 410 with a Tombstone. Turning federation off or
  erasing the account sends `Delete(Person)`, which takes the account and its
  notes off those servers.
- How many followers it has elsewhere and how many accounts it follows there
  (counts, never the lists).
- Its Follow and Undo of an account elsewhere, to that account's server only.

**What never leaves it**: friends', followers', close friends', circle, direct
and private notes; stories, chat, location, moments, the プロフ帳 and every other
domain; attachments; who the account's friends and followers here are; whether
an account that does not federate exists. Other servers learn nothing that a
person who is not signed in could not read on the web.

## What comes in

Every activity posted to an inbox and every actor fetched must be
ActivityStreams 2.0 (`tokuly_federation::as2`): an object, its contexts naming
AS2's if it names any, `id`, `href` and `url` absolute IRIs, natural-language
values text or maps keyed by well-formed BCP 47 language tags (syntax only,
`icu_locale_core`; not looked up in the registry), collections of their kind.
The values AS2 lets be written several ways (`contentMap` for `content`, links
for URLs, several types) read the same. CI runs the W3C test documents against
it: all taken and read, the known-bad ones refused but one (an unregistered
tag). Documents are not JSON-LD processed: expansion would drop the terms a
sender leaves undefined and cannot preload per-server contexts.

Posts of accounts elsewhere reach Tokuly only for the people who follow them,
and only:

- signed by their author (`attributedTo` is the signer, the object lives on the
  signer's server), public or unlisted, and not replies; a post is its author's
  object ID, so another account cannot take an ID first;
- while someone here has a follow of that account that its server accepted;
  once nobody follows it, its posts go;
- as text: the HTML (a bounded prefix) is parsed as a browser parses it
  (`html5ever` through `scraper`, `tokuly_federation::html`) and read into
  paragraphs, line breaks and `http(s)` links; scripts, styles, every other
  element and every attribute but a link's `href` are dropped, entities decoded
  once, the text capped. Links say where they go: a label that reads like
  another site's address becomes the real one, and a link off the author's
  server, or to an internationalised name, is followed by its host as it is
  spelt (`xn--…`). Its original, linked from it, must be on the author's
  server. Its own custom emoji are drawn where the text names them, their
  pictures through the image proxy;
- with a few of its attachments (pictures, videos and recordings by their media
  type, in the post's order, any `https` host the egress guard admits), their
  descriptions cleaned like display names. More, or other kinds, stay on the
  original: the post says it has some.

Pictures and avatars of accounts elsewhere never reach clients from the other
server: clients get a URL of this server's image proxy (the media domain's
`link_preview::image_proxy`, signed per URL), which fetches through the egress
guard, takes only what the `image` crate recognises as a picture by its bytes,
within size and pixel caps, re-encodes it (EXIF goes) and caches it. Videos and
recordings are streamed by this server (the media domain's `remote_av`, signed
per URL): fetched through the egress guard with the viewer's byte range, served
only when their first bytes are a video or audio container of the kind named,
bounded in size; they are not copied or transcoded, so nobody elsewhere can make
this server transcode by posting ([media](media.md)). The original
addresses stay in the rows of the post or actor and go with them.

Posts are the notes domain's to keep (`tokuly_notes::remote`, handed over through
a bridge in the same transaction), shown in the followers' following timelines
(not among friends' notes), marked as remote and read-only, under the readers'
muted words, never to a reader who is a minor today, and kept for
`TOKULY_NOTES_REMOTE_RETENTION_DAYS` after they arrived. Anyone signed in can
report one (`SUBJECT_TYPE_NOTE`, no owner); a moderator's takedown hides it for
good. The author's `Update` replaces it (or, when it is not public
any more, removes it), its `Delete` removes it, the account's `Delete` removes all of
them.

Of an account elsewhere, a lookup (WebFinger on the address's host through
`webfinger-rs`, then its actor) keeps what its actor says, its profile text as
plain text, its avatar and header (through the proxy), a bounded number of
profile fields (plain text), the custom emoji its name, text and fields use, and
whether it is automated.

## Reporting an account elsewhere

Anyone signed in can report an account elsewhere that this server knows
(`SUBJECT_TYPE_REMOTE_ACCOUNT`, by an ID of its own here, owned by nobody)
through the same path as every report (engagement, then the admin domain's
cases). A moderator's removal (`admin.content.removed`) suspends it here:
follows both ways and its posts go at once, what it sends is acknowledged and
dropped before anything is fetched for it, and it cannot be looked up,
followed or reported. Nothing is sent to its server.

The reporter of an account elsewhere, or of one of its posts, may also ask for
that server to be told (`forward_to_remote`, like Mastodon's "forward to the
remote server"): this server sends it a `Flag` of its own (its instance actor,
never the reporter) naming the account (and the post) with what the reporter
wrote, once per report, while the server federates and the account is not
suspended here.

## Likes, boosts, replies and mentions

What accounts elsewhere do to a note of ours (`Like`, `Announce`, a public
reply) or to an account here (a public mention, a few accounts a post) is kept
by this domain (`federation_interactions`; one like and one boost per account
and note) only while the note is published to other servers (for a mention:
while the account federates, never a minor's, never a suspended one's) and
neither side blocked the other. `Undo` and `Delete` take it back, so does an
`Update` that makes a reply or mention non-public; deleting the note, or
the account elsewhere going, drops it.

- The note's like, boost and reply counts show them, added to its own: the notes
  domain keeps the numbers this domain hands over
  (`tokuly_notes::remote::set_counts`), set rather than added, so repeats and
  late Undos agree. Who liked or boosted it elsewhere is not listed.
- Its author, or the account mentioned, is told (`note.remote_*`; likes and
  boosts of one note gather into one), except when they hide the server, when the
  server is silenced and they do not follow the account, or when a reply or
  mention holds one of their muted words. A reply or mention is not shown here,
  only quoted in the notification (a content warning is quoted instead of the
  text) and linked on its server. Deleted or narrowed there, its notifications
  go; edited there, they quote it as it reads now, never older than what they
  quote.
- Each one kept counts towards the account's cap of posts.

## Servers

Staff (moderators) decide about a whole server, with a reason; every decision is
kept (`federation_instance_actions`) and listed with who made it
(`FederationAdminService`). A decision about a server holds for its subdomains
and for its name with a trailing dot too (the strictest one counts), down to just
below its ICANN suffix in the Public Suffix List (`psl`): a decision about
`b.co.jp` never reaches the rest of `co.jp`, and an ICANN suffix itself cannot be
decided about (`PUBLIC_SUFFIX`). The list's private entries are services handing
out names: a decision about `ngrok-free.app` covers every name under it, one
about `alice.github.io` never `bob.github.io`.

- **silence**: its posts and its accounts' interactions reach only people who
  follow its accounts;
- **limit**: that, and no new follows either way;
- **suspend**: what it sends is acknowledged and dropped before anything is
  fetched for it; nothing is fetched from it or sent to it (not even a
  withdrawal); follows both ways, its accounts' posts and their interactions with
  our notes go at once. Lifting it brings none of that back.

Anyone can hide a server for themselves, matched the same way (its subdomains
too, never an ICANN suffix): its accounts' posts leave their following timeline
(they still follow the accounts) and its interactions are not announced to them.
Showing a server again lifts the hiding of the domains it is under too.

## Blocks

- An account here blocks one elsewhere (from its profile, or when removing it as
  a follower): each stops following the other (`Reject`, `Undo`), its follows are
  refused and its posts stop arriving.
- An account elsewhere blocks one here (`Block`): each stops following the other,
  and no follow goes either way until it lifts the block (`Undo(Block)`).

## Signatures

Built and checked with `actpub-httpsig`; CI runs the published test values of
draft-cavage-http-signatures-12 (Appendix C) and RFC 9421 (Appendix B.2.6,
Ed25519; `Content-Digest` of B.2).

- Every request to another server is signed (draft-cavage HTTP Signatures,
  RSA-SHA256, 2048-bit keys, covering the request line, host, date and the body's
  SHA-256 digest): deliveries with the account's key, fetches with the server's
  own key (`/ap/actor`).
- Private keys are made per account on opt-in, stored only sealed with the server
  secret (`tokuly rekey` reseals them) and can be replaced by their owner
  (`RotateFederationKey`; the followers' servers get the new key).
- An activity posted to an inbox is believed only with a signature that covers
  request line, host, date and digest (RFC 9421: method, target URI made from
  this server's own address, and `Content-Digest`), a signed time within an hour
  of now (a cavage `created` parameter is not signed and does not count; RFC 9421
  must carry its signed `created`), a digest that matches the body, a `Host` that
  is this server, and a key whose owner is the activity's actor and lives on the
  actor's server. A failing cached key is fetched again once (rotation on the
  other side).
- A signed request is taken once: its key and what it signed (inbox, date,
  digest) are remembered for as long as its date can be accepted, and a repeat is
  refused.

## Requests to other servers

Every URL comes from outside, so every request (WebFinger lookups, key and actor
fetches, deliveries) goes through the egress guard (`tokuly_core::egress`):
`https` only on default ports, no redirects, no proxy, and never an address
outside the public internet, checked on the URL, at connection time on what the
name resolves to, and on the peer that answered. A remote actor's inboxes must be
on its own host. Answers are read up to a size cap. Of a remote actor only the
username (ASCII letters, digits, `_ . -`, bounded), a display name (control,
format, private-use and unassigned characters dropped, combining marks and
character length bounded, empty when nothing is left to see), its inboxes,
profile URL and key are kept; actors that follow nobody here, are followed by
nobody here and have no like, boost, reply or mention kept here go after a week.
`TOKULY_FEDERATION_ALLOW_LOOPBACK` (development and tests only, refused in
production) admits loopback addresses; private ranges stay refused.

## NodeInfo

`/.well-known/nodeinfo` and `/nodeinfo/2.1` (built with `actpub-nodeinfo`) say
only what federation shows anyway: the software and its version, ActivityPub,
closed registrations, how many accounts federate and how many notes they
published. No activity figures, nothing of accounts that do not federate; 404
while the server does not federate.

## Abuse limits

Values are settings or constants in the crate; the rules:

- Inboxes: activities are size-capped; each address and each remote server has a
  per-minute budget (the server's is `TOKULY_FEDERATION_INBOX_PER_HOST_PER_MINUTE`,
  counted once the signature holds); fetches to one server are limited per
  requesting address (an IPv6 /64 counts as one) and over all of them, so nobody
  can use up another sender's share and nobody with many addresses can make this
  server hammer a third one. Reads of documents are limited per address.
- Followers elsewhere: at most `TOKULY_FEDERATION_MAX_FOLLOWERS` per account
  (follows beyond are rejected). The owner can remove a follower or block it; its
  server is told. Following elsewhere: at most `TOKULY_FEDERATION_MAX_FOLLOWING`
  per account, with lookups, follows, unfollows and blocks rate-limited.
- Posts coming in: per account elsewhere at most
  `TOKULY_FEDERATION_POSTS_PER_ACTOR_PER_MINUTE` and `_PER_DAY` stored posts and
  edits (a repeat delivery or an edit of a post never taken does not count),
  apart from its server's inbox share; more are acknowledged, dropped and counted
  (`tokuly.federation.posts_dropped`). Deletions are never capped.
- Owners: changes of the setting, key rotations, and servers hidden or shown are
  rate-limited and the hidden list is bounded. Staff decisions about servers are
  rate-limited per moderator.
- Deliveries: retried with a growing delay up to `TOKULY_FEDERATION_MAX_ATTEMPTS`;
  any 4xx but 408 and 429 ends them. A withdrawn note's text leaves the delivery
  log at once (its unsent deliveries are cancelled); the log keeps a week.

Understood from other servers: `Follow` (accepted at once, but not from a limited
server) and its `Undo`; `Accept` and `Reject` of a follow sent from here;
`Create`, `Update` and `Delete` of posts, replies and mentions; `Like` and
`Announce` of our notes and their `Undo`; `Block` and its `Undo`; `Delete` of the
actor itself. Everything else is acknowledged and ignored.

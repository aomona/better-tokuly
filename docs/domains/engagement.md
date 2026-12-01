# engagement — コメント・リアクション・通報

Crate `tokuly-engagement`, migration `1100_engagement.sql`, API `tokuly.engagement.v1` (`CommentService`,
`CommentModerationService`, `ReactionService`, `BookmarkService`, `EngagementService`, `ReportService`), realtime
`EngagementEvent`. Depends on `identity`, `media` (comment images), `stamp` (comment stamps), `social` (blocks) and
`emoji` (custom emoji reactions).

Engagement knows no content. Comments, reactions, bookmarks, shares and reports attach to a
`tokuly.common.v1.SubjectRef` and are authorized through `core.subjects`: a domain that registers a resolver for its
`SubjectType` gets all of them.

## Behaviour

**Comments.** Threads with one level of replies; text with mentions, an optional stamp or image; edit, delete (author
or subject owner), pin (owner), creator heart, like/dislike, sort top/new. Each subject owner can hold comments for
review and set blocked words; held comments notify their audience once, when approved. A comment can be written as a
channel identity (see [Channel identities](#registrations)); it never reveals its account: `Author.user` is unset
for everyone but the author, and its notifications carry no actor. The same comment (text and stamp) cannot be
posted twice in a row on one subject. A comment holds its image as `engagement:comment:<id>`.

**Visibility.** On top of the owning domain's resolver, a subject is hidden from anyone in a block (either
direction) with its owner, except for reports. Blocks hide everything either of the two wrote on the other's subjects
(`HIDDEN`, reason `BLOCKED_COMMENTER`) and remove it from the owner's review queue; unblocking restores nothing, the
owner can approve. Hidden and held comments never appear on a realtime topic.

**Reactions.** A reaction is a like, a dislike or an emoji: Unicode or a custom emoji of the emoji domain, stored
as its lowercase shortcode (`:neko:`). One person holds one reaction on content made for an audience (videos,
notes, live streams, questions…; every count is people) and several distinct emoji on group conversation
(community threads, replies, events, plans; configured by `TOKULY_ENGAGEMENT_MULTI_REACTION_TYPES`); a like and a
dislike replace each other; comments take a like or a dislike. A subject carries a capped number of distinct emoji,
and once full only emoji already on it can be added (the summary then lists all of them). Limits hold under
concurrent requests.

**Custom emoji** are checked against the emoji catalogue when added: unknown, pending, rejected or disabled →
`EMOJI_UNAVAILABLE`; `sensitive` → `SENSITIVE_EMOJI_NOT_ALLOWED` unless the subject's owner allows them (default
off; content owned by nobody never takes them); `CUSTOM_EMOJI_NOT_ALLOWED` when the owner turned custom emoji off
(`ReactionService.UpdateReactionSettings`). An emoji that leaves the catalogue or is renamed keeps its reactions
under the old shortcode: they count and can be taken back, not added again, and come back with
`ReactionEmoji.available = false`. Stored reactions are reported to `tokuly_emoji::catalog::record_use`.

**Who reacted** (`ListReactions`): emoji are public to everyone who sees the subject, likes to the owner, dislikes
to nobody; people in a block with the caller and people the caller muted are left out (mutes are mirrored from
`social.friend.prefs_changed` and `notify.mute.changed`).

**Reports.** A report names a reason category and text against any subject and feeds the
[admin](admin.md) queue. A user's unanswered report blocks a repeat on the same subject
(`ALREADY_REPORTED`) until it is superseded. Whoever had a comment in front of them — it is or was in public view,
or they own the subject — can report it after it was hidden, after a block, edited or deleted; a comment written
after a block began never reached the other side and is not theirs to report. What an edit replaced and what a
deletion removed are kept for 30 days and go to moderators only (`reported_content`); a takedown, the purge of the
subject and the erasure of the author forget them at once. Reports can ask for an account or post on another server
to be reported there too (`forward_to_remote`, honoured by federation).

**Counters** are exact by construction: they move in the transaction that changes what they count. `comment_count`
counts published top-level comments plus their published replies (hiding a thread subtracts its replies).

**Share tracking.** A repeat by the same user or guest address with the same target within an hour is not
counted. A guest's key is an HMAC (key derived from `TOKULY_SECRET`) of their address (of the /64 for IPv6); the
address is never stored.

**Notifications go to one place.** One person gets at most one notification per comment (reply before mention
before comment). Nobody is notified about their own action, across a block, or as the owner of content that belongs
to nobody.

## For other domains

**Own a subject type: register a `SubjectResolver`** (`tokuly_core::subject`):

- `resolve(id, viewer)` is asked on every request. It decides who sees the subject (`None` = not found), who owns it
  (`owner_id`; the nil UUID = nobody, e.g. official content: no notifications, no moderation rights), the `title`,
  `path` and `image_url` used in notifications, reports and list previews, and `interactions_enabled` (when false,
  comments and reactions are refused with `COMMENTS_DISABLED` / `INTERACTIONS_DISABLED` and existing comments are
  listed for the owner only; bookmarks, shares and reports do not depend on it). `id` may be a UUID or a short ID;
  engagement stores the UUID you return.
- `resolve_for_report(id, viewer)` (optional, defaults to `resolve`) is what `CreateReport` asks instead. A domain
  whose content can be withdrawn after it reached someone (an unsent chat message) answers here with what the viewer
  received, so a withdrawal does not prevent the report. Its `title` (e.g. every version of an edited message) goes to
  moderators only as `reported_content`; the reporter's copy shows what `resolve` answers now, or a generic label.
- `counter_changed(id, counter, delta)` is called after the change committed (best effort, never retried: a hint for
  denormalized copies; the exact numbers are `EngagementService.GetEngagement`). Counters: `comment_count`,
  `like_count`, `dislike_count`, `reaction_count` (all emoji together), `bookmark_count`, `share_count`.
- When you delete a subject for good, say so in the same transaction with
  `tokuly_core::outbound::subject_deleted(tx, subject_type, id)` (`subjects_deleted` for many) so engagement purges
  what it kept; not when the subject is only hidden, and not while `resolve_for_report` still answers for it. Until
  then lists show the subject as unavailable. What goes by a database cascade sends no event; such saves stay
  unavailable.

Server wiring:

```rust
let engagement = Engagement::new(core.clone(), identity.clone(), cfg.engagement)?;  // after the content domains, so their resolvers win; also in gateway processes (the topic guard)
engagement.set_channel_directory(Arc::new(video_channels));                          // optional
let router = engagement.register(router);
engagement.spawn_workers();                                                          // worker processes
```

`Engagement::resolve_reported_subject(staff_id, subject_type, subject_id)` resolves a reported subject the way its
reporters can still see it (a video made private, a comment hidden after the report); `None` when nobody reported
it, it resolves for none of its reporters, or the staff member is its owner or a reporter. It feeds the admin case
view only (the `ReportedSubjects` bridge in `crates/server/src/bridges.rs`); nothing else may show its answer.

## Events

Payload structs are in `tokuly_engagement::events`; all are written in the transaction of the change.
`subject_type` is `tokuly.common.v1.SubjectType` as its number.

Emitted:

- `engagement.report.created` — a user reported a subject; actor: the reporter. `subject_owner_id` is null for
  content that belongs to nobody; `reported_content` is for moderators only. Consumed by admin, and by federation
  for `forward_to_remote`.
- `engagement.comment.published` — a comment entered public view (written and not held, or approved). Actor: the
  author, or the owner who approved.
- `engagement.comment.edited` — the author changed the text, whatever its status (an edit that holds it again emits
  `engagement.comment.hidden` first). Carries the new text for notify to update inbox entries, queued pushes and
  mentions; internal consumers only, never webhooks. `edited_at` orders two edits.
- `engagement.comment.hidden` — a comment left public view or the review queue without being deleted: hidden by the
  owner, by a block, or held again by an edit; its replies leave with it. Carries `visible_to` (who besides the
  author may still see it) and `changed_at`. Notify withdraws inbox entries about it and its replies.
- `engagement.comment.deleted` — deleted by its author, the owner, moderation, or because its only content was an
  upload deleted by force. Not emitted for replies that go with a thread, nor for comments purged with their subject
  or author.
- `engagement.reaction.changed` — one event per reaction that came or went; a replacement carries both sides
  (`previous_kind`, `previous_emoji`). `subject_owner_id` is null when a reaction was removed from a subject that no
  longer resolves.
- `engagement.bookmark.changed` — saved or removed from everything saved; moves between collections emit nothing.
- `engagement.share.recorded` — a share was recorded; `user_id` is null for guests.

Consumed (durable consumer `engagement`, `Engagement::handle_event`; every handler idempotent):

- `admin.content.removed` — a comment is deleted with its replies; any other subject type is purged (comments with
  uploads and likes, reactions, bookmarks, share counts, counters). Open reports about the subject become
  `ACTION_TAKEN` and the kept comment texts are forgotten.
- `subject.deleted` — everything kept about the subject is purged and its realtime topic closed. Reports are **not**
  answered: a deletion by the owner is no moderation decision. Ignored for `SUBJECT_TYPE_COMMENT`.
- `admin.report.resolved` — the named reports become `ACTION_TAKEN` / `NO_ACTION`.
- `identity.user.deleted` — erases the user's comments (threads with replies), reactions, bookmarks, collections,
  reports they filed, screening rules, comment blocks, mentions and kept texts; purges everything on subjects they
  owned. Reports about them stay without the owner reference. Counters of other people's subjects follow.
- `social.user.blocked` — hides what either wrote on the other's subjects (see Behaviour); a late event after the
  block was lifted changes nothing.
- `social.friend.prefs_changed`, `notify.mute.changed` — mirrored into `engagement_mutes` by the event's time, so
  out-of-order or repeated delivery ends in the latest state.
- `media.asset.deleted` — a comment with text loses the image; a comment that was only the image is deleted.

## Realtime

`EngagementEvent` on topic `subject:<type number>:<subject uuid>` (`SubjectKey::topic`). The `subject` topic kind
is guarded: only viewers for whom the subject resolves, and who are not in a block with its owner, may subscribe. A
block, an unfriending, a narrowed note audience and a removal from a community re-check the affected people's
subscriptions; `subject.deleted` closes the topic; other visibility changes are caught by the gateway's periodic
re-check.

| Event | When |
|---|---|
| `comment_added` | a comment entered public view |
| `comment_updated` | a public comment was edited, hearted or lost its image; a thread's reply count changed |
| `comment_removed` | a comment left public view (deleted, hidden, held again); `removed_count` includes replies |
| `comment_pinned` | the subject's pin moved |
| `counters_changed` | any counter changed: full totals, pushed at once when nothing was pushed in the last second, otherwise once when that second is over |
| `reaction_added` | someone added a like or emoji, for an animation (who is not said); rate-limited per subject, extra ones are only counted |

`comment_added` / `comment_updated` carry the comment without viewer state; when its author has any block in place
it is left out and clients fetch it with `GetComment`, which refuses the blocked ones. To one user:
`review_queue_changed { held_count }` to a subject owner whenever the number of comments awaiting review changes.

## Notifications

Inbox + push, `subject` set to the subject, `data` carries the comment and the version (`edited_at`) it quotes.

| Kind | To | When |
|---|---|---|
| `engagement.comment` | subject owner | a top-level comment entered public view (actor: the commenter, none for a channel identity); or a comment awaits review (no actor, not for blocked commenters) |
| `engagement.reply` | author of the thread; author of the reply answered | a reply entered public view |
| `engagement.mention` | `@mentioned` users who can see the subject | the comment entered public view, or an edit added the mention; once a day per comment and user |
| `engagement.heart` | comment author | the owner hearted the comment; no actor; once a day per comment |
| `engagement.like` | subject owner (comment: its author) | someone liked or reacted with an emoji; grouped per subject naming the newest person and how many others (left out: people in a block with the owner, people the owner muted); once a day per user and subject; never for dislikes |

## Background work

`Engagement::spawn_workers`: the durable consumer (a long `ack_wait`, since account erasure and purges of busy
subjects take a while) and an hourly purge of removed-comment texts 30 days after the edit or deletion
(`Engagement::purge_removed_comment_texts`).

## Registrations

- Subject resolver for `SUBJECT_TYPE_COMMENT` (owner = the author, path `<subject path>?comment=<id>`,
  interactions while published) so comments can be liked and reported.
- Subject resolver for `SUBJECT_TYPE_USER`, only if no other domain registered one before `Engagement::new` ran
  (any non-erased account by UUID or handle, path `/u/<handle>`, interactions disabled), so accounts can be
  reported; a domain that registers users later replaces it.
- Realtime topic guard for the topic kind `subject`.
- Data exporter `engagement` (comments, kept texts, reactions and their settings, collections, reports, screening
  rules, blocks).
- Analytics events `engagement.comment`, `engagement.reaction`, `engagement.share` (the only per-share record),
  `engagement.report`.
- `ChannelDirectory` (`tokuly_engagement::ChannelDirectory`: `owned_channel`, `summaries`), set by the server from
  the video domain. Without one, `CreateComment` with a `channel_id` fails with `CHANNEL_NOT_FOUND`.

## Settings

`TOKULY_ENGAGEMENT_*`: comment and report limits, report repeat window, bookmark collection and size caps, the
emoji-per-subject and emoji-per-person caps, and the subject types that take several emoji per person. Keys and
defaults are in `tokuly.example.toml`.

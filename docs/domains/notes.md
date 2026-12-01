# notes — notes, stories (記憶)

Crate `tokuly-notes`, migrations `0700`–`0707`, API `tokuly.notes.v1` (`NoteService`, `NoteDraftService`,
`NoteMuteService`, `NoteListService`, `AntennaService`, `NoteChannelService`, `ClipService`, `StoryService`; realtime
`NotesEvent`). Depends on `identity`, `social`, `stamp`, `media` and `emoji`.

Notes are short posts (「今何してる?」); stories are 「記憶」: a title plus 1–10 photos or videos that the owner's
friends see for a day and that stay in the owner's archive afterwards.

## Behaviour

Posts and stories:

- Notes grow to a few thousand characters with server-parsed markup (`tokuly_notes::markup`, pure: bold, italic,
  strike, code, quotes, links, mentions, hashtags, custom emoji, a safe subset of animated effects). The server
  returns the parsed tree as `Note.body`; clients render it and never parse text. Images with alt text, or one
  video, an optional stamp, place tag, poll and content warning.
- Replies (threads), likes, renotes, quote notes, edits within a window with readable history, delete and redraft,
  server drafts and scheduled notes, pinned notes, per-author analytics, a first-use rules agreement (raising
  `RULES_VERSION` in `tokuly_notes::rules` asks everyone to agree again before their next note).
- Polls: votes are final and private, never shown to anyone including the author. Counts show per
  `results_visibility` and never move when a voter's account is deleted.
- Stories: a title and items, visible to friends (or a chosen subset, close friends) while live, then the owner's
  archive by day; viewer list, reactions (replies are DMs), highlights on the profile.
- Timelines: friends, following, global, per user, per hashtag, mentions, lists, antennas, channels, clips. Trends
  (hashtags and notes, per language) count each person once, by their latest use, halved over time; accounts too young
  count for nothing, same-day new accounts count as one person, suspended accounts and the author's own reactions do
  not count.
- Muting (`NoteMuteService`: words, conversations, renotes of a person) plus social's follow mutes apply to home,
  following, global, hashtag, list, antenna and channel timelines and trending notes — not to profiles, threads,
  mentions or a note opened directly.

Who may see what (every read goes through `tokuly_notes::visibility`, `sees_note` / `sees_story`; one implementation;
audiences are `tokuly_social::graph::ContentAudience`):

- The author always sees their own. Public: everyone, but a locked author's public notes only reach their followers
  and friends. Followers, friends, close friends, a circle, or named people (direct): exactly that audience; a note
  to a circle shows to non-members as followers-only, so members never learn about the circle. Private: nobody else.
- A reply is never shown more widely than the note it answers: it takes the narrower of the two; an answer to a close
  friends, circle or direct note becomes a direct note to its author (and the people it named); an answer to a private
  note is private. A reply narrower than public is also visible to the author answered.
- Stories: the owner; friends while live or while in a highlight; a close-friends story only the chosen friends.
- Nobody sees anything across a block, and nobody sees content of a suspended or deleted account. Ties and blocks are
  read on every request, so an unfollow, unfriend or block applies at once.

Listed notes:

- A note is `listed` when everyone may see it: public and its author not locked. Only listed notes are in search,
  hashtag counts and trends, the global timeline, quotable, and renotable by people other than the author. A renote
  never shows the note to anyone outside its audience. A lock or unlock applies at once.
- Other servers get listed notes only (`tokuly_notes::listed`, through a server bridge to the federation domain,
  as an anonymous viewer sees them); federation follows the events below to withdraw what stops being listed
  ([federation-security.md](federation-security.md)).
- Posts from other servers arrive the other way through `tokuly_notes::remote` (a server bridge): kept apart from
  notes, shown read-only only in their readers' following timelines (the people who follow their authors there),
  never to a reader who is a minor, with pictures and avatars through media's image proxy and videos through its
  `remote_av`, never from the other server. They go when nobody reads their author and after a retention period
  (a taken-down post stays, emptied, so it is never taken again). Likes, boosts and replies elsewhere are handed
  over as counts and added to the counters; the likers and renoters lists show people here only.

Lists, antennas, channels, clips:

- Lists (`NoteListService`): named sets of accounts with a timeline of their own, under the same visibility and mute
  rules. The owner always sees a list; anyone else only when it is public, its owner is in good standing and no
  block hides it, otherwise `LIST_NOT_FOUND`. Nobody is added across a block; on a public list locked accounts are
  only allowed when the owner follows them or is their friend (`MEMBER_NOT_ALLOWED`). Making a list private drops its
  followers.
- Antennas: saved searches that collect new notes into a timeline only the owner sees. Sources everyone (needs
  keywords), following, a list, chosen users. A note matches when every word of one keyword group appears in its text
  or content warning (NFKC, lowercased) and no excluded word does. Only notes the owner may see are collected, and
  the timeline shows only those they still may see.
- Channels: a topic timeline anyone can post into (channel notes are public; a reply stays in the channel of the note
  it answers). Channel notes stay out of home, following and global timelines unless the reader follows the channel.
  The owner edits, archives and names moderators; moderators edit, pin and take notes out of the channel (the note
  stays on its author's profile). A channel of a suspended or deleted owner, or of an owner in a block with the
  caller, reads as gone (`CHANNEL_NOT_FOUND`). Archived channels take no new notes and leave search. A block ends a
  moderator's seat.
- Clips: a named, public or private collection of notes. Everything a reader gets from a clip is computed from the
  notes that reader may see, so a clip never confirms a note hidden from them. A note goes into a clip only if the
  clipper may see it.
- Account deletion deletes the account's lists, antennas, clips and channels; it leaves other people's lists, list
  follows and antennas. Notes others posted in a deleted channel stay, outside any channel.

## For other domains

Rust entry points (bridges and tools, not for general use):

- `Notes::post_note(&self, author, text) -> AppResult<Uuid>` — posts a note for the demo simulator, recording the
  author's agreement to the rules and skipping the posting rate limits.
- `tokuly_notes::listed` — `Notes::listed_note`, `listed_notes_by`, `listed_note_count`: listed notes as an anonymous
  viewer sees them (for federation).
- `tokuly_notes::remote` — `add_reader`, `remove_reader`, `forget_author`, `store`, `delete`, `set_counts`, `origin`,
  `mutes_words`: posts from other servers (called by federation's bridge, in its own transaction).
- Worker entry points, public for tools and tests: `handle_event`, `refresh_trends`, `expire_stories`,
  `resolve_link_preview`, `close_polls`, `publish_due_drafts`, `match_antennas`, `notify_post`, `purge_remote`.

Other domains' APIs this one uses: `tokuly_media::assets` (holders `notes:note:<id>`, `notes:story:<id>`,
`notes:draft:<id>`; purposes `NOTE_IMAGE`, `NOTE_VIDEO`, `STORY`) and `link_preview`; `tokuly_stamp::{ensure_usable,
record_send, stamp_refs}`; `tokuly_social::graph` (audiences, locked, follows, mutes, blocks, `record_interaction`);
`tokuly_identity::settings::privacy_of` and summaries.

## Events

Payload structs live in `tokuly_notes::events`; written in the transaction that makes the change.

Emitted:

- `notes.note.created` — a note, reply or quote note was posted.
- `notes.note.deleted` — gone for good; `reason` is `author`, `moderation`, `account_deleted` or `media_deleted`.
- `notes.note.edited` — the author changed a note's words within the edit window. Audience and media do not change.
- `notes.note.visibility_changed` — the author changed who may see a note, or locked or unlocked their account
  (once per public note whose reach changed). The withdrawal event, below.
- `notes.story.created`, `notes.story.deleted` (same reasons; not for an expiry), `notes.story.expired` (exactly once,
  shortly after the story's day ends: it left the tray and is archive-only).
- `subject.deleted` — shared event ([`docs/develop/backend/cross-domain.md`](../develop/backend/cross-domain.md)) for a
  note or story deleted for good, in the same transaction; not for an expiry or a narrowed audience.

Likes, renotes and views emit no event; they are analytics.

The withdrawal event (`notes.note.visibility_changed`) tells consumers (feed, notify) who lost access:

- `visibility` is the audience now in effect (a public note of a locked author reads followers).
- `visible_to` is who besides the author may still see the note: `null` = everyone, `[]` = nobody, otherwise the
  audience (plus the author answered, for a reply narrower than public, minus people in a block with the author).
  Anyone shown the note earlier who is not listed lost access.
- At most `tokuly_core::events::MAX_VISIBLE_TO` people are named. A longer audience, and every lock change, names only
  the people this domain told about the note or who reacted to it; if that is still too long, nobody (`[]`): too much
  is withdrawn rather than too little.
- `changed_at` orders two changes of one note, not the event's time.
- Never forward this event to webhooks or outside parties: `visible_to` is the author's friend list.

Consumed by durable consumer `notes` (`Notes::handle_event`), every handler idempotent:

- `identity.user.deleted` — deletes the user's notes and stories with everything on them (uploads released, search
  documents removed, hashtag counts corrected, delete events with reason `account_deleted`), their likes, renotes,
  views, reactions and highlights, and removes them from other people's mentions, delivery records, close-friends
  audiences and remote-post readers. Replies others wrote stay and show what they answered as unavailable.
- `admin.content.removed` — `SUBJECT_TYPE_NOTE` / `SUBJECT_TYPE_STORY`: deleted as the author would (reason
  `moderation`, actor the moderator); a post from another server is hidden for good and emptied. Nobody is notified
  here: admin tells the owner.
- `media.asset.deleted` — safety net for forced deletions: the upload leaves every note and story showing it; a note
  left with nothing and a story left without items are deleted (`media_deleted`).
- `social.follow.settings_changed` — re-reads whether the account is locked and re-lists its public notes (search,
  hashtag counts, global timeline), one `visibility_changed` per note that changed.
- `social.user.blocked` — removes the one standing grant between the two (the chosen friends of a close-friends story);
  every read already asks social who is blocked.

## Realtime

`NotesEvent`. Topic `subject:3:<note_id>` (`SUBJECT_TYPE_NOTE`; the topic kind `subject` and its guard belong to
`engagement`, which lets a client subscribe only to a note it can see at that moment):

- `counters_changed` — likes, renotes, replies, quotes or public clips changed (views alone do not push).
- `note_deleted_id`, `note_edited` (read again), `link_preview_resolved` (to the topic only when the note is listed;
  always to the author).
- `poll_updated` — someone voted (coalesced) or the poll closed. Carries whether it closed and, only when everyone may
  see results, the voter count; clients read the note again.

User-scoped: `story_posted` (to everyone the story is shown to, as they will see it), `story_deleted` (the same people
if still live; always the owner), `story_viewed` and `story_reaction` (to the owner).

## Notifications

Category `notes`; the actor is the other user, so per-friend mutes apply. Only people who may see the note are
notified, each at most once per note (reply, then quote, then mention). Replies and mentions are not announced to
someone who muted the conversation; an edit announces only people mentioned for the first time.

| Kind | Recipient | Notes |
|---|---|---|
| `notes.like` | note author | Collapsed per note; unlike and like again within a day is announced once. |
| `notes.renote` | note author | Same. |
| `notes.reply` | author answered | Body is the reply's text. |
| `notes.quote` | author quoted | |
| `notes.mention` | each mentioned user | People in a block with the author are not mentioned. |
| `notes.direct` | each person a direct note names | Only people whose `direct_messages_from` accepts the author can be named (`DIRECT_NOT_ALLOWED`); not repeated when the audience changes later. |
| `notes.post` | followers who ask for post notifications and may see the note | Top-level notes only, from the `notes.post_notify` job; not to people already told. |
| `notes.poll_ended` | voters who may still see the note, and the author | Once per poll. |
| `notes.schedule_failed` | author of a scheduled draft that could not be posted | `data = { draft_id, reason }`; path `/notes/drafts`. |
| `notes.story_reaction` | story owner | Collapsed per story and person; a changed emoji replaces the earlier one. |
| `notes.list_added` | person added to a public list | Once per person and list a day, capped per owner. |
| `notes.antenna` | antenna owner, when on | Collapsed per antenna and rate-limited. |
| `notes.channel_removed` | author of a note a moderator took out | Not for one's own note. |
| `notes.channel_moderator` | the new moderator | |

Activity entries: `note.posted` (audience follows the note's: public if listed, friends for a friends or followers
note and for a locked author's public note, private otherwise), `note.replied`, `story.posted` (friends; private for a
close-friends story, since the feed cannot know who was chosen).

Search documents: `note` (while listed; replies included), `hashtag` (while at least one listed note carries it; the
trends worker re-sends documents whose count moved), `note_channel` (public while not archived).

Paths: `/notes/<note_id>`, `/notes/tags/<tag>`, `/stories/<story_id>`, `/notes/lists/<id>`, `/notes/antennas/<id>`,
`/notes/channels/<id>`.

## Background work

`Notes::spawn_workers` starts the event consumer and:

- job `notes.link_preview` — fetches the preview of a note's first link and pushes `link_preview_resolved`;
- job `notes.post_notify` — `notes.post` notifications in batches;
- job `notes.antenna_match` — queued once per new note, idempotent; cost does not grow with the number of antennas;
- story expiry — marks stories past their day as archived and emits `notes.story.expired` once each; visibility never
  depends on this pass;
- trends — recomputes `hashtag_trends` and `note_trends`, safe in several processes (advisory lock);
- polls and schedule — closes ended polls and tells voters once; publishes each due draft as its author exactly once,
  keeping the reason on the draft when posting fails;
- an hourly pass that purges posts from other servers past their retention.

## Registrations

- Subjects `SUBJECT_TYPE_NOTE` (interactions on: likes and replies are native, the generic domains add reactions,
  bookmarks, shares and reports) and `SUBJECT_TYPE_STORY` (interactions off, reportable), visibility-aware. For
  reports they also resolve what reached the reporter before it was hidden from them (made private, blocked, expired
  story): a public note, a note they were told about (kept in `note_recipients`), liked or renoted, a story they
  watched. Posts from other servers resolve as notes with no owner and interactions off, until taken down.
- `ProfileExtension`: `ProfileStats.note_count` with the owner's notes the viewer may see.
- Exporter `notes`: rules agreement, notes, likes, renotes, notes announced to the user, stories, views, highlights,
  lists, list follows, antennas, channels, channel follows, clips.
- Analytics `note.post`, `note.like`, `note.renote`, `note.view` (one per viewer per window), `story.post`,
  `story.view`.

## Settings

Groups: story lifetime, posting rates, view window, trends (interval, window, minimum authors, account-age guards),
story expiry and schedule intervals, retention of posts from other servers; keys and defaults are in
`tokuly.example.toml`.

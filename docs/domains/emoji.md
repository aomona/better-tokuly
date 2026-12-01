# emoji — カスタム絵文字

Crate `tokuly-emoji`, migration `1700_emoji.sql`, API `tokuly.emoji.v1` (`EmojiService`, `EmojiSubmissionService`,
`EmojiAdminService`), realtime `EmojiEvent`. Depends on `identity` and `media`.

Custom emoji are small images with a `:shortcode:`, modelled on Misskey's: a unique name (`a-z0-9_`, case-insensitive),
a picture from a media upload (still or animated), a category from a managed list, aliases for search, a licence
note, an author, and the flags `sensitive` and `local_only`. They work in text, display names and reactions
everywhere.

## Behaviour

- **States.** A submission is PENDING until a moderator approves it (APPROVED, in the catalogue) or rejects it
  (REJECTED; the author can change and submit again). Trusted submitters and moderators skip review. A moderator can
  DISABLE an approved emoji and ENABLE it again; a takedown disables it too. A name is held by every emoji that is not
  REJECTED. Everything in `EmojiAdminService` needs the `moderator` role.
- **Catalogue and versions.** The catalogue is the set of APPROVED emoji plus the category list. Its version grows by
  one with every change, taken as the last step of the change's transaction, so versions are handed out in commit
  order. Clients keep a copy: `GetCatalog` once, then `GetCatalogChanges(since_version)` when topic `emoji:catalog`
  announces a newer version or the app starts, keyed by emoji **ID** so a rename keeps it. Removals are remembered for
  a retention and then forgotten, which raises a floor version; a client below the floor, above the current version
  (another database) or at zero gets the whole catalogue (`full = true`).
- **Cache.** Each process decodes the catalogue once per version and keeps it in memory, comparing the version in
  Valkey; keys carry an epoch created with the database so a shared Valkey never mixes catalogues. After a commit the
  version is raised and announced (bundled to at most about once a second); the maintenance worker repeats both every
  minute and resets the cache if the database was restored to an earlier version.
- **Authors stay out of it.** Nothing follows the state of an author's account except its deletion: a suspended
  author's emoji stay in the catalogue, decks, search and `ListAuthorEmoji` (the domain does not consume
  `identity.user.banned`), so an emoji never comes and goes with an account. `EmojiDetail.history` is for
  moderators only, also when the author is one; authors never learn which moderator decided.
- **Popularity is about the crowd.** It sums, over a window, the number of different people who used an emoji on a
  day (not their uses) and only on days at least three did, so neither repeated use nor one person alone moves
  `ListPopularEmoji` or the boost in `SearchEmoji`; emoji are used in private chats. `EmojiDetail.use_count` is for
  moderators only. Statistics days are Japan time.
- **Import and export** use Misskey's pack format (ZIP: `meta.json` next to the images); reading is forgiving,
  writing produces every field Misskey writes, so an export imports into a Misskey server. Role-restricted
  reactions are not carried over.
  - Import (`StartImport`, upload purpose `ASSET_PURPOSE_CHAT_FILE`): the job plans each entry (names lowered,
    `-`, `+`, `.` and spaces become `_`; a taken name is skipped or numbered by the import's policy), unpacks the
    pictures as uploads of the moderator, and settles an entry when media has processed its picture (the emoji is
    created APPROVED with history `IMPORTED`, no author; its category is created with it). Pictures of skipped or
    failed entries are deleted; the import COMPLETES when its last entry settles. Entry outcomes are `IMPORTED`,
    `RENAMED`, `SKIPPED` or `FAILED` with a reason code (see `tokuly.emoji.v1`).
  - Export (`StartExport`, whole catalogue or one category): pictures go in as media rendered them (WebP), decoded
    and encoded again so no EXIF or GPS reaches a pack made to be passed around; the archive lives in the private
    bucket, `GetExport` returns a presigned link valid for an hour, and the file expires after a configured time.
- **Stuck work** counts from when the waiting began, never from creation: a picture media has not finished, an entry
  the job has not unpacked, an import or export whose job started and did not get through, each after six hours.
  Work that only waits for a worker (QUEUED) is left alone.
- **Pictures** are held under media holder `emoji:<emoji_id>` (purpose `ASSET_PURPOSE_CUSTOM_EMOJI`, or
  `ASSET_PURPOSE_STAMP`, still accepted) and the uploaded pack under `emoji:import:<import_id>`, attached and
  released in the transaction that stores or deletes the reference.

## For other domains

All four are answered from the cached catalogue (one small Valkey read, no database query; `record_use` adds one
statement and one Valkey script), so they are meant for every request. A domain that may not depend on this crate
reaches them through a bridge in `backend/crates/server/src/bridges.rs`.

```rust
// Is there an approved emoji with this name? (any case, with or without colons)
tokuly_emoji::catalog::exists(core: &Core, name: &str) -> AppResult<bool>
// Images of the approved emoji among `names`, keyed as passed in; unknown and unapproved names are absent.
// `Image.url` is the animated WebP of an animated emoji, else the largest still; `variants` are stills.
tokuly_emoji::catalog::resolve(core: &Core, names: &[String]) -> AppResult<HashMap<String, Image>>
// The same with the whole entry (id, category, aliases, sensitive, local_only…).
tokuly_emoji::catalog::lookup(core: &Core, names: &[String]) -> AppResult<HashMap<String, CustomEmoji>>
// A user used these emoji, once each: "recently used" and "popular" follow. Call after the message or reaction
// is stored. Unicode emoji may be listed (remembered as recently used, not counted); anything else is ignored.
tokuly_emoji::catalog::record_use(core: &Core, user_id: Uuid, names: &[String]) -> AppResult<()>
```

[engagement](engagement.md) validates custom reactions against these.

## Events

Payload structs are in `tokuly_emoji::events`; all are written in the transaction of the change. Using an emoji emits
nothing. `author_id` is null for imported, uncredited or orphaned emoji.

Emitted:

- `emoji.emoji.submitted` — an emoji entered the review queue (new, or a rejected one submitted again). Actor: the
  author.
- `emoji.emoji.rejected` — a moderator declined a waiting emoji (carries the reason).
- `emoji.emoji.added` — an emoji joined the catalogue; `via` is `review`, `trusted`, `staff`, `import` or `enabled`
  (a disabled emoji put back).
- `emoji.emoji.updated` — an emoji in the catalogue changed; `previous_name` is set on a rename. Not emitted for
  category renames (the catalogue version covers those).
- `emoji.emoji.removed` — an emoji left the catalogue; `because` is `disabled`, `taken_down`, `deleted` or
  `asset_deleted`.
- `emoji.submitter.trust_changed` — a moderator changed a submitter's trusted flag.
- `subject.deleted` — a custom emoji was deleted for good (`SUBJECT_TYPE_CUSTOM_EMOJI`). Reactions made with it are
  not attached to the emoji and stay.

Consumed (durable consumer `emoji`, `Emoji::handle_event`, idempotent):

- `identity.user.deleted` — the user's PENDING and REJECTED emoji are deleted (uploads released), as are their
  deck, recently used list and trusted flag. Their APPROVED and DISABLED emoji stay with the credit cleared;
  history and imports keep their rows with the user reference nulled.
- `admin.content.removed` — `SUBJECT_TYPE_CUSTOM_EMOJI`: an approved emoji becomes DISABLED (out of the catalogue
  and search, name kept) with the reason as review note and a `TAKEN_DOWN` history entry that remembers the event's
  ID. No notification: admin tells the owner. A moderator can enable it again; redelivery after that changes
  nothing. Unknown or unapproved emoji and other subject types are ignored.
- `media.asset.ready` / `media.asset.failed` — settles an import entry waiting for that picture (READY creates the
  emoji, FAILED fails the entry with media's reason); other purposes are skipped without a query.
- `media.asset.deleted` — a forced deletion: every emoji showing the upload is deleted in any state so none is left
  with a broken picture.

## Realtime

`EmojiEvent`:

| Event | To | When |
|---|---|---|
| `catalog_changed { version }` | public topic `emoji:catalog` | The catalogue has a newer version (bundled, ending with the latest). |
| `submission_updated` | the author | A moderator approved, rejected, disabled, enabled or edited their emoji. |
| `import_updated` | the moderator who started it | Every 25 settled entries, and on completion or failure. |
| `export_updated` | the moderator who started it | When it is ready or failed. |

## Notifications

Inbox + push, no actor (authors are not told which moderator decided), subject
`(SUBJECT_TYPE_CUSTOM_EMOJI, emoji_id)`, collapse key `emoji:<emoji_id>` so a later decision replaces the earlier
notice. They land in notify's `stamp` category.

| Kind | Recipient | Path | When |
|---|---|---|---|
| `emoji.approved` | author | `/emoji/<name>` | A moderator approved it (not when it skips review). |
| `emoji.rejected` | author | `/emoji/submissions` | With the moderator's reason. |
| `emoji.disabled` | author | `/emoji/submissions` | A moderator disabled it, with the reason (not for takedowns: admin sends `system.content_removed`). |
| `emoji.trusted` | submitter | `/emoji/submissions` | A moderator flagged them as trusted. |

Activity: `emoji.added` (public) when an emoji its author submitted joins the catalogue, by review or at once for
trusted submitters; not when a moderator added it with a credit and not when it is enabled again (the entry speaks
in the author's voice).

Search: kind `emoji`, one document per approved emoji (name, category, aliases, picture, path `/emoji/<name>`),
rewritten on every change and removed when disabled or deleted. There is deliberately no `owner_id`: search hides
documents of suspended or blocked owners and an emoji must not come and go with its author. `SearchEmoji` does not
depend on it; it searches the cached catalogue.

## Background work

`Emoji::spawn_workers`:

- Event consumer `emoji`.
- Jobs `emoji.import` (reads an uploaded pack, plans every entry, hands pictures to media; resumable; an unreadable
  pack fails without retry) and `emoji.export` (writes the ZIP; marks the export FAILED instead of retrying). Both
  concurrency 1.
- Usage worker: moves the use counters from Valkey into `emoji_usage_daily` and `emoji_stats` in batches applied
  exactly once (`emoji_usage_batches`), then recomputes popularity. Several processes may run it; only one at a time
  recomputes.
- Maintenance (every minute): reconciles the cache and its announcements, settles import entries whose upload
  finished without the event being handled, gives up stuck work, deletes expired export files.
- Pruning (hourly): forgets removals past retention, old daily counters and batch markers.

## Registrations

- **Subject** `SUBJECT_TYPE_CUSTOM_EMOJI` (emoji ID or name): resolves when the emoji is approved or the viewer is its
  author; owner is the author (nil when nobody is credited); reports only (`interactions_enabled` false).
- **Profile card** `emoji.author` (作った絵文字, newest emoji's picture, path `/emoji?author=<user_id>`, order 60)
  for people with emoji in the catalogue; authorship is public.
- **Data exporter** `emoji`: the user's emoji in every state, deck, recently used list and trusted flag.

## Settings

`TOKULY_EMOJI_*`: pending submissions per user, picture and import size limits, reserved names, the default deck,
usage flush interval and popularity window, removal retention and export lifetime. Keys and defaults are in
`tokuly.example.toml`.

# stamp — スタンプ

Crate `tokuly-stamp`, migration `0500_stamp.sql`, API `tokuly.stamp.v1`
(`StampStoreService`, `StampLibraryService`, `StampStudioService`,
`StampReviewService`; no realtime event). Depends on `identity`, `media` and
`wallet`.

Stickers usable everywhere: chat, live chat, comments, notes and map
reactions.

## Behaviour

- **Packs** are official or made by users. A pack has a name, description,
  cover, tags, a creator, a price in coins (0 is free) and a review status:
  draft, in review, published or rejected (trusted creators publish without
  review; a taken-down pack is `REMOVED` until its creator fixes and
  resubmits it, always reviewed). Stamps are static (WebP/PNG), animated
  (animated WebP/APNG) or Lottie (dotLottie).
- **Creator studio**: create and edit packs, add stamps from uploaded assets
  (`ASSET_PURPOSE_STAMP`), reorder, rename, submit, unpublish, per-pack
  statistics (installs, sends). `CutOutSubject` removes a photo's background
  with a segmentation model on ONNX Runtime (GPU through CUDA, or the lighter
  model on CPU); where it cannot run it answers `CUTOUT_UNAVAILABLE` and the
  editors cut by colour. A pack cover is
  always the picture of one of its stamps and is recomputed when they change.
- **Store**: featured, new, popular (installs and sends), search, by
  creator, pack detail with previews. **Library**: install and uninstall,
  reorder, favourites, recents, "save a stamp I received" (its pack, or a
  personal collection).
- **Personal stamps**: any single image a user saves becomes a stamp without
  a pack.
- **Who may send a stamp**: their own personal stamps; the stamps of packs
  they made; reviewed stamps of packs they installed or bought; reviewed
  stamps of any published free pack, official ones included, without
  installing it. A paid pack, official or not, has to be bought. Nobody sends
  stamps of a taken-down pack.
- Every send is recorded (who, where: chat, live, comment, note, map) for
  recents, rankings and creator statistics. Statistics days are Japan time and
  measure the audience: sends by the pack's own creator and installs by its
  managers are not counted, an install undone the same day is taken back out.
- Paid packs are bought with coins through [wallet](wallet.md): a creator's
  pack pays the creator's earnings less the platform fee, an official one is
  spent. Unfinished purchases are settled by asking the ledger whether the
  order's own key paid; a pack with an unsettled order cannot be deleted.
- Official packs and their stamps belong to no user (`owner_id` is the nil
  UUID): consumers that notify a subject's owner must skip it.
- **dotLottie stamps** are checked by media when uploaded
  (`crates/media/src/dot_lottie.rs`): images must be PNG, JPEG, WebP or GIF
  of the archive or `data:` URLs, and fonts only the archive's own or the
  player's, so a viewer's player never fetches from elsewhere. Lottie
  **expressions** are JavaScript: the web player runs them inside its
  WebAssembly engine under a CSP without `unsafe-eval`; another player (a
  native one) needs that reviewed first.

## For other domains

```rust
// Deleted stamps and stamps of a taken-down pack are absent: render "unavailable".
tokuly_stamp::stamp_refs(core, &stamp_ids) -> AppResult<HashMap<Uuid, StampRef>>
// May this user send this stamp? Returns the StampRef to embed; STAMP_NOT_USABLE (also for unknown stamps).
tokuly_stamp::ensure_usable(core, user_id, stamp_id) -> AppResult<StampRef>
// Call after the message is stored; never fails the message.
tokuly_stamp::record_send(core, user_id, stamp_id, SendContext::Chat) -> AppResult<()>
// SendContext: Chat | LiveChat | Comment | Note | Map
```

Stamps are created and deleted only in `tokuly_stamp::stamps::{insert, delete,
delete_of_pack}`.

## Events

Payload structs live in `tokuly_stamp::events`; written in the transaction of
the change. `creator_id` is `null` for official packs. Sending a stamp emits
no event (analytics only).

Emitted:

- `stamp.pack.submitted` — sent to review (not when it published without).
- `stamp.pack.published` — went live: approved, submitted by a trusted
  creator, an official pack, resubmitted unchanged, or seeded.
- `stamp.pack.rejected` — a moderator declined a pack, with the reason.
- `stamp.pack.unpublished` — the creator took it out of the store or withdrew
  it from review; also when a takedown removed its last stamp, and when a sold
  pack is kept after its creator's account was erased.
- `stamp.pack.removed` — moderation took a pack down.
- `stamp.pack.deleted` — a creator deleted a pack (not for packs erased with
  the creator's account).
- `stamp.pack.installed` / `.uninstalled` — a user added or removed a pack
  (not for the people managing it).
- `stamp.pack.purchased` — a paid pack was bought; carries `price`, `net`
  (what the creator earned after the fee, 0 for official packs) and the wallet
  `entry_id`.
- `stamp.creator.trust_changed` — a moderator changed a creator's trusted flag.
- `subject.deleted` — a pack (`SUBJECT_TYPE_STAMP_PACK`) and each stamp
  (`SUBJECT_TYPE_STAMP`) that was deleted, alone or with its pack.

Consumed (durable consumer `stamp`, every handler idempotent):

- `identity.user.deleted` — deletes the user's packs with their stamps,
  personal stamps, installs, purchases, favourites, recents, usage rows and
  creator record, releases the uploads and removes published packs from search.
  A pack somebody bought leaves the store and review queue, loses its unreviewed
  stamps and stays in its buyers' libraries. Untouched, because they hold
  their upload in their own right: copies others saved of personal stamps and
  official stamps.
- `admin.content.removed` — `SUBJECT_TYPE_STAMP_PACK`: the pack becomes
  `REMOVED`, out of store and search, its stamps unusable for everyone; the
  creator is notified. `SUBJECT_TYPE_STAMP`: the stamp and every other stamp
  showing the same upload (saved copies) are deleted, a published pack that
  loses its last stamp is unpublished, owners are notified and the upload is
  deleted by force.
- `media.asset.deleted` — safety net for forced deletions (a stamp holds its
  upload, so the uploader's `DeleteAsset` is refused): every stamp made from
  the upload is deleted, affected packs get a new cover and count, and nobody
  is notified. This is the only way a pack somebody bought loses a stamp.

## Notifications

All inbox + push, requested through `outbound::notify`; pack notifications
carry `(SUBJECT_TYPE_STAMP_PACK, pack_id)` and the cover.

| Kind | Recipient | Notes |
|---|---|---|
| `stamp.pack.approved` | creator | no actor (creators are not told which moderator decided); not when a pack publishes without review |
| `stamp.pack.rejected`, `stamp.pack.removed` | creator | with the reason; no actor |
| `stamp.stamp.removed` | owner of each deleted stamp, creator of its pack | a single stamp was taken down |
| `stamp.pack.sold` | creator | actor is the buyer; collapsed per pack |
| `stamp.creator.trusted` | creator | a moderator flagged them as trusted |

Activity: `stamp.pack.published` (public) when a creator's pack is published
the first time; never for official packs. Search: kind `stamp_pack`, one per
published pack, rewritten on every change and removed when unpublished, taken
down or deleted.

## Background work

`Stamp::spawn_workers` (no jobs):

- Ranking refresh — recomputes each active pack's popularity (sends, installs
  and sales weighted, decaying by age) and its send counter.
- Pruning (hourly) — usage log rows older than the retention period.
- Unfinished purchases — `Stamp::settle_unfinished_purchases()` takes old
  orders under a lease and asks the ledger whether each order's key paid: paid
  orders are recorded at their price (refunded if the pack was taken down),
  unpaid ones end. An order that cannot be settled waits out its lease, so
  stuck orders never hold up the rest.
- Official seeding — once at startup, `Stamp::seed_official_packs()` when
  `TOKULY_STAMP_SEED_OFFICIAL` is true; idempotent and safe from several
  processes. Its art is rendered in code and stored in the media bucket under
  `stamps/official/…` ([media](media.md#caches-and-cdns)).

## Registrations

- Media holder `stamp:<stamp_id>` for the upload the stamp was made from,
  attached and detached in the transaction that stores or deletes the stamp
  (a stamp's picture is never replaced). `SaveStamp` copying a personal
  stamp holds the same asset under its own ID.
- Subjects: `SUBJECT_TYPE_STAMP_PACK` (UUID or short ID; interactions only
  while published; keeps like and comment counts) and `SUBJECT_TYPE_STAMP`
  (for reports only).
- Analytics events: `stamp.send` (`context`, `pack_id`), `stamp.pack.install`,
  `stamp.pack.purchase` (value = price in coins).
- Wallet use: `ledger::transfer` (buyer to creator earnings, fee from
  `TOKULY_STAMP_FEE_PERCENT`) or `ledger::spend` for official packs, reason
  `stamp.pack`, idempotency key `stamp-pack:<pack_id>:<user_id>`;
  `ledger::refund` (reason `stamp.pack.refund`) only when a pack disappears
  between the payment and the purchase record.
- Exporter `stamp`: packs with stamps, personal stamps, installs, purchases,
  favourites, usage log.

## Settings

`TOKULY_STAMP_*`: platform fee percent, packs per creator, personal stamps per
user, ranking interval, usage retention and official seeding (plus the cut-out
device, models and ONNX Runtime library). Defaults are in `tokuly.example.toml`;
counts per pack and price bounds are in `tokuly_stamp::validate`.

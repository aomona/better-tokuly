# Realtime consistency

What a screen shows is a read over HTTP plus the pushes since. The gateway's
half is in [`events/realtime.md`](events/realtime.md#frame-delivery): a read
that *starts* after `Welcome` (the user's stream) or after `onSubscribed` (a
topic) misses nothing, frames on a connection arrive in order, and delivery is
at most once. This page is the client's half, and where the apps stand on it
(audit of 2026-11-28).

## The contract

1. **Read again on every `Welcome`, the first one too, and on every
   `onSubscribed`.** A read already in flight then does not count: it is
   replaced, not joined. TanStack Query joins a fetch in flight when the query
   has no data yet, so `invalidateQueries` alone keeps a first load that
   started before the subscription. `reread` (`@tokuly/core/query`)
   replaces it; `rereadOnWelcome` calls it on every `Welcome`.
2. **A push never loses to an older read.** A push either only invalidates
   (cancel, read again: `reread`), or goes through the read journal
   (`@tokuly/core/query`, `journal` / `pushTo`): recorded while a read of
   that query is in flight and replayed on its answer. Removals replay too, so a
   read made before a removal cannot bring the thing back. An answer to a
   mutation that writes the cache, and an add that first fetches what it adds
   (`getComment` after `commentAdded`), are reads too. Updates must be
   idempotent: add by ID, remove by ID, keep the higher version.
3. **A removed person leaves every feature.** A `friendRemovedUserId` push
   runs the same forgetters as the viewer's own block or unfriend
   (`seams/forget-user.ts` on both platforms, called from the friends
   feature); no feature listens for the push itself. Lists on screen that
   name them (studying friends, leaderboards) drop them at once. The
   viewer's own block also runs `forget-blocked-user.ts` for what only a
   block hides (community posts, comments, search, likers, people in a
   room), and so does the `blockedUserId` push on the blocker's other tabs
   and devices; `friendRemovedUserId` never does: to the blocked person a
   block looks like an unfriend, and only the blocker hears of a block.
4. **Versions only where order is lost.** Frames on one connection are in
   order, so rules 1–2 need nothing from the server. A version is needed where
   frames may be dropped or overtake each other, or one value has several
   writers: the map's `removalSequence` and snapshot tickets (droppable pins),
   wallet `revision`, chat `seq` / `readSeq`, watch-party `sequence`, the emoji
   catalogue's `version`. Where it exists, compare it on pushes and on reads.

The helpers, in `@tokuly/core/query`:

| Helper | For |
|---|---|
| `rereadOnWelcome(queryClient, connection, keys)` | rule 1 on every `Welcome`. Register it before `client.start()` |
| `reread(queryClient, keys)` | rule 1 once (an `onSubscribed`): cancel what is in flight, read again |
| `forgetQueries(queryClient, keys)` | rule 3: drop what is off screen, `reread` the rest (an area's forgetter) |
| `{ ...options, persister: journal }` | rule 2, the read side of a query, plain or infinite (`fetchNextPage` too); pass `signal` to the request |
| `pushTo(queryClient, key, update)` | every push, removals included; `update` may return `null` (gone) |
| `pushToAll(queryClient, prefix, update)` | the same for one list held under several keys (filters, sources) |
| `pushAfter(queryClient, key, read)` | a read that is not the query's own and writes it: `read` returns the change |
| `pushAnswer(queryClient, keys, request, change)` | the same for one answer that changes several queries; pass `request` as it is sent |
| `withoutUser`, `without`, `changePages` | an update that takes someone's rows out of a list, or of every page |

State a feature keeps for a screen lives in the query cache too (the live
overlay, the watch party), so that it can use them.

## Where the apps stand

W = web, M = mobile. The issue column links the race; a dash means nothing
found.

| Area | Ordering today | What goes wrong | Issue |
|---|---|---|---|
| Map: friends' pins (W M) | snapshot tickets, `removalSequence`, sample time; presence marked like removals | — | |
| Map: gatherings, trips (W) | journal, every `Welcome` | — | |
| Map: SOS, alerts (W) | invalidate, every `Welcome` | — | |
| Chat: conversations list (W M) | journal, every `Welcome`, `aheadOf` by `lastSeq` | — | |
| Chat: timeline (W M) | journal, `seq`, union by ID, catch-up by `lastSeq` | — | |
| Chat: unread totals, read cursors, typing, calls (W M) | version counter, forward-only cursors, `asOf` | — | |
| Notifications: inbox, badge (W M) | cancel + reread, every `Welcome`; a page's counts through `pushAfter` | — | |
| Friends (W M) | reread on pushes, every `Welcome`; forgetters on removal | — | |
| Notes: timelines (W M) | hints on every `Welcome`, a look after the first page | — | |
| Notes: card topic (W M) | read again on `onSubscribed` and on refusal, batched | — | |
| Notes: forgetting a person (W M) | journal, `pushToAll`; a look is `pushAfter` until its pill is tapped | — | |
| Comments (W) | journal, `onSubscribed` reread, replies too | — | |
| Community (W M) | journal, `onSubscribed` rereads the community, its open threads and events | — | |
| Moments (W M) | journal, every `Welcome` | — | |
| Stories (W M) | journal, every `Welcome` | — | |
| Plans (W M) | journal, every `Welcome` | — | |
| Shorts (W M) | `resetQueries` on removal | — | |
| Spaces: hangouts (W M) | journal, every `Welcome` | — | |
| Spaces: rooms (W M) | journal, `onSubscribed` reread | — | |
| Live: chat (W M) | journal, `onSubscribed` | — | |
| Live: stream page (W M) | journal, `onSubscribed` reread | — | |
| Live: overlay (W) | journal, removal through it | — | |
| Watch party, video cards (W M) | party: journal + `sequence`; cards: journal, reread on push and every `Welcome` | — | |
| School: room (W) | journal, `onSubscribed` | — | |
| School: own session (W M) | timer `serverTime`, an ended session stays ended | — | |
| Wallet: balance (W M) | `revision`, every `Welcome` | — | |
| Wallet: ledger, purchases, payouts (W M) | journal, status stages, every `Welcome` | — | |
| Ask (W M) | journal, every `Welcome` | — | |
| Quest (W M) | journal, `totalXp`, every `Welcome` | — | |
| Emoji catalogue (W M) | `version`, `onSubscribed` sync that follows one in flight | — | |
| Engagement, counters (W) | journal, every `Welcome`; the answers to reacting and saving, and their rollbacks, through `pushAfter` | — | |
| Footprints, history (W) | invalidate / `resetQueries` | — | |

## Adopting it, smallest steps first

1. Done: `rereadOnWelcome` in `@tokuly/core/query`, used by every feature
   that reads again on `Welcome` (#524); notes timelines look after a hint
   during the first load on both platforms (#525).
2. Topic reads replace a read in flight: notes cards, emoji (#526, #537).
3. Done: one removal path on both platforms (#527, #528, #529), a
   forgetter in every area that shows friends-only content, and what only a
   block hides on the viewer's own block (web; #586).
4. `journal` / `pushTo` (done; used by live chat, the live overlay, the
   watch party and the school room), then each area that writes with
   `setQueryData`, privacy first: chat, notes, stories, moments, plans,
   hangouts, gatherings, comments, community, live pins; counters last.

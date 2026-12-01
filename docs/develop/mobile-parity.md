# Mobile parity with the web

The phone app is the web app made native ([`product.md`](../product.md#rules)). This is the one status table:
for each web route, the app's screen and how far it is. Screens that stay web-only by decision are listed in
[`product.md`](../product.md#web-only); a feature that opens as a web screen is `missing` until it is native
([`mobile.md`](mobile.md#web-screens)). Areas without a table have not been compared yet.

| status | meaning |
|---|---|
| `same` | the same features and finish |
| `partial` | native, with gaps or worse than the web |
| `missing` | only on the web, or in its web screen |
| `web only` | stays on the web by decision |
| `unchecked` | the app has a screen, not yet compared with the web line by line |

## Settings, me, activity, history

| web route | app screen | status |
|---|---|---|
| `/settings` (home) | `settings/index` | partial |
| `/settings/profile` | `settings/profile` | partial |
| `/settings/profile-book` | — | missing |
| `/settings/accounts` | `accounts` | same |
| `/settings/account` | `settings/account` | same |
| `/settings/security` | `settings/security`, `settings/totp` | partial |
| `/settings/security/log` | — | missing |
| `/settings/security/device` | — | missing |
| `/settings/privacy` | `settings/privacy` | same |
| `/settings/privacy/blocked` | `settings/blocked` | same |
| `/settings/appearance` | — | missing |
| `/settings/appearance/theme` | — | web only |
| `/settings/connections` | — | missing |
| `/settings/connections/callback/$provider` | — | missing |
| `/settings/data` | — | missing |
| `/settings/chat-ai` | — | missing |
| `/settings/comments` | — | missing |
| `/settings/deck` | — | web only |
| `/settings/federation` | `settings/federation` | same |
| `/settings/follows` | — | missing |
| `/settings/import` | `settings/import` | same |
| `/settings/licenses` | `licenses` | same |
| `/settings/notes` | — | missing |
| `/settings/reactions` | — | missing |
| `/notifications/settings` | `settings/notifications` | same |
| `/quest/settings` | — | missing |
| `/me` | the profile tab with the hub under it | partial |
| `/activity` | web screen | missing |
| `/history` (calendar, visits, nights, stats) | `history` | partial |
| `/history/$date` | `history/[date]` | partial |

## Notes

| web route | app screen | status |
|---|---|---|
| `/notes` (home, following, global, mentions) | `(tabs)/notes` | partial |
| `/notes/$noteId` | `notes/[id]` | partial |
| note menu | note actions sheet | partial |
| compose | `notes/compose` | partial |
| `/notes/drafts` | `notes/drafts` | partial |
| `/notes/lists` | `notes/lists/index` | same |
| `/notes/lists/$listId` | `notes/lists/[id]` | same |
| profile: add to list, public lists | `notes/lists/profile-lists` | same |
| `/notes/antennas`, `/notes/antennas/$antennaId` | `notes/antenna/[id]` | partial |
| `/notes/channels` | `notes/channels/index` | same |
| `/notes/channels/$channelId` | `notes/channels/[id]` | partial |
| `/notes/clips` | `notes/clips/index` | partial |
| `/notes/clips/$clipId` | `notes/clips/[id]` | partial |
| `/notes/tags/$tag`, `/tag/$tag` | `notes/tag/[tag]` | partial |
| `/settings/notes` (mutes) | web screen | missing |
| `/settings/reactions` | — | missing |
| `/bookmarks` | web screen | missing |
| `/announcements`, `/announcements/$announcementId` | web screen | missing |
| `/fediverse/$address` | `fediverse/[address]` | same |
| the federation settings | `settings/federation` | partial |
| `/activity`, `/recap` | web screen | missing |

## Videos, studio, playlists, watch parties

| web route | app screen | status |
|---|---|---|
| `/watch` | `watch/index` | unchecked |
| `/watch/$videoId` | `watch/[videoId]` | unchecked |
| `/watch/channels` | `watch/channels` | unchecked |
| `/watch/history` | `watch/history` | unchecked |
| `/watch/playlists` | `watch/library` | unchecked |
| `/c/$handle` | `c/[handle]` | unchecked |
| `/playlist/$playlistId` | `playlist/[id]` | unchecked |
| `/studio` | `studio/index` | partial |
| `/studio/upload` | `studio/upload` | same |
| `/studio/videos/$videoId` | web screen | missing |
| `/studio/videos/$videoId?tab=subtitles` | — | missing |
| `/studio/analytics` | — | missing |
| `/studio/channels/new`, `/studio/channels/$channelId` | web screen | missing |
| `/party/$partyId`, `/join/party/$code` | — | missing |
| `/clip/$clipId` | — | missing |

## Live, rooms, hangouts, news

| web route | app screen | status |
|---|---|---|
| `/live` | `live/index` | partial |
| `/live/$streamId` on air | `live/[id]` | partial |
| `/live/$streamId` upcoming | `live/[id]` | same |
| `/live/$streamId` ended | `live/[id]` | partial |
| `/live/gifts` | web screen | missing |
| `/live/clips/new`, `/clip/$clipId` | web screen | missing |
| `/studio/live/new` | `live/studio/new` | partial |
| `/studio/live/$streamId` | `live/studio/[id]` | partial |
| `/studio/live/$streamId/edit` | web screen | missing |
| `/studio/live`, `/studio/live/$streamId/analytics`, `/studio/live/moderation`, `/studio/live/overlays` | web screen | missing |
| `/spaces` | `spaces/index` | partial |
| `/spaces/$spaceId` | `spaces/[id]` | partial |
| `/spaces/hangouts/$hangoutId`, `/hangouts/$hangoutId` | `spaces/hangouts/[id]` | partial |
| `/news`, `/news/$articleId`, `/news/interests`, `/news/sources` | `news/index`, `news/[id]`, `news/interests`, `news/sources` | same |

## Wallet, stamps and emoji

| web route | app screen | status |
|---|---|---|
| `/wallet` | `wallet/index` | same |
| `/wallet/buy` | `wallet/buy` | same |
| `/wallet/history` | `wallet/history` | same |
| `/wallet/limit` | `wallet/limit` | same |
| `/wallet/purchases` | `wallet/purchases/index` | same |
| `/wallet/purchases/$purchaseId` | `wallet/purchases/[purchaseId]` | same |
| `/wallet/earnings` | web screen | missing |
| `/wallet/payouts/$payoutId` | web screen | missing |
| `/stamps`, `stamps/browse` | `stamps/index` | partial |
| `/stamps/$packId` | `stamps/[packId]` | partial |
| `/stamps/library` | `stamps/library` | partial |
| `/stamps/creator/$userId` | web screen | missing |
| `/stamps/studio`, `stamps/studio/$packId` | web screen | missing |
| `/emoji`, `emoji/$name` | `emoji/index`, `emoji/[name]` | partial |
| `/emoji/my-deck` | web screen | missing |
| `/emoji/new-emoji`, `emoji/submissions`, `emoji/submissions/$emojiId` | web screen | missing |

## Shorts, stories, recap

| web route | app screen | status |
|---|---|---|
| `/shorts` (the three feeds) | `(tabs)/shorts` | partial |
| `/shorts/$shortId` | `shorts/watch` | same |
| `/shorts/new` | `shorts/new` | partial |
| `/shorts/saved` | — | missing |
| `/shorts/studio` | `shorts/mine` | partial |
| `/shorts/studio/$shortId` | — | missing |
| `/shorts/studio/analytics` | — | missing |
| `/shorts/tags` | — | missing |
| `/shorts/tags/$tag` | `shorts/tag/[tag]` | partial |
| `/sound/$soundId` | `shorts/sound/[id]` | partial |
| a creator's shorts (profile, channel tab) | — | missing |
| `/stories/$storyId` | `stories/[userId]` | partial |
| the story viewer | `stories/[userId]` | partial |
| the story composer | `stories/new` | partial |
| `/stories/archive` | — | missing |
| highlights (profile) | — | missing |
| `/recap` | web screen | missing |
| `/recap/$period` | web screen | missing |

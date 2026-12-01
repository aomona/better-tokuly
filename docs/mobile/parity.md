# Mobile: parity with the web

The phone app is the web app made native ([`docs/agents/rules.md`](../agents/rules.md)). One section per
area: every route of the web, the app's screen for it, and how far it is. 揃ってる = same
features and finish; 機能が足りない / 劣る = there, with gaps / worse; ない = only on the
web (or its "more" web screen). Web-only by decision are listed as such.

## Settings, me, activity, history

| web route | app screen | status | note |
|---|---|---|---|
| `/settings` (home) | `settings/index` | 機能が足りない | the web has the identity card (leading to the profile) and a note on a row that needs attention (unverified email, deletion scheduled); the app lists its own rows and a row into the web's settings |
| `/settings/profile` | `settings/profile` | 機能が足りない | name, handle, bio, school, birthdate, avatar and banner are native; the status (emoji, text, how long) is missing |
| `/settings/profile-book` | — | ない | the プロフ帳: about, cards, links, oshi, song, tags |
| `/settings/accounts` | `accounts` | 揃ってる | |
| `/settings/account` | `settings/account` | 揃ってる | email (change, verify), password, language and time zone |
| `/settings/security` | `settings/security`, `settings/totp` | 機能が足りない | two-step verification and the signed-in devices are native; passkeys are missing, and the links to the log and to approving another device |
| `/settings/security/log` | — | ない | |
| `/settings/security/device` | — | ない | approve another device's sign-in |
| `/settings/privacy` | `settings/privacy` | 揃ってる | |
| `/settings/privacy/blocked` | `settings/blocked` | 揃ってる | |
| `/settings/appearance` | — | ない | theme, accent, ドパガキ度, haptics, sounds, autoplay, map style and units |
| `/settings/appearance/theme` | — | web only | the theme editor |
| `/settings/connections` | — | ない | connected apps (sign-in providers) |
| `/settings/connections/callback/$provider` | — | ない | the redirect back from a provider |
| `/settings/data` | — | ない | export, account deletion, sign out here / everywhere |
| `/settings/chat-ai` | — | ない | the AI assistant's consent and keys |
| `/settings/comments` | — | ない | comment moderation: queue, received, mine, blocked, rules |
| `/settings/deck` | — | web only | a setting for wide screens (hidden on a phone on the web too) |
| `/settings/federation` | `settings/federation` | 揃ってる | |
| `/settings/follows` | — | ない | locking the account, follow requests |
| `/settings/import` | `settings/import` | 揃ってる | |
| `/settings/licenses` | `licenses` | 揃ってる | |
| `/settings/notes` | — | ない | muted words and renotes |
| `/settings/reactions` | — | ない | |
| `/notifications/settings` | `settings/notifications` | 揃ってる | push, previews, pause, quiet hours, categories |
| `/quest/settings` | — | ない | |
| `/me` | the profile tab with the hub under it | 機能が足りない | the web hub opens search from the page and signs out |
| `/activity` | — (web screen) | ない | the log: mine, friends, reports; deleting and clearing |
| `/history` (calendar, visits, nights, stats) | `history` | 機能が足りない | a visit filter by place or range is missing, and the legend and the countries |
| `/history/$date` | `history/[date]` | 機能が足りない | memo photos and the route replay are missing |

## Notes

| web route | app screen | status | note |
|---|---|---|---|
| `/notes` (home, following, global, mentions) | `(tabs)/notes` | 機能が足りない | no trending hashtags or trending notes on global, no shortcut tiles, no mixed feed tab, no bookmarks button |
| `/notes/$noteId` | `notes/[id]` | 機能が足りない | no quotes tab, no likers or renoters, no view count, no inline reply box, no reaction chips with who reacted |
| note menu | note actions sheet | 機能が足りない | missing: bookmark, likers, renoters, change who sees it, stats, redraft, native report (opens the web), copy link, share to chat |
| compose | `notes/compose` | 機能が足りない | missing: scheduling, place, video, alt text and sensitive flag per picture, `@` and `:` suggestions, upload progress |
| `/notes/drafts` | `notes/drafts` | 機能が足りない | no scheduled / all split |
| `/notes/lists` | `notes/lists/index` | 揃ってる | mine, followed, containing me; making one |
| `/notes/lists/$listId` | `notes/lists/[id]` | 揃ってる | timeline, members, follow, edit, delete, leave, adding and removing members |
| profile: add to list, public lists | `notes/lists/profile-lists` | 揃ってる | |
| `/notes/antennas`, `/notes/antennas/$antennaId` | `notes/antenna/[id]` | 劣る | reading only; no index, no making, editing or deleting |
| `/notes/channels` | `notes/channels/index` | 揃ってる | |
| `/notes/channels/$channelId` | `notes/channels/[id]` | 機能が足りない | no editing, banner, moderators, archiving, pinning or removing a note; no channel chip on notes |
| `/notes/clips` | `notes/clips/index` | 機能が足りない | no making with a description or public, no other person's clips |
| `/notes/clips/$clipId` | `notes/clips/[id]` | 機能が足りない | no edit, delete or taking a note out |
| `/notes/tags/$tag`, `/tag/$tag` | `notes/tag/[tag]` | 機能が足りない | no trending hashtags |
| `/settings/notes` (mutes) | — (web screen) | ない | muted words (regex too), hidden renoters |
| `/settings/reactions` | — | ない | custom and sensitive emoji switches |
| `/bookmarks` | — (web screen) | ない | saved, collections, my reactions; the bookmark button |
| `/announcements`, `/announcements/$id` | — (web screen) | ない | list by category, detail with Markdown |
| `/fediverse/$address` | `fediverse/[address]` | 揃ってる | the report's free text is missing |
| the federation settings | `settings/federation` | 機能が足りない | signing key, remote followers, the unavailable reason |
| `/activity`, `/recap` | — (web screen) | ない | the log and the recap; listed under settings, me, activity |

## Videos, studio, playlists, watch parties

未照合 = the app has a screen, not yet compared with the web line by line.

| web route | app screen | status | note |
|---|---|---|---|
| `/watch` | `watch/index` | 未照合 | feeds; the own uploads come last since #1229 |
| `/watch/$videoId` | `watch/[videoId]` | 未照合 | player, chapters, comments, saving; subtitles, quality menu and sharing not yet compared |
| `/watch/channels` | `watch/channels` | 未照合 | |
| `/watch/history` | `watch/history` | 未照合 | |
| `/watch/playlists` | `watch/library` | 未照合 | |
| `/c/$handle` | `c/[handle]` | 未照合 | |
| `/playlist/$playlistId` | `playlist/[id]` | 未照合 | editing a playlist (title, audience, order) is on the web |
| `/studio` | `studio/index` | 機能が足りない | channel, state of every video, filter, publish / take back / delete are native; the comment-moderation shortcut and analytics are missing |
| `/studio/upload` | `studio/upload` | 揃ってる | library or camera, title, description, in the background through the post queue (resumes, one account) |
| `/studio/videos/$videoId` | — (opens the web) | ない | editor: details, visibility, thumbnail, chapters, publish dialog, processing card |
| `/studio/videos/$videoId?tab=subtitles` | — | ない | |
| `/studio/analytics`, `?tab=analytics` | — | ない | charts |
| `/studio/channels/new`, `/studio/channels/$channelId` | — (opens the web) | ない | |
| `/party/$partyId`, `/join/party/$code` | — | ない | watch party: room, sync, chat, members, invite, guest page |
| `/clip/$clipId` | — | ない | live clips; with the live area |

## Live, rooms, hangouts, news

| web route | app screen | status | note |
|---|---|---|---|
| `/live` | `live/index` | 機能が足りない | now / upcoming shelves; no category filter, no `?tab=` link |
| `/live/<id>` on air | `live/[id]` | 機能が足りない | player, chat, polls, gifts, likes, raids; no description or tags, no supporters, no subscribe button, no clip strip, no info sheet, no chat moderation (restrict, viewers), no chat settings |
| `/live/<id>` upcoming | `live/[id]` | 揃ってる | countdown, reminder; the streamer goes to the control room |
| `/live/<id>` ended | `live/[id]` | 劣る | archive opens as a web screen; no chat replay |
| `/live/gifts` | web screen | ない | gift history (sent, received) |
| `/live/clips/new`, `/clip/<id>` | web screen | ない | clip editor, clip page, strips |
| `/studio/live/new` | `live/studio/new` | 機能が足りない | title, words, tags, genre, game, audience (no circle), schedule, delivery options; no thumbnail, no chat settings |
| `/studio/live/<id>` | `live/studio/[id]` | 機能が足りない | going live from the phone (camera and microphone over WHIP), start, end, cancel, delete, chat; no viewers, polls, gifts panes, health, raid, OBS ingest (RTMP key) |
| `/studio/live/<id>/edit` | web screen | ない | |
| `/studio/live`, `…/analytics`, `…/moderation`, `…/overlays` | web screen | ない | the stream list, reports, results, chat restrictions, OBS widgets |
| `/spaces` | `spaces/index` | 機能が足りない | to be checked: scheduling and editing a room, the tag filter, friends-in-rooms strip |
| `/spaces/<id>` | `spaces/[id]` | 機能が足りない | to be checked: pins, invitations, bans, devices |
| `/spaces/hangouts/<id>`, `/hangouts/<id>` | `spaces/hangouts/[id]` | 機能が足りない | to be checked: making and managing hangouts |
| `/news`, `/news/<id>`, `/news/interests`, `/news/sources` | `news/*` | 揃ってる | the staff's removal stays on the web |

## Wallet, stamps and emoji

| Web route | App screen | State | Note |
|---|---|---|---|
| `wallet` | `wallet/index` | 揃ってる | balance, limit, login bonus, latest movements; the coin burst on a bonus is missing |
| `wallet/buy` | `wallet/buy` | 揃ってる | packages, limit, provider tabs, purchase sheet; no in-app store billing: the server has only the development provider and hosted checkout pages (no Google Play billing) |
| `wallet/history` | `wallet/history` | 揃ってる | |
| `wallet/limit` | `wallet/limit` | 揃ってる | |
| `wallet/purchases` | `wallet/purchases/index` | 揃ってる | |
| `wallet/purchases/$purchaseId` | `wallet/purchases/[purchaseId]` | 揃ってる | checks the provider once on opening (with `proof`), check, cancel, receipt |
| `wallet/earnings` | web screen | ない | |
| `wallet/payouts/$payoutId` | web screen | ない | |
| `stamps`, `stamps/browse` | `stamps/index` | 機能が足りない | not yet audited |
| `stamps/$packId` | `stamps/[packId]` | 機能が足りない | buying with coins not yet audited |
| `stamps/library` | `stamps/library` | 機能が足りない | favourites, order, history not yet audited |
| `stamps/creator/$userId` | web screen | ない | |
| `stamps/studio`, `stamps/studio/$packId` | web screen | ない | the maker's background removal is #1210's endpoint |
| `emoji`, `emoji/$name` | `emoji/index`, `emoji/[name]` | 機能が足りない | not yet audited |
| `emoji/my-deck` | web screen | ない | |
| `emoji/new-emoji`, `emoji/submissions`, `emoji/submissions/$emojiId` | web screen | ない | |

## Shorts, stories, recap

| web route | app screen | status | note |
|---|---|---|---|
| `/shorts` (the three feeds) | `(tabs)/shorts` | 機能が足りない | swiping, likes, comments, sharing and sound are native; saving, the more menu (not interested, remix, duet, the remixes of a short, report, an own short's edit and numbers), copying the link and sharing to a chat are missing |
| `/shorts/$shortId` | `shorts/watch` | 揃ってる | the feed opened on a short, in the list it came from |
| `/shorts/new` | `shorts/new` | 機能が足りない | recording or picking, trimming, caption with hashtags, the channel (or making one on the web), the sound, every audience, comments, remix and duet permissions, notifying subscribers, a link starting it from a sound, a remix or a tag, and asking before leaving are native; the cover (a frame or a picture) and starting from a clip are missing |
| `/shorts/saved` | — | ない | saved and liked shorts |
| `/shorts/studio` | `shorts/mine` | 劣る | a plain grid with the failed ones listed; the channel and status filters, pinning, deleting, editing and the numbers of each short are missing |
| `/shorts/studio/$shortId` | — | ない | edit a short: caption, sound, cover, audience, delete |
| `/shorts/studio/analytics` | — | ない | the channel's or one short's numbers |
| `/shorts/tags` | — | ない | trending hashtags |
| `/shorts/tags/$tag` | `shorts/tag/[tag]` | 機能が足りない | the sort (top, recent) and posting with the tag are missing |
| `/sound/$soundId` | `shorts/sound/[id]` | 機能が足りない | the origin short, "use this sound" and the origin being gone are missing |
| a creator's shorts (profile, channel tab) | — | ない | the shorts on a profile and a channel's tab with its sort |
| `/stories/$storyId` | `stories/[userId]` | 機能が足りない | a story's own address (notifications, reports) opens its reel; the app only opens a person's reel |
| the story viewer | `stories/[userId]` | 機能が足りない | watching, reactions, replies, who watched and deleting are native; reporting, adding to or editing a highlight and previous/next by tap zones' labels are missing |
| the story composer | `stories/new` | 機能が足りない | pictures and videos, captions, title, audience and picking close friends are native; reordering and searching the friends are missing |
| `/stories/archive` | — | ない | the calendar of past stories and their highlights |
| highlights (profile) | — | ない | making, editing, ordering and deleting them; viewing them on a profile |
| `/recap` | — (web screen) | ない | the month's or year's cards and the share picture |
| `/recap/$period` | — (web screen) | ない | goes to `/recap?p=` |

# Mobile: what each area does

What the phone app does natively per area, what still opens on the web, and
where the code is. The rules a contributor follows are in
[`apps/mobile/README.md`](../../apps/mobile/README.md); paths are under
`apps/mobile/src/` unless they say otherwise.

| Area | Native | On the web for now | Code |
|---|---|---|---|
| Sessions | sign-in, several accounts, switching, sign-out | — | `features/session` (`vault.ts`, `store.ts`, `session.ts`) |
| Location | sharing on screen at the server's cadence; in the background with "always" allowed (50 m filter, paused while still) | — | `features/map/sharing.ts`, `@tokuly/core/map` |
| Chat | conversations, timelines, unread totals, typing, read cursors, photos, an outbox (in order, idempotency key, retried by hand); voice and video calls while the app is open (starting, the incoming banner, the call screen over every screen; one call at a time, and an audio room the person is in ends first), the call history (all or missed, calling back); Android: calls ring on the system's call screen while the app is closed or off screen (switched on once under notification settings; else a notification), answered or declined there | iOS's CallKit and VoIP push, the AI assistant | `features/chat` (`calls/`), `@tokuly/core/chat`, `lib/livekit.ts`, `platform/call-screen` |
| Camera and uploads | photo and video (VisionCamera), trimming on the device (`modules/tokuly-trim`, no FFmpeg), resumable uploads | — | `features/media` (`camera-screen.tsx`, `posts.ts`, `upload.ts`) |
| Stories | tray, viewer, reactions, replies (as DMs), who watched, friends or chosen close friends | — | `features/stories`, `@tokuly/core/stories` |
| Shorts | the three feeds, likes, comments, sharing, hashtag and sound pages, posting with every audience, the creator's list | — | `features/shorts`, `@tokuly/core/shorts` |
| Videos | feeds, watch screen (HLS, picture-in-picture, lock-screen controls, resume, chapters), playlists, subscriptions, comments, channel pages, history | uploading, editing, analytics, watch parties | `features/video`, `@tokuly/core/video` |
| Notes | the timelines, lists (making, editing, members, following, adding a person from their profile) and antennas to read, rich text, polls, likes, renotes, quotes, replies, reactions, clips, pinning, thread mutes, composer with drafts, editing one's note within the hour and an edited note's earlier versions; channels (the directory: featured, followed and managed, searching; a channel with its notes, following it and posting into it; making one with a colour) | a channel's banner, settings and moderation, managing antennas, mutes, analytics, reports | `features/notes`, `@tokuly/core/notes` |
| Live | lists, watching (Low-Latency HLS), chat, likes, reminders, polls, reports, gifts; going live from the phone (a new stream, the control room: camera and microphone over WHIP, going on air, ending, cancelling, deleting, the chat) | clips, gift history, chat moderation, editing a stream, the studio's lists, overlays and analytics | `features/live` (`studio/`), `@tokuly/core/live` |
| Communities | yours and finding more (search, categories, trending, friends'), joining, join requests, invites, the board by channel and order, announcements, threads with polls, likes, follows and replies, posting threads with pictures, a stamp and a poll and replies with pictures or a stamp, members with their roles, the notification level, leaving; realtime board events; creating one (name, handle, introduction, category and school, who may join, tags, icon, what members may do); events (coming and over, making one with its time on the account's clock and a place or online, an event with when, where and how full, answering going, interested or not going with the waitlist, who answered) | its rules, join questions and banner, an event's cover, map pin, editing, cancelling, check-in and comments, the staff's tools | `features/community`, `@tokuly/core/community` |
| School | the study timer (stopwatch or pomodoro, a subject and a memo; pause, skip, stop; today against the goal and the streak; heartbeats while the app is open, a reminder before the server stops a timer left in the background — its permission is asked at the first start, and without it the running timer says to keep the app open — stopped when its account leaves); today: the class that is on and the next, any day's classes with its changes, what is due (exams and assignments), friends studying now with 「がんばれ!」; assignments: to do and done, ticking off, adding (by which day), removing; the timetable: terms (dates, period times, weekdays, A/B weeks, holidays), subjects, painting classes into the week, a class's room, teacher and memo, one-day changes (cancelled, moved, replaced, extra) from any day's classes; friends' timetables (what they are in now, their week and day, copying one as a new term); the study log (adding time afterwards, changing or deleting a session — a timed one only shorter) and statistics (a day, week or month by day and by subject, the year's calendar); study rooms (the caller's, friends' and public ones; opening one with a subject and invited friends; the shared timer the host runs, reactions to everyone or one member, what each studies and for how long, joining, leaving; for the host inviting, changing, closing and removing someone, for the others reporting) | the friends' ranking, sharing a room to a chat, exams, free periods with friends, copying into an existing term, changing and hiding subjects, editing an assignment's details, the settings | `features/school`, `@tokuly/core/school` |
| Places | the own places (home, school, work and the others), the saved ones, finding places by name (the phone's position is not sent), the suggested spots to register (as private places) or put off for the session; a place as the viewer may see it: its map, the own visits, regulars and friends who have been, saving, the way there in the map app, deleting an own place; making and editing a place (its kind, name, emoji, spot on the map with the pin in the middle, radius, who sees it, category, photo; home, school and work stay private), from a suggestion or a search hit too; checking in at a place or where the phone is (the places around it to pick from), with a few words and friends tagged | reactions and comments | `features/places`, `@tokuly/core/places` |
| Footprints | the account's own: how much of its region it has uncovered, the explorer level and the way to the next, cells, countries and area, each prefecture and country with its level, what is new since the last look (marked seen when the person says so), the ranking among friends or everyone by region | the scratch map itself, someone else's footprints, level-up celebrations | `features/footprints`, `@tokuly/core/footprints` |
| History | the calendar of days on the account's calendar, visits (last week, this month, all), nights, the numbers; a day on the map with its path, its visits in order and the moves between them, who was met, its memo (text); deleting a day, a range of days or everything, the footprints with it when asked; a note while the account keeps no history | memo photos, a visit filter by place or by any range, the route replay | `features/history`, `@tokuly/core/history` |
| News | the list recommended or newest first, by tag (the reader's interests marked), source and language, from a link with its filters; an article (picture, source, summary, why it was picked at random, read in the browser, recorded as read once per visit, "more like this" or "less", its tags, readers, likes and comments, sharing, related articles); the sources; the interests (liked and avoided tags with their strength, popular tags, starting over with or without the reads, the training opt-in where offered, never to minors) | the staff's removal | `features/news`, `@tokuly/core/news` |
| Search | every kind by tab, typeahead, trends, recent searches (forget, clear, pause); a hit opens its screen or its web screen | sorting, searching within one profile | `features/search`, `@tokuly/core/search` |
| Plans | the viewer's plans (coming, waiting for an answer, over), a plan with its time on the account's clock, its place on the map and in the map app, the reminders, answering with a few words, the people by answer, inviting friends, making and changing a plan, leaving it, calling it off; a friend's profile starts a plan with them; ひま: friends who are free, "あそぼ！" in one tap (then a chat or a plan for the two), saying one is free (when, a note, who sees it) and ending it; date polls: the list (waiting answers counted), answering ○△× per day with a comment, everyone's answers as a table, making one (days from a calendar, times, friends, the link, a deadline), and for its creator deciding the day (it becomes a plan), editing, inviting, taking people out, closing, reopening, reminding, deleting; leaving another's; countdowns: mine and friends' shared ones with the days left, making one (a preset, an emoji, a day, every year or once, who sees it), changing it, pinning it to the profile, deleting it; "days since" counters: with a friend (at once) or a partner (an invitation to answer or withdraw), the count and the coming milestones, the name, emoji, first day, counting style and the profile, ending one; friends' birthdays and sharing one's own; the calendar: the month with plans, poll deadlines, countdowns, milestones and birthdays as dots, a day spelled out (each entry opening here), a plan or a countdown on that day | the checklist, the cost split, comments, co-hosts | `features/plans`, `@tokuly/core/plans` |
| Quests | the level and today's XP, the coins (the wallet's balance), today's and this week's missions with their progress and rewards, claiming (sent once, the balance read again), the day's bonus and reroll, rewards left from earlier days, the badge collection, one badge (rarity, progress, friends who have it), showing it on the profile and wearing its title; the quest card (level, title, streak, showcase) on profiles; realtime quest events; friend streaks (whose turn it is, about to end, the next milestone, the chat to keep one going, restoring one that ended for coins); the ranking (the season with its badge, where the player stands and the countdown; the boards of XP by week, season or all time and of streaks, among friends; earlier seasons) | the XP guide and history, arranging the showcase, a player's quest page, the quest settings, celebrations | `features/quest`, `@tokuly/core/quest` |
| Rooms and hangouts | browsing (friends' rooms, public ones, what is planned), opening a room on the spot, listening and talking over LiveKit (WebRTC, the system's audio session), hands, stage invitations, stepping down, emoji bursts, moderators' controls of a person (stage, mute, co-host, hand-over, remove, ban), the host ending the room, reminders, starting a planned room, hangout invitations and voice rooms; the room goes on while the person looks elsewhere, and ends before its account leaves the device | scheduling, editing, pins, invitations, bans, making and managing hangouts | `features/spaces`, `@tokuly/core/spaces` |
| Settings | profile: avatar and banner (cropped by the system picker), name, handle, bio, school; privacy; notifications: push on this device, lock-screen previews, the pause, quiet hours, categories; security: two-step verification (the key opens in the authenticator app), the signed-in devices | the status, blocked accounts, the AI message consent, muted people, passkeys, approving another device, the security log | `features/settings`, `features/notifications/settings-screen.tsx` |
| Push | FCM and APNs through `expo-notifications` (no Expo push service); a tap opens the notification's screen | — | `features/notifications` (`push.ts`, `target.ts`) |
| Question box | opening and sharing one's box, the inbox (new, answered, archived, filtered; read on sight), answering with who may read it, editing and taking back an answer, archiving, deleting, blocking whoever sent a question and reporting it, asking someone (anonymously where their box allows it), the questions sent (waiting or answered, withdrawing), a box's Q&A and the newest answers on a profile; new questions and answers live; compliment polls (a round: picking, shuffling, skipping, the reward and the wait for the next); flames (how many, the questions picked for most, the week's ranking, each flame's hints, buying one with coins, blocking its sender); prompts (friends' and one's own, making one, responding anonymously or signed, the published responses; on one's own: received, published and held responses, publishing, releasing, deleting, blocking and reporting, closing and deleting the prompt) | pictures and stamps on questions, answers and responses, the box's settings and sender blocks | `features/ask`, `@tokuly/core/ask` |
| Stamps | the picker (recently used, favourites, one's own, each installed pack) in chat, notes and replies; stamps in messages and notes; the store (picks, ranking, new, tags, search), a pack, adding and taking out free and bought packs, the packs in one's picker | buying with coins, making stamps and packs, the studio, favouriting, the picker's order, the history | `features/stamps`, `@tokuly/core/stamps` |
| Custom emoji | the picker (deck, recently used, each category, search in Japanese and English) in chat, notes and replies; `:name:` drawn in messages; the catalogue kept in memory and updated live; an emoji's page, pinning to and taking off the deck | the Unicode table (the keyboard has it), `:` autocomplete, the deck's order, sending in emoji, one's submissions, moderation | `features/emoji`, `@tokuly/core/emoji` |
| Wallet | the coins and earnings as the server has them (pushed live, highest revision wins), today's login bonus with its ladder and streak (claimed once, nothing shown as won unless granted), the history by day and by balance with each movement; the coin shop (packages, the month's limit, the provider, buying with the development provider or a hosted checkout in the browser tab) and the purchases with each one's receipt, checking and cancelling; the hub's count is a bonus waiting | in-app purchase SDKs (the server has none: only the development provider and hosted pages), earnings and payouts | `features/wallet`, `@tokuly/core/wallet` |
| Mini apps | a card in a chat opens the approved mini app in a web view under Tokuly's bar; the bridge with its consent, friend picker (minors shown but not offered) and share sheets, reloading, withdrawing the grant and reporting from its menu | the manifest form, review | `features/miniapps`, `@tokuly/core/miniapps` ([`docs/miniapps.md`](../miniapps.md)) |
| Everything else | — | the rarer settings, developers, the console | `features/web` |

## Rules that hold everywhere

- **Switching accounts starts the signed-in tree over** (API object,
  realtime connection, query cache, navigation stack), like a page load on
  the web.
- **Everything belongs to the account that started it.** An upload, a post
  in progress, a playback or view report is only ever sent as that account,
  stops when another takes over (the feature's `lifecycle.ts`) and is thrown
  away when the account leaves the device.
- **Location and push are the account's decision on this device.** Nothing
  is sent, and no push token registered, until the account says yes here.
  A stop, a sign-out or a switch tells the server first, written down as
  owed before it is sent; what did not reach it is retried at every start
  (a location stop with its own time, void once the account shares again),
  so the next account never gets the previous one's pushes.
- **Tokens**: the access token in memory, refresh tokens in secure storage.
  A signed-out session's token is kept until the server has ended the
  session and removed its push registrations.
  Once an account left, its API never refreshes (`lib/api.ts`): only a call
  with the access token it still holds goes out, any other is refused
  (`ACCOUNT_LEFT`). A sign-out waits behind a switch on its way and ends the
  account that was in use when it was asked.
- **Limits come from the server**: the longest recording per purpose
  (stories 60 s, shorts 3 min) is shown before recording; a refusal shows
  the server's reason in ja/en.
- **Timelines do not reload by themselves**: a realtime hint or the app
  coming back reads the newest page, and a pill says how many wait on top.
- **Gifts** carry one idempotency key per attempt, so a lost answer never
  pays twice.
- What a push shows on the lock screen is the account's preview setting,
  applied by the server (`docs/events/notify.md`).

## Web screens

What is not native opens in a web view, signed in as the account in use. It
plugs in through the seams ([`seams.md`](seams.md)), so pushes, inbox entries
and deep links to web-only paths open there too.

- Sign-in is the identity domain's hand-off: a one-time code
  (`CreateWebHandoff`, 60 seconds, bound to a verifier the first load sends
  in a header) loaded at `/api/auth/handoff?code=…`. The app's tokens never
  reach the web view, and the web session ends with the app's.
- The web view is incognito. Everything web views stored is removed before
  one opens, when the last one closes, before every switch or sign-out
  (`modules/tokuly-web-data`); the app's own API calls send no cookies.
- Links to anywhere else open in the system browser.
- Features move out of `features/web/features.ts` and `links.ts` as they
  become native.

## Builds

- FCM needs `GOOGLE_SERVICES_JSON` (the path of `google-services.json`);
  store builds for iOS set `EXPO_PUBLIC_APNS_ENV=production`.
- The open-source notices (Settings → licences) are written at build time
  by `scripts/licenses.js` to `src/generated/licenses.json` (not checked
  in); native modules add theirs under `modules/*/notices`.

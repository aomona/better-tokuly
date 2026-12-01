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
| `/settings/account` | — | ない | email (change, verify), password, time zone and language |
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

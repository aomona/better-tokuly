# Product

Tokuly is a super app with a live map of your friends at its centre: location sharing, chat, notes, video, live and
shorts. It is a rebuild of the original Tokuly, modelled on Bump / Zenly. What each domain does:
[`docs/domains/`](domains/).

## Who it is for

- **High-school students and Gen Z in Japan first.** School life, friend groups, 推し活, streaks, anonymous
  questions, study sessions, hanging out in voice rooms. Playful by default (the ドパガキ度 setting scales how much),
  safe by default: friends-only audiences, ghost mode, reporting on everything, anonymity that never shields abuse
  from moderators.
- **Every generation.** Nothing requires knowing the slang; families use the map, places and safety features
  without touching the rest.
- **Engineers.** Every feature is an API (Connect RPC / gRPC) with personal tokens, OAuth apps, bots and webhooks;
  custom emoji, rich text markup, themes, keyboard-driven screens; self-hostable with one `docker compose up`
  ([`docs/operate/`](operate/)).

## Inspirations

The original Tokuly (everything it had), Bump / Zenly (the map), LINE (chat, stamps), Instagram (stories, close
friends, photo grid), Twitter / X (timeline, quotes, trends, communities, audio rooms), Misskey (custom emoji,
reactions, markup, antennas, channels, clips, federation), YouTube / Twitch / TikTok (video, live, shorts), BeReal
(POV, the daily moment), 質問箱 / Gas (anonymous questions, compliment polls), Studyplus (study logs), 調整さん
(date polls), Discord (communities, always-on voice rooms).

## Rules

Every feature, in every app and every domain, follows these.

- **Parity.** Every feature of the original Tokuly is carried over. Look and implementation are free: this is a
  rebuild, not a clone.
- **UI copy** is Japanese first, English second, in a casual, friendly, exclamatory voice (「友達と位置情報共有を
  楽しもう!」).
- **Minors.** Accounts under 18 get privacy-protective defaults, decided from the age on the day the birthdate is
  given and stored, never recomputed: found and asked to be friends by friends of friends only, notes for followers,
  nearby discovery off. They may loosen them, but discovery and friend requests go no wider than friends of friends
  until the 18th birthday. An answer under 13 makes the account "too young": it can only read why and delete itself,
  and sign-up refuses it. Details: [`docs/domains/identity.md`](domains/identity.md).
- **Third parties never get internal IDs.** Mini apps and bots get a per-app pseudonymous ID with at most a display
  name and avatar, no handle, and no minors' data beyond that. Federation publishes only the `@handle@host` address
  the person opted in to publish, with a random actor ID.
- **Bot consent.** Other people's words reach an AI provider only with their consent, and a member's settings are
  never visible to the group (silence, with a hint shown only to that member).
- **Coins in store builds.** Whether store builds sell coins (store billing, or no purchase entry) is decided before
  the first store release; no store build sells them without that decision.
- **The app is the web made native.** Every user-facing feature the web has, the app has too, at the same level of
  finish (uploading videos, going live from the phone, buying coins included). A web feature without its app
  counterpart is a gap to schedule, not a choice. Android is checked first. The status per route:
  [`docs/develop/mobile-parity.md`](develop/mobile-parity.md); the rules every mobile feature follows:
  [`docs/develop/mobile.md`](develop/mobile.md).

### Web-only

The list is short and fixed: the deck, the command palette, the theme editor, the API explorer, and the admin and
developer pages. Nothing else stays web-only.

# Mobile: rules every feature follows

What a feature of the phone app ([`apps/mobile`](../../apps/mobile/README.md)) must hold to
beyond its own screens: accounts, consent, tokens, what opens on the web, and builds. How a
feature plugs in is in the app's README; the app is the web made native, and what is web-only on
purpose is listed in [`product.md`](../product.md#web-only). Paths are under `apps/mobile/src/`.

## Accounts

Several accounts live on one phone (a main one, a 裏垢, a creator account), and one must never
speak, be seen or be notified as another. Every switch, added account and sign-out starts the
signed-in tree over (API object, realtime connection, query cache, navigation stack), like a
page load on the web, which takes care of what a feature shows. What a feature sends by itself
is its own duty:

- **Capture the account before the first await.** `api()` is whoever is signed in now; after an
  await that may be someone else. Take `currentAccount()` (`features/session/account.ts`) first,
  make every request of that piece of work with it, and ask `isActive(account)` or
  `ensureActive(account)` after each await. State in secure storage is kept per user or session
  ID, never "the current one".
- **Writes go through `asAccount`** (`features/session/as-account.ts`): the answer, or the
  refusal, of a write belongs to the account that sent it, and once another has taken over it is
  dropped instead of applied to the next account. Every mutation has a test that switches
  accounts mid-request.
- **Leave in `lifecycle.ts`.** `beforeLeave(account)` runs while the leaving account's session
  still works: stop sending, wait for what is in flight, tell the server. A hook has three
  seconds (`LEAVE_TIMEOUT_MS`); after that the account leaves anyway and the hook goes on under
  the next account, so every request it makes goes through `account.api`, never `api()` after an
  await.
- **Owed work.** What must reach the server and could not is written down before it is tried,
  by session or user ID, and retried until it goes through: at the next start as that account, or
  at once with `asParked(sessionId, work)` (`features/session/parked.ts`). The model is
  `features/notifications/push.ts` and `features/map/sharing.ts`.
- **A session that left for good** is resumed once more before the server ends it:
  `beforeEnd(session)` takes back what the feature left on the server for it, and throwing keeps
  the session aside for the next start. What a feature keeps on the device for an account is
  dropped once `accountsOnDevice()` does not list the session.
- **Nothing stays in memory.** A store outside the signed-in tree (friends' positions, who is
  typing) is emptied in `forget()` of `lifecycle.ts`, which runs after every leave, before the
  next account's screens mount.
- **Everything belongs to the account that started it.** An upload, a post in progress, a
  playback or view report is only ever sent as that account, stops when another takes over, and
  is thrown away when the account leaves the device.

## Tokens

- The access token lives in memory, refresh tokens in secure storage. Nothing but
  `features/session` reads the vault's tokens, and parked tokens go through one queue: a
  refresh token sent twice revokes its session, so work as a parked account is `asParked`.
- Once an account has left, its API never refreshes (`lib/api.ts`): only a call with the access
  token it still holds goes out, and any other is refused (`ACCOUNT_LEFT`). A sign-out waits behind
  a switch on its way and ends the account that was in use when it was asked.
- A signed-out session's token is kept until the server has ended the session and removed its push
  registrations.

## Consent

Location and push are the account's decision on this device. Nothing is sent, and no push token
is registered, until the account says yes here. A stop, a sign-out or a switch tells the server
first, written down as owed before it is sent, and what did not reach it is retried at every start
(a location stop with its own time, void once the account shares again), so the next account never
gets the previous one's pushes. What a push shows on the lock screen is the account's preview
setting, applied by the server ([`domains/notify.md`](../domains/notify.md#notifications)).

## Screens and data

- **Limits come from the server.** The longest recording per purpose is shown before recording,
  and a refusal shows the server's reason in Japanese or English.
- **Timelines do not reload by themselves.** A realtime hint or the app coming back reads the
  newest page, and a pill says how many wait on top; what the realtime hint guarantees is
  [`domains/realtime.md#client-contract`](../domains/realtime.md#client-contract).
- **Lists pull to refresh through the shared control** (`lib/pull-refresh.tsx`), not a hand-made
  `RefreshControl`.
- **Gifts and purchases** carry one idempotency key per attempt, so a lost answer never pays
  twice.

## Web screens

What is not native opens in a web view, signed in as the account in use (`features/web`). It
plugs in through the same seams as a native feature, so pushes, inbox entries and deep links to
web-only paths open there too. A feature that becomes native leaves `features/web/features.ts` and
`features/web/links.ts`; the route-by-route state is in [`mobile-parity.md`](mobile-parity.md).

- Sign-in is the identity domain's hand-off: a one-time code (`CreateWebHandoff`, valid for 60
  seconds, bound to a verifier the first load sends in a header) loaded at
  `/api/auth/handoff?code=…`. The app's tokens never reach the web view, and the web session ends
  with the app's.
- The web view is incognito. Everything web views stored is removed before one opens, when the
  last one closes, and before every switch or sign-out (`modules/tokuly-web-data`); the app's own
  API calls send no cookies.
- Links to anywhere else open in the system browser.

## Builds

- FCM needs `GOOGLE_SERVICES_JSON` (the path of `google-services.json`); without it the build has
  no push and says so. Store builds for iOS set `EXPO_PUBLIC_APNS_ENV=production`.
- The open-source notices (Settings → licences) are written at build time by
  `scripts/licenses.js` to `src/generated/licenses.json` (not checked in); native modules add
  theirs under `modules/*/notices`.
- Invite links open the app on Android only for a build whose server names its signing key
  ([`operate/configuration.md`](../operate/configuration.md)); the web page's button opens
  `tokuly://invite/<code>` otherwise.

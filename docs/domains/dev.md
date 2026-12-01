# dev — 開発者プラットフォーム

Crate `tokuly-dev`, migrations `2400`–`2405` (`2400_dev.sql`, `2401_dev_mini_apps.sql`, OAuth store and consent
tables), API `tokuly.dev.v1` (`TokenService`, `AppService`, `AuthorizationService`, `BotService`, `WebhookService`,
`ReferenceService`, `UsageService`, `MiniAppService`, `MiniAppReviewService`). Depends on `identity`.

The whole API is open to the people who use it: personal access tokens, OAuth 2.1 applications (authorization code
with PKCE; device code for CLIs) with a consent screen, bots, signed webhooks, an API reference generated from the
proto files and served by the server, per-token usage statistics, and mini apps (an application's web page opened
inside Tokuly: [mini apps](../develop/miniapps.md)).

## Behaviour

**How a token authenticates.** `Authorization: Bearer tkl_…` goes through the core auth middleware
(`tokuly_core::api_tokens`) to this crate's verifier (Valkey, then PostgreSQL), then a per-credential rate limit and
the scope check of the RPC, and the handler sees an `AuthContext` with the account's ID, no roles and the token.

- Secrets are `tkl_<kind>_<body><checksum>`: `pat` personal access token, `bot` bot token, `cs` client secret, `whs`
  webhook signing secret; OAuth credentials (`oat`, `ort`, `oac`, `odc`) carry the `oauth-as` credential. Only a keyed
  hash is stored (webhook secrets encrypted; OAuth records sealed).
- **Scopes** are `<domain>:read` / `<domain>:write`. What each RPC needs is listed RPC by RPC in
  `tokuly_core::api_access`; an RPC not listed cannot be called with a token (`TOKEN_NOT_ALLOWED`), and a test walks
  the descriptor set and fails for any RPC without a line. The catalogue with the wording shown to people is
  `tokuly_dev::scopes`; it offers exactly the scopes some listed RPC needs.
- **Second scopes.** What carries location (map stories, the activity feed, `GetProfile`, nearby discovery) also needs
  `geo:read`; the notification inbox also `chat:read` and `geo:read`; whatever spends coins also `wallet:write`;
  `ListFriendStreams` and `ListFriendsInRooms` also `social:read`.
- **Session only:** signing in, credentials, linked services, account deletion and export, purchases and payouts, SOS,
  revealing an anonymous author, everything staff, stream keys and ingest URLs, going on air, overlay widgets
  (their tokens are secrets), whatever returns LiveKit credentials (so no token sits in a room), and in this domain
  everything except reading webhooks, deliveries, usage and the reference. No token is handed a playback token for a
  restricted stream. `live:read` and `spaces:read` show who is inside and are marked sensitive.
- **Caching and revocation.** A verified token is cached briefly (`dev:tok:<hash>`); revocation, bans noticed through
  events, bot switches and application takedowns remove the entry, so they apply to the next request. A password change
  is noticed when the entry expires (see events). A streaming response is cut off when its token is revoked or
  expires (re-verified periodically).
- **Refusals.** A token is refused while the account it acts as, or the person who made it, is suspended; an OAuth
  token also while the application is disabled or its owner is suspended or under the minimum age (nothing revoked: it
  works again from that birthday). To everyone but its owner such an application does not exist (`CLIENT_NOT_FOUND`,
  `APP_NOT_FOUND`, `invalid_client`). Whatever may be used once (authorization code, device approval, refresh token) is
  taken in one atomic step, and answers do not distinguish an unknown secret from an expired, spent or foreign one.
- Per-account counts of tokens, applications, bots and webhooks are enforced under an advisory lock on the inserting
  transaction. Requests made with tokens also follow `TOKULY_RATE_LIMITS` (switching it off switches the per-token
  limit off).

**Webhooks.** A webhook belongs to an account (person or bot) and receives that account's events. The catalogue is
`tokuly_dev::webhooks::EVENT_TYPES` (notifications, friends, chat, map alerts, channels, notes, comments, reactions,
wallet balance, account updates, `ping`); each type names its source topic or notification kind and the scopes needed
to read its deliveries. Creating, changing, deleting, pinging and replaying take a session; a token with `dev:read`
lists webhooks and reads deliveries of event types whose scopes it holds. A delivery goes to the webhook's current URL,
so a corrected address receives what was waiting.

- A delivery is `POST <url>` with `{ id, type, time, data }`; for a domain event `data` is its payload as documented
  by the emitting domain, for a notification it is the request (kind, actor, title and body in both languages, path,
  image, subject, data). Notifications are taken **before** notify applies the recipient's mutes and category
  switches: a webhook hears every notification addressed to its account.
- Headers: `Tokuly-Event`, `Tokuly-Delivery`, `User-Agent: Tokuly-Webhooks/1.0` and `Tokuly-Signature:
  t=<unix seconds>,v1=<hex>[,v1=<hex>]` with `v1 = HMAC-SHA256(secret, "<t>.<body>")` (two while a rotated secret
  overlaps). Receivers verify one `v1` and refuse timestamps more than minutes off;
  `tokuly_dev::delivery::verify_signature` is the reference.
- Any 2xx in time is success; redirects are failures and never followed. A failed attempt is retried with a
  fourfold-growing pause up to a maximum number of attempts. A webhook whose recent attempts all failed over a long
  enough time is disabled: waiting deliveries are settled as failed and its owner notified, exactly once.
- Only `https` URLs, connected to an address verified public when resolved (no loopback, private, link-local, CGNAT,
  multicast or reserved ranges), without proxy. All webhooks of one person (bots included) may send a capped number of
  deliveries a minute to one host; the rest are dropped, not queued, so webhooks cannot be aimed at someone's server
  as a flood.
- Webhooks of suspended accounts, switched-off bots and bots whose owner is suspended receive nothing. The fan-out
  keeps the set of subscribed event types in memory, so an event nobody subscribes to costs no query.

**Bots.** A bot is an account in identity's `users` table (no email, no password; created through
`tokuly_identity::bots::create_bot_account`) plus a `dev_bots` row naming its owner. A bot token cannot hold wallet
scopes, and write scopes only for `identity`, `media`, `notify`, `search` and `feed` (`SCOPE_NOT_FOR_BOTS`; also at
verification): a bot earns and spends nothing and can address nobody. What a bot sent stays with its recipients, who can
still report it, so the `dev_bots` row of a deleted bot is kept, marked deleted, for the retention
(`Dev::bot_owner` answers meanwhile). A bot suspended by moderation cannot be deleted by its owner (`BOT_SUSPENDED`),
nor an application disabled by moderation (`APP_DISABLED`); both keep their place in the owner's allowance.

**Handing a bot over.** The owner offers a bot to one person (`OfferBotTransfer`), who accepts (`AcceptBotTransfer`)
or declines (`CancelBotTransfer`, which also withdraws an offer).

- An offer lasts 7 days; a new offer of the same bot replaces the open one. `RECIPIENT_NOT_FOUND` towards the owner,
  a bot, a suspended account and anyone in a block with the owner; accepting asks again (`TRANSFER_NOT_FOUND`).
- Acceptance happens exactly once in one transaction: the bot must still be the offerer's and not suspended, the
  receiver must have room (`TOO_MANY_BOTS`).
- **The previous owner loses control at once:** the bot's webhooks are deleted, every token of the bot is revoked
  (`bot_transferred`), and a bot token whose creator is not the bot's owner is never accepted. Profile, followers and
  posts stay with the bot.
- **The new owner inherits what the bot received** (direct messages, inbox, notes); the offer and accept screens say
  so, and every direct conversation of the bot gets a server notice once per hand-over (「このボットの持ち主が変わったよ」 /
  "This bot has a new owner").
- Accepted offers are the record of who owned a bot before (`Dev::bot_owner_at(bot, time)`), kept for the retention, so
  a report about something the bot did leads to whoever ran it then.

**Audit.** Token, application and bot actions are written to the account's security log through identity
(`API_TOKEN_CREATED`, `API_TOKEN_REVOKED`, `BOT_TOKEN_CREATED`, `APP_AUTHORIZED`, `APP_ACCESS_REVOKED`,
`APP_SECRET_ROTATED`).

**Analytics** `dev.api.request`: one per request made with an API token (subject token, app or bot; `value` the
milliseconds; `props = { procedure, error }`; no owner). `UsageService.GetUsage` reads it.

## For other domains

```rust
Dev::new(core, identity, DevConfig) -> anyhow::Result<Dev>   // registers the token verifier, the APP subject, the exporter
dev.register(router) -> connectrpc::Router
dev.http_routes() -> axum::Router                              // merge into the API router, inside the auth middleware
dev.spawn_workers()

// Bridges the server hands in (backend/crates/server/src/bridges.rs):
dev.set_images(Arc<dyn tokuly_dev::ImageStore>)                // media: image(uploader, asset) / hold / release, for icons and avatars
dev.set_conversation_notices(Arc<dyn ConversationNotices>)     // chat: post a server notice to a bot's direct conversations, once per key
dev.set_friendships(Arc<dyn Friendships>)                      // social graph: friends_among(user, candidates), for mini apps

dev.bot_owner(bot_id) -> AppResult<Option<Uuid>>                // for moderation; also bots deleted within the retention
dev.bot_owner_at(bot_id, time) -> AppResult<Option<Uuid>>
dev.set_app_rate_tier(app_id, "standard" | "elevated") -> AppResult<()>
```

Worker bodies (`fan_out`, `on_account_event`, `deliver`, `queue_due_deliveries`) are public for tests. Also public:
`tokuly_dev::{scopes, secrets, delivery, webhooks}` (scope catalogue, secret formats, signatures, the event-type
catalogue). No event is emitted in identity's name: a bot is not announced as `identity.user.created`.

HTTP routes (`Dev::http_routes()`): `POST /oauth/token` (RFC 6749: `authorization_code` with PKCE `S256` required,
`refresh_token` with rotation, reuse revokes the family, and the device-code grant; a grant of a suspended account is
`invalid_grant`), `POST /oauth/revoke` (RFC 7009), `POST /oauth/introspect` (RFC 7662, for a mini app's server to learn
who signed in: it answers only the app's own sign-in tokens, with a per-app subject, never Tokuly's ID),
`POST /oauth/device_authorization` (RFC 8628, only for applications registered with `device_flow`; approval at
`<public url>/device`), `GET /.well-known/oauth-authorization-server` (RFC 8414; issuer `<public url><api path prefix>`)
and `GET /reference/descriptor.binpb` (the `FileDescriptorSet` of the whole API). The protocol is `oauth-as`'s; its
records are in `dev_oauth_*`. The authorization endpoint is the web app's page `/oauth/authorize`, driven by
`AuthorizationService`.

## Events

Payload structs are in `tokuly_dev::events`.

Emitted:

- `dev.token.created` — a personal (`pat`) or bot token was created; `user_id` is the account it acts as. Actor: the
  creator.
- `dev.token.revoked` — carries `reason`: `owner`, `password_changed`, `banned`, `bot_deleted`, `bot_transferred`,
  `operator` (`tokuly sessions revoke-all`). Actor: the owner, or none.
- `dev.app.created` / `.updated` / `.deleted` — an OAuth application was registered, edited or deleted (deletion also
  when its owner's account is deleted; then without actor). `dev.app.disabled` — moderation took it down.
- `dev.authorization.granted` — a user approved an application (consent screen or device page), with the scopes just
  approved. `dev.authorization.revoked` — withdrawn; `reason` is `user` or `banned`. Not emitted for a token family
  revoked on its own (replayed code or refresh token), nor per user when an application is deleted.
- `dev.bot.created` / `.updated` / `.deleted`; `dev.bot.transferred` — handed over to `to_id`, who accepted.
- `dev.webhook.disabled` — deliveries kept failing.
- `subject.deleted` — an application was deleted (`SUBJECT_TYPE_APP`), next to `dev.app.deleted`.

Consumed:

- Consumer `dev-accounts` (`Dev::on_account_event`; every branch gives the same result run twice or late, since what a
  ban or password change revokes is what existed when it happened, `occurred_at`):
  - `identity.user.banned` — revokes every token the account created (its own and its bots') and every token acting as
    it, and its authorizations of applications existing at that moment. Unbanning restores nothing; the tokens of
    applications the account owns are refused while it is suspended.
  - `identity.user.unbanned` — nothing restored; what was not revoked is judged afresh at once instead of when the
    cached refusal expires.
  - `identity.user.password_changed` — revokes every personal and bot token the account created before the change.
    Identity does not emit this event: until it does, each token remembers a fingerprint of its creator's password
    hash and tokens made under another password are revoked when next verified against the database.
  - `identity.user.birthdate_given` — credentials are judged afresh: while the account is under the minimum age
    (`Identity::too_young`) its tokens, its bots' tokens, what it granted to applications and the tokens of
    applications it owns are refused like revoked ones (an application learns nothing about the age), and its webhooks
    and its bots' receive nothing. Nothing is revoked. See [product rules](../product.md#rules).
  - `identity.user.deleted` — deletes the account's tokens, applications (with every user's authorization of them and
    their mini apps), the authorizations and mini-app grants it gave, its webhooks with logs, and its bots (whose
    accounts are then deleted through identity). For a bot account the record of who owned it is kept.
  - `dev.bot.transferred` — its own event: every direct conversation of the bot gets the new-owner notice, keyed on the
    event ID so a redelivery posts nothing new; nothing happens without the chat bridge.
  - `admin.content.removed` — `SUBJECT_TYPE_APP`: the application is disabled (`AppStatus.DISABLED`, the reason shown to
    its owner), its tokens stop at once, its owner is notified. Other subject types are ignored.
- Consumer `dev-webhooks`: the webhook source topics (the catalogue above), stored as deliveries for the webhooks that
  subscribed.

## Notifications

System notices (no actor, inbox + push):

| Kind | Recipient | When |
|---|---|---|
| `dev.token_created` | the account | A personal access token was created for it. |
| `dev.app_authorized` | the user | They gave an application access for the first time. |
| `dev.app_disabled` | the application's owner | Moderation disabled the application. |
| `dev.webhook_disabled` | the webhook's owner (a bot's owner) | Deliveries kept failing and the webhook was disabled. |
| `dev.mini_app_reviewed` | the application's owner | Staff approved or rejected their mini app (the note says why). |
| `dev.bot_transfer_offered` | the person a bot is offered to | Somebody offers them a bot; actor: the owner. |

## Background work

`Dev::spawn_workers`: the two consumers; job `dev.webhook.deliver` (`DeliverJob { delivery_id }`, one attempt at a
delivery, claimed in the database first so it is idempotent); a retry sweep every 15 s that queues deliveries whose next
attempt is due; hourly housekeeping (delivery log past its retention, OAuth token pairs that are used up, the
ownership records of bots deleted past the retention). Attempts at one webhook are settled one at a time (row lock), so
a webhook is disabled and its owner told exactly once and an attempt in flight meanwhile is recorded but not retried.

## Registrations

- Token verifier for `tkl_` secrets (`tokuly_core::api_tokens`); subject resolver for `SUBJECT_TYPE_APP`; data exporter.
- `MiniAppReviewService` needs the `moderator` role; the mini app rules are in [mini apps](../develop/miniapps.md).

## Settings

`TOKULY_DEV_*`: per-account caps (tokens, applications, bots, bot tokens, webhooks), the request rate tiers
(`standard`, `elevated`), OAuth lifetimes (access token, refresh token, authorization code, device code and poll
pause), the rotated-secret overlap, the webhook delivery numbers (timeout, attempts, retry pause, disabling thresholds,
per-host rate, log retention), the retention of bot ownership records, and two development-only switches that make
startup fail in production (`TOKULY_DEV_WEBHOOK_ALLOW_PRIVATE`, `TOKULY_DEV_MINI_APP_ALLOW_LOOPBACK`). Keys and
defaults are in `tokuly.example.toml`.

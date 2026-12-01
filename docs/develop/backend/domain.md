# Writing a domain

A domain is one crate under `backend/crates/<domain>`, one proto package and one migration range
([`backend/README.md`](../../../backend/README.md)). Stay inside it: other domains are reached through
[direct calls or events](cross-domain.md), never by editing their code or tables.

## Shape

```rust
pub struct Chat(Arc<ChatInner>);            // cheap Clone, Deref to inner
impl Chat {
    pub fn new(core: Core, identity: Identity, cfg: ChatConfig) -> anyhow::Result<Self>;
    pub fn register(&self, router: connectrpc::Router) -> connectrpc::Router;   // add every service
    pub fn spawn_workers(&self);            // event consumers, jobs, timers (worker processes only)
}
```

Settings are a `#[derive(clap::Args)]` struct the server flattens into its command line
([settings](settings.md)).

The server wires a domain in `crates/server/src/app.rs`: its config in `DomainConfigs`, construction in
`Domains::new` (in dependency order; before `Engagement` when it registers a subject resolver), `register`,
`spawn_workers`, and plain HTTP routes in `api_router` when it has any. What a domain needs from one it must
not depend on is a small trait of its own that `crates/server/src/bridges.rs` implements.

Every new RPC gets a line in `crates/core/src/api_access.rs`: the scope an API token needs to call it, and
whether a caller without an account may (`Anyone`) or not (`SignedIn`, refused before the request is read).
The table fails closed, an RPC missing from it cannot be called with a token, and a test in `tokuly-dev`
fails without the line.

## Handlers

```rust
use tokuly_core::prelude::*;        // Core, AppError, AppResult, handle, ok, bail!, ensure!, parse_id, ts, Page, Uuid, CtxExt…

#[protovalidate_buffa::connect_impl]     // checks the request's buf.validate rules first
impl ChatService for Chat {
    async fn get_thing(&self, ctx: RequestContext, request: ServiceRequest<'_, GetThingRequest>) -> ServiceResult<GetThingResponse> {
        handle(async {
            let user_id = ctx.user_id()?;                       // ctx.maybe_user_id()? for public RPCs
            let thing_id = parse_id(request.thing_id)?;
            ensure!(self.can_see(user_id, thing_id).await?, not_found, "THING_NOT_FOUND", "thing not found");
            ok(GetThingResponse { thing: self.load(thing_id).await?.into(), ..Default::default() })
        })
        .await
    }
}
```

- A service of a package with `buf.validate` rules carries `#[protovalidate_buffa::connect_impl]`
  (`tokuly-proto`'s tests check it); its handlers see only requests that meet the rules
  ([validation](../validation.md)).
- Wrap the body in `handle(async { … }).await` and end with `ok(…)`: inside it `?` works on `sqlx`, cache,
  bus and any other error.
- `request` derefs to a zero-copy view (`&str`, `Option<&str>`, `MessageFieldView`, `RepeatedView`). For
  nested messages, oneofs or owned data, `request.to_owned_message()`.
- `MessageField<T>`: build with `value.into()`, read with `.as_option()`. Enums: `Kind::KIND_A.into()`, read
  with `.as_known()`. End struct literals with `..Default::default()`.

## Errors

`AppError::{invalid, not_found, already_exists, denied, unauthenticated, precondition, rate_limited,
unavailable, unimplemented}(REASON, message)`, or `bail!(kind, "REASON", "text {x}")` and
`ensure!(cond, kind, "REASON", "text")`. The reason reaches the client in `x-tokuly-error` and is listed in
the RPC's proto comment ([proto](../proto.md)). Never leak whether something private exists: prefer
`not_found`, and give the same answer whatever another account's state is.

## Authorization

Authorization lives in the domain, never in clients. Check ownership on every mutation and visibility on
every read. Product-wide rules (minors, third parties, bots) are in [`docs/product.md`](../../product.md#rules).

## Rate limits

Rate-limit anything one account can repeat to hurt others or the server:
`core.cache.rate_limit("key:{user}", max, window).await?`. For per-address limits use `ctx.client().ip`: the
TCP peer, or the client named in `X-Forwarded-For` when the peer is a trusted proxy
(`tokuly_core::proxies`). The auth middleware also counts every RPC per account, address and IPv6 /48
(`tokuly_core::request_limits`): a floor, not a replacement for your own limit. `TOKULY_RATE_LIMITS=false`
switches all of them off for browser and load tests.

## Text from the server

Text the server writes for people (notification titles, activity summaries, notices) is given in Japanese
and English: `Localized::new(ja, en)`.

## Libraries first

If a maintained library does it, use it, however thin the feature, unless it is unsuitable (hard to use,
unmaintained, too heavy, wrong licence); say why in the pull request. Search before building, and replace
hand-written code a library covers. Dependencies stay within the licence allow-list (`backend/deny.toml`,
`pnpm audit` in the weekly audit workflow).

Anything a published standard defines (RFC, W3C, WHATWG, Unicode, ISO, IANA registries…) is never
implemented by hand, because hand-written code cannot be shown correct on every edge case: use a library,
even one that duplicates a dependency or needs adapting. Where none exists, the code runs the standard's
official test vectors or conformance suite in CI, and the pull request says so.

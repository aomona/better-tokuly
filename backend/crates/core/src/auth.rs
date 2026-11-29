//! Access tokens and the per-request authentication state.
//!
//! Access tokens are short-lived EdDSA (Ed25519) JWTs. The signing key is
//! derived from the master secret, so the API and the realtime gateway verify
//! each other's tokens without sharing key files.
//!
//! A revoked session's tokens stop working at once, not at expiry: the
//! revocation is written to Valkey (`auth:revoked:<session>`, kept for the
//! lifetime of an access token) and every authenticated request asks Valkey
//! about its session (one `MGET` on the shared multiplexed connection, which
//! also learns whether the account is held as too young). A
//! small in-memory set, fed over the bus and loaded from Valkey when a
//! process starts, answers without the round trip for sessions already
//! known to be revoked, and is what the synchronous [`Tokens::verify`] (the
//! realtime gateway) consults.
//!
//! `tokuly sessions revoke-all` revokes every session made before an instant
//! in one step ([`Tokens::revoke_sessions_made_before`]): session IDs are
//! UUIDv7, so the instant a session was made is in every token of it.
//!
//! The other kind of bearer credential is an API token (`tkl_…`): opaque,
//! long-lived, limited to its scopes. [`auth_middleware`] hands those to
//! [`crate::api_tokens`], which verifies them and enforces scopes and rate
//! limits before a handler runs.
use std::{sync::Arc, time::Duration};

use axum::{extract::Request, middleware::Next, response::Response};
use chrono::Utc;
use dashmap::DashMap;
use ed25519_dalek::{SigningKey, pkcs8::EncodePrivateKey as _};
use jsonwebtoken::{Algorithm, DecodingKey, EncodingKey, Header, Validation};
use serde::{Deserialize, Serialize};
use uuid::Uuid;

use crate::{
    api_tokens::{self, ApiGate, ApiToken, ApiTokens, Guarded, Refusal, Scopes},
    cache::Cache,
    error::{AppError, AppResult},
    keys::Keys,
    request_limits::{RequestGate, RequestLimits},
    time::Time,
};

pub const ACCESS_TOKEN_TTL: Duration = Duration::from_secs(15 * 60);
const ISSUER: &str = "tokuly";

/// The authenticated caller of a request.
#[derive(Debug, Clone)]
pub struct AuthContext {
    pub user_id: Uuid,
    /// The session. For an API token, which has no session, the ID of the
    /// credential ([`ApiToken::id`]): stable and unique, but not a row in
    /// `sessions`.
    pub session_id: Uuid,
    /// Staff roles. Always empty for API tokens.
    pub roles: Vec<String>,
    /// When the access token that proved this identity stops being valid.
    pub expires_at: Time,
    /// The API token making the request, with the scopes that limit it.
    /// `None` for a normal session, which may do everything its user may.
    pub api_token: Option<ApiToken>,
    /// The account is under the minimum age: its session reaches only what
    /// [`reachable_while_too_young`] lets through.
    pub too_young: bool,
}

impl AuthContext {
    /// The caller an API token stands for. Tokens never carry roles, whoever
    /// their account is.
    pub fn from_api_token(token: ApiToken) -> Self {
        Self {
            user_id: token.user_id,
            session_id: token.id,
            roles: Vec::new(),
            expires_at: token.expires_at.unwrap_or(Time::MAX_UTC),
            api_token: Some(token),
            too_young: false,
        }
    }

    /// The scopes limiting this caller; `None` for a session (no limit).
    pub fn scopes(&self) -> Option<&Scopes> {
        self.api_token.as_ref().map(|token| &token.scopes)
    }

    /// Whether the caller may use `scope` (`<domain>:read` / `<domain>:write`).
    /// A session always may. The middleware already checked the scope of the
    /// RPC being called; this is for handlers that reach into another
    /// domain's data on the caller's behalf.
    pub fn allows(&self, scope: &str) -> bool {
        self.scopes().is_none_or(|scopes| scopes.allows(scope))
    }

    /// Whether this is a signed-in session rather than an API token.
    pub fn is_session(&self) -> bool {
        self.api_token.is_none()
    }

    pub fn has_role(&self, role: &str) -> bool {
        self.roles.iter().any(|r| r == role || r == "admin")
    }

    pub fn is_staff(&self) -> bool {
        self.roles.iter().any(|r| r == "admin" || r == "moderator" || r == "staff")
    }
}

/// What the auth middleware learned about a request; stored in request extensions.
#[derive(Debug, Clone)]
pub enum AuthState {
    Anonymous,
    Authenticated(AuthContext),
    /// A token was presented but is expired, malformed or revoked.
    Invalid(&'static str),
}

#[derive(Debug, Serialize, Deserialize)]
struct Claims {
    sub: Uuid,
    sid: Uuid,
    #[serde(default, skip_serializing_if = "Vec::is_empty")]
    roles: Vec<String>,
    /// [`AuthContext::too_young`].
    #[serde(default, skip_serializing_if = "std::ops::Not::not")]
    young: bool,
    iat: i64,
    exp: i64,
    iss: String,
}

/// Issues and verifies access tokens.
#[derive(Clone)]
pub struct Tokens {
    inner: Arc<TokensInner>,
    /// Where revocations are shared between processes; `None` keeps them in
    /// this process only (unit tests).
    revocations: Option<Cache>,
    /// Where [`Tokens::revoke_sessions_made_before`] keeps its instant: one
    /// key per deployment ([`Tokens::in_namespace`]).
    cut_off_key: String,
}

/// How long a revocation must be remembered: until every access token of
/// the session has expired (plus the verification leeway, with margin).
const REVOCATION_TTL: Duration = Duration::from_secs(ACCESS_TOKEN_TTL.as_secs() + 30);
const REVOKED_PREFIX: &str = "auth:revoked:";
const TOO_YOUNG_PREFIX: &str = "auth:young:";
const CUT_OFF_KEY: &str = "auth:made-before";
/// How long [`Tokens::revoke_sessions_made_before`] is remembered: longer
/// than walking every session of the database takes, so that none of them
/// is accepted again before the database has it revoked.
const CUT_OFF_TTL: Duration = Duration::from_secs(7 * 24 * 3600);
/// How long a request waits for Valkey's answer about its session before it
/// goes on with what this process knows.
const REVOCATION_LOOKUP_TIMEOUT: Duration = Duration::from_millis(50);

struct TokensInner {
    encoding: EncodingKey,
    /// The current key first, then the previous secret's (while it is set).
    decoding: Vec<DecodingKey>,
    validation: Validation,
    /// Revoked session IDs → instant after which the entry can be dropped.
    revoked: DashMap<Uuid, Time>,
    /// Accounts held as too young ([`Tokens::hold_too_young`]) → instant
    /// after which the entry can be dropped.
    too_young: DashMap<Uuid, Time>,
    /// Sessions made at or before this instant (Unix milliseconds; 0:
    /// none) are revoked ([`Tokens::revoke_sessions_made_before`]).
    made_before: std::sync::atomic::AtomicI64,
    public_key: [u8; 32],
    /// When "revocations unreadable" was last logged (Unix seconds).
    unreadable_warned_at: std::sync::atomic::AtomicI64,
}

impl Tokens {
    pub fn new(keys: &Keys) -> anyhow::Result<Self> {
        let signing = SigningKey::from_bytes(&keys.derive("jwt/ed25519"));
        let pkcs8 = signing.to_pkcs8_der().map_err(|e| anyhow::anyhow!("failed to encode signing key: {e}"))?;
        let public_key = signing.verifying_key().to_bytes();
        let mut validation = Validation::new(Algorithm::EdDSA);
        validation.set_issuer(&[ISSUER]);
        validation.set_required_spec_claims(&["exp", "iss", "sub"]);
        validation.leeway = 5;
        Ok(Self {
            inner: Arc::new(TokensInner {
                encoding: EncodingKey::from_ed_der(pkcs8.as_bytes()),
                decoding: keys
                    .derive_all("jwt/ed25519")
                    .iter()
                    .map(|seed| DecodingKey::from_ed_der(&SigningKey::from_bytes(seed).verifying_key().to_bytes()))
                    .collect(),
                validation,
                revoked: DashMap::new(),
                too_young: DashMap::new(),
                made_before: std::sync::atomic::AtomicI64::new(0),
                public_key,
                unreadable_warned_at: std::sync::atomic::AtomicI64::new(0),
            }),
            revocations: None,
            cut_off_key: CUT_OFF_KEY.to_owned(),
        })
    }

    /// Shares revocations with every other process through `cache`.
    pub fn with_revocations(mut self, cache: Cache) -> Self {
        self.revocations = Some(cache);
        self
    }

    /// The deployment's processes, of those sharing the Valkey database:
    /// its NATS prefix (tests make their own).
    pub fn in_namespace(mut self, namespace: &str) -> Self {
        if !namespace.is_empty() {
            self.cut_off_key = format!("{CUT_OFF_KEY}:{namespace}");
        }
        self
    }

    /// The Valkey key [`Self::revoke_sessions_made_before`] keeps its
    /// instant in (tests remove it, as a Valkey restarted empty would).
    pub fn cut_off_key(&self) -> &str {
        &self.cut_off_key
    }

    /// Raw Ed25519 public key (for publishing as a JWK).
    pub fn public_key(&self) -> [u8; 32] {
        self.inner.public_key
    }

    /// Issues an access token; returns it with its expiry.
    pub fn issue(&self, user_id: Uuid, session_id: Uuid, roles: &[String]) -> AppResult<(String, Time)> {
        self.issue_claims(user_id, session_id, roles, false)
    }

    /// Issues an access token of an account under the minimum age
    /// ([`AuthContext::too_young`]); it carries no roles.
    pub fn issue_too_young(&self, user_id: Uuid, session_id: Uuid) -> AppResult<(String, Time)> {
        self.issue_claims(user_id, session_id, &[], true)
    }

    fn issue_claims(
        &self,
        user_id: Uuid,
        session_id: Uuid,
        roles: &[String],
        young: bool,
    ) -> AppResult<(String, Time)> {
        let now = Utc::now();
        let expires = now + ACCESS_TOKEN_TTL;
        let claims = Claims {
            sub: user_id,
            sid: session_id,
            roles: roles.to_vec(),
            young,
            iat: now.timestamp(),
            exp: expires.timestamp(),
            iss: ISSUER.to_owned(),
        };
        let token = jsonwebtoken::encode(&Header::new(Algorithm::EdDSA), &claims, &self.inner.encoding)
            .map_err(|e| AppError::internal(anyhow::anyhow!("jwt encode: {e}")))?;
        Ok((token, expires))
    }

    /// Verifies a token and returns who it belongs to.
    pub fn verify(&self, token: &str) -> Result<AuthContext, &'static str> {
        use jsonwebtoken::errors::ErrorKind;
        let mut decoded = Err(ErrorKind::InvalidSignature.into());
        for key in &self.inner.decoding {
            decoded = jsonwebtoken::decode::<Claims>(token, key, &self.inner.validation);
            if !matches!(&decoded, Err(e) if *e.kind() == ErrorKind::InvalidSignature) {
                break;
            }
        }
        let data = decoded.map_err(|e| match e.kind() {
            ErrorKind::ExpiredSignature => "TOKEN_EXPIRED",
            _ => "TOKEN_INVALID",
        })?;
        if self.is_revoked(data.claims.sid) {
            return Err("SESSION_REVOKED");
        }
        Ok(AuthContext {
            user_id: data.claims.sub,
            session_id: data.claims.sid,
            roles: data.claims.roles,
            expires_at: chrono::DateTime::from_timestamp(data.claims.exp, 0).unwrap_or_default(),
            api_token: None,
            too_young: data.claims.young || self.is_too_young(data.claims.sub),
        })
    }

    /// Holds the access tokens `user_id` has already to what an account
    /// under the minimum age reaches ([`AuthContext::too_young`]), in this
    /// process and (through Valkey) in every other one, for as long as such
    /// a token lives: the account has just become too young, and the tokens
    /// issued from now on say so themselves. Every token of the account is
    /// held for that quarter of an hour, one issued on the birthday that
    /// ends it included. [`crate::Core::hold_too_young`] also tells running
    /// processes over the bus.
    pub async fn hold_too_young(&self, user_id: Uuid) {
        self.mark_too_young(user_id);
        if let Some(cache) = &self.revocations
            && let Err(e) = cache.set_string(&format!("{TOO_YOUNG_PREFIX}{user_id}"), "1", Some(REVOCATION_TTL)).await
        {
            tracing::warn!(error = %e, %user_id, "too-young hold not stored in Valkey");
        }
    }

    /// [`Self::hold_too_young`] in this process only (what its broadcast does).
    pub fn mark_too_young(&self, user_id: Uuid) {
        self.inner.too_young.insert(user_id, Utc::now() + REVOCATION_TTL);
        if self.inner.too_young.len() > 10_000 {
            let now = Utc::now();
            self.inner.too_young.retain(|_, until| *until > now);
        }
    }

    /// Whether the tokens of `user_id` are held ([`Self::hold_too_young`]),
    /// as far as this process knows.
    pub fn is_too_young(&self, user_id: Uuid) -> bool {
        self.inner.too_young.get(&user_id).is_some_and(|until| *until > Utc::now())
    }

    /// Revokes a session for the remaining lifetime of its tokens, in this
    /// process and (through Valkey) in every other one, for their next
    /// request. [`crate::Core::revoke_session`] also tells running processes
    /// over the bus.
    pub async fn revoke(&self, session_id: Uuid) {
        self.revoke_session(session_id);
        if let Some(cache) = &self.revocations
            && let Err(e) = cache.set_string(&format!("{REVOKED_PREFIX}{session_id}"), "1", Some(REVOCATION_TTL)).await
        {
            tracing::warn!(error = %e, %session_id, "session revocation not stored in Valkey");
        }
    }

    /// What Valkey says about a revocation of the session. The same round
    /// trip learns whether the account is held as too young
    /// ([`Self::is_too_young`] says so afterwards).
    async fn revocation(&self, session_id: Uuid, user_id: Uuid) -> Revocation {
        let Some(cache) = &self.revocations else { return Revocation::Absent };
        let mut conn = cache.conn();
        let mut mget = redis::cmd("MGET");
        mget.arg(format!("{REVOKED_PREFIX}{session_id}"))
            .arg(format!("{TOO_YOUNG_PREFIX}{user_id}"))
            .arg(&self.cut_off_key);
        let lookup = mget.query_async::<(Option<String>, Option<String>, Option<i64>)>(&mut conn);
        match tokio::time::timeout(REVOCATION_LOOKUP_TIMEOUT, lookup).await {
            Ok(Ok((revoked, too_young, made_before))) => {
                if too_young.is_some() {
                    self.mark_too_young(user_id);
                }
                if let Some(millis) = made_before {
                    self.mark_made_before(millis);
                }
                if revoked.is_none() {
                    return if self.is_revoked(session_id) { Revocation::Revoked } else { Revocation::Absent };
                }
                self.revoke_session(session_id);
                Revocation::Revoked
            }
            Ok(Err(e)) => {
                self.warn_unreadable(&e.to_string());
                Revocation::Unknown
            }
            Err(_) => {
                self.warn_unreadable("no answer in time");
                Revocation::Unknown
            }
        }
    }

    /// Logs that Valkey could not be asked, at most once a minute per process.
    fn warn_unreadable(&self, error: &str) {
        use std::sync::atomic::Ordering;
        let now = Utc::now().timestamp();
        let last = self.inner.unreadable_warned_at.load(Ordering::Relaxed);
        if now - last >= 60
            && self.inner.unreadable_warned_at.compare_exchange(last, now, Ordering::Relaxed, Ordering::Relaxed).is_ok()
        {
            tracing::warn!(error, "session revocations unreadable; checked in memory only (logged once a minute)");
        }
    }

    /// Loads the revocations other processes stored, so that a process that
    /// just started (and missed their broadcasts) knows them too.
    pub async fn load_revocations(&self) -> anyhow::Result<usize> {
        use futures::StreamExt as _;
        let Some(cache) = &self.revocations else { return Ok(0) };
        let mut conn = cache.conn();
        let keys: Vec<String> = {
            let mut iter =
                redis::AsyncCommands::scan_match::<_, String>(&mut conn, format!("{REVOKED_PREFIX}*")).await?;
            let mut keys = Vec::new();
            while let Some(key) = iter.next().await {
                keys.push(key?);
            }
            keys
        };
        let ids: Vec<Uuid> = keys.iter().filter_map(|key| key.strip_prefix(REVOKED_PREFIX)?.parse().ok()).collect();
        for id in &ids {
            self.revoke_session(*id);
        }
        self.sessions_revoked_before().await.map_err(|e| anyhow::anyhow!("{e}"))?;
        Ok(ids.len())
    }

    /// Marks a session as revoked in this process only, for the remaining
    /// lifetime of its tokens (what a revocation broadcast does).
    pub fn revoke_session(&self, session_id: Uuid) {
        self.inner.revoked.insert(session_id, Utc::now() + REVOCATION_TTL);
        if self.inner.revoked.len() > 10_000 {
            let now = Utc::now();
            self.inner.revoked.retain(|_, until| *until > now);
        }
    }

    pub fn is_revoked(&self, session_id: Uuid) -> bool {
        let made_before = self.inner.made_before.load(std::sync::atomic::Ordering::Relaxed);
        if made_before > 0 && made_at(session_id).is_some_and(|made| made <= made_before) {
            return true;
        }
        match self.inner.revoked.get(&session_id) {
            Some(until) => *until > Utc::now(),
            None => false,
        }
    }

    /// `tokuly sessions revoke-all`: every session made at or before
    /// `cut_off` is revoked at once, in this process and (through Valkey)
    /// in every other one, for their next request; whatever its tokens
    /// would ask for (a device's sign-in, an API token, an application's
    /// consent) is refused from this moment, not from when the database
    /// gets to it. Sessions made later are left alone. Fails when Valkey
    /// does not keep it. [`crate::Core::revoke_sessions_made_before`] also
    /// tells running processes over the bus.
    pub async fn revoke_sessions_made_before(&self, cut_off: Time) -> AppResult<()> {
        let millis = cut_off.timestamp_millis();
        self.mark_made_before(millis);
        let Some(cache) = &self.revocations else { return Ok(()) };
        // Never moves back: a second run is later than the first.
        redis::Script::new(
            "local now = tonumber(redis.call('GET', KEYS[1]) or '0')
             if tonumber(ARGV[1]) > now then redis.call('SET', KEYS[1], ARGV[1], 'EX', ARGV[2]) end",
        )
        .key(&self.cut_off_key)
        .arg(millis)
        .arg(CUT_OFF_TTL.as_secs())
        .invoke_async::<()>(&mut cache.conn())
        .await
        .map_err(AppError::from)
    }

    /// [`Self::is_revoked`], asked of Valkey as well: for what a session
    /// approved earlier and is redeemed only now (a device's sign-in, a
    /// hand-off, an application's code).
    pub async fn is_revoked_shared(&self, session_id: Uuid) -> AppResult<bool> {
        self.sessions_revoked_before().await?;
        if self.is_revoked(session_id) {
            return Ok(true);
        }
        match &self.revocations {
            Some(cache) => cache.exists(&format!("{REVOKED_PREFIX}{session_id}")).await,
            None => Ok(false),
        }
    }

    /// [`Self::revoke_sessions_made_before`] in this process only (what
    /// its broadcast does); `millis` since the Unix epoch.
    pub fn mark_made_before(&self, millis: i64) {
        self.inner.made_before.fetch_max(millis, std::sync::atomic::Ordering::Relaxed);
    }

    /// The latest [`Self::revoke_sessions_made_before`], asked of Valkey.
    pub async fn sessions_revoked_before(&self) -> AppResult<Option<Time>> {
        if let Some(cache) = &self.revocations
            && let Some(millis) = cache.get_string(&self.cut_off_key).await?.and_then(|s| s.parse().ok())
        {
            self.mark_made_before(millis);
        }
        let millis = self.inner.made_before.load(std::sync::atomic::Ordering::Relaxed);
        Ok((millis > 0).then(|| chrono::DateTime::from_timestamp_millis(millis)).flatten())
    }

    /// Extracts and verifies a session's bearer token from an `Authorization`
    /// header value. API tokens are not sessions: they are invalid here and
    /// go through [`auth_middleware`].
    pub fn authenticate_header(&self, header: Option<&http::HeaderValue>) -> AuthState {
        match bearer_token(header) {
            Bearer::Absent => AuthState::Anonymous,
            Bearer::Malformed => AuthState::Invalid("TOKEN_INVALID"),
            Bearer::Token(token) => self.authenticate(&token),
        }
    }

    fn authenticate(&self, token: &str) -> AuthState {
        match self.verify(token) {
            Ok(ctx) => AuthState::Authenticated(ctx),
            Err(reason) => AuthState::Invalid(reason),
        }
    }

    /// [`Self::authenticate`], and the session's revocation is also looked up
    /// in Valkey: what every request goes through. A session with staff
    /// roles is not taken on trust while Valkey does not answer: it is
    /// [`SESSION_UNVERIFIABLE`] until it does (a revoked moderator must not
    /// keep moderating through an outage).
    pub async fn authenticate_shared(&self, token: &str) -> AuthState {
        match self.authenticate(token) {
            AuthState::Authenticated(ctx) => match self.revocation(ctx.session_id, ctx.user_id).await {
                Revocation::Revoked => AuthState::Invalid("SESSION_REVOKED"),
                Revocation::Unknown if !ctx.roles.is_empty() => AuthState::Invalid(SESSION_UNVERIFIABLE),
                _ => AuthState::Authenticated(AuthContext {
                    too_young: ctx.too_young || self.is_too_young(ctx.user_id),
                    ..ctx
                }),
            },
            state => state,
        }
    }
}

/// When a session was made (Unix milliseconds), from its UUIDv7 ID.
fn made_at(session_id: Uuid) -> Option<i64> {
    let (seconds, nanos) = session_id.get_timestamp()?.to_unix();
    Some(seconds as i64 * 1000 + i64::from(nanos / 1_000_000))
}

/// Why a staff session is refused while Valkey does not answer
/// ([`Tokens::authenticate_shared`]).
pub const SESSION_UNVERIFIABLE: &str = "SESSION_UNVERIFIABLE";

/// How long a stream opened with a staff session stays open while Valkey
/// does not answer ([`session_outlived`]).
const UNVERIFIABLE_GRACE: Duration = Duration::from_secs(5);

/// Why a session of an account under the minimum age is refused
/// ([`reachable_while_too_young`]).
pub const ACCOUNT_TOO_YOUNG: &str = "ACCOUNT_TOO_YOUNG";

/// What the session of an account under the minimum age may call: signing
/// in, out and between accounts, its own account (to show why it cannot use
/// the app) and the deletion of it. Nothing else of the app.
pub fn reachable_while_too_young(path: &str) -> bool {
    let Some((service, method)) = path.strip_prefix('/').unwrap_or(path).split_once('/') else { return false };
    match service {
        "tokuly.identity.v1.AuthService" => true,
        "tokuly.identity.v1.AccountService" => {
            matches!(method, "GetMe" | "RequestAccountDeletion" | "CancelAccountDeletion")
        }
        _ => false,
    }
}

/// What Valkey says about a session's revocation.
#[derive(Debug, PartialEq, Eq)]
enum Revocation {
    Revoked,
    Absent,
    /// Valkey did not answer.
    Unknown,
}

/// What an `Authorization` header holds.
enum Bearer {
    Absent,
    /// A header that is not `Bearer <token>` (the scheme in any case, RFC 9110 §11.1).
    Malformed,
    Token(String),
}

fn bearer_token(header: Option<&http::HeaderValue>) -> Bearer {
    use headers::{Authorization, Header as _, authorization};
    let Some(value) = header else { return Bearer::Absent };
    match Authorization::<authorization::Bearer>::decode(&mut std::iter::once(value)) {
        Ok(credentials) => Bearer::Token(credentials.token().trim().to_owned()),
        Err(_) => Bearer::Malformed,
    }
}

/// The language an `Accept-Language` header prefers most (RFC 9110 §12.5.4:
/// by quality, then order), as a valid tag in lowercase (`ja-jp`). Empty when
/// it names none: no header, only `*`, or only tags that are not languages.
fn preferred_language(header: &str) -> String {
    accept_language::parse_with_quality(header)
        .into_iter()
        .filter(|(_, quality)| *quality > 0.0)
        .find_map(|(tag, _)| crate::language::parse_tag(&tag))
        .map(|tag| tag.to_string().to_ascii_lowercase())
        .unwrap_or_default()
}

/// Network-level facts about the caller, stored in request extensions.
#[derive(Debug, Clone, Default)]
pub struct ClientMeta {
    /// The client's address: the TCP peer, or the client named by one of our
    /// proxies (see [`crate::proxies`]). Empty when the peer is unknown.
    pub ip: String,
    pub user_agent: String,
    /// `x-tokuly-client: web` — refresh tokens go into an HttpOnly cookie.
    pub is_web: bool,
    /// Raw `Cookie` header, for RPCs that read the refresh cookie.
    pub cookies: String,
    /// Preferred language from `Accept-Language` (first tag, lowercased).
    pub language: String,
}

/// What [`auth_middleware`] needs: the verifiers of session tokens and of
/// API tokens, and the proxies whose word is taken for a client's address.
#[derive(Clone)]
pub struct AuthLayer {
    tokens: Tokens,
    trusted_proxies: std::sync::Arc<crate::proxies::TrustedProxies>,
    api: ApiGate,
    requests: RequestGate,
}

impl AuthLayer {
    /// A layer that knows sessions only; every API token is invalid until
    /// [`Self::with_api_tokens`] names their registry.
    pub fn new(tokens: Tokens, trusted_proxies: crate::proxies::TrustedProxies) -> Self {
        Self {
            tokens,
            trusted_proxies: std::sync::Arc::new(trusted_proxies),
            api: ApiGate::default(),
            requests: RequestGate::default(),
        }
    }

    /// Holds sessions and callers without one to the overall `limits`,
    /// counted in `limiter` (see [`crate::request_limits`]).
    pub fn with_request_limits(mut self, limits: RequestLimits, limiter: Cache) -> Self {
        self.requests = RequestGate { limiter: Some(limiter), limits };
        self
    }

    /// Accepts the API tokens of the verifier registered in `api_tokens`.
    /// Their requests are counted in `limiter`; `None` switches the
    /// per-token rate limits off.
    pub fn with_api_tokens(mut self, api_tokens: ApiTokens, limiter: Option<Cache>) -> Self {
        self.api = ApiGate { tokens: api_tokens, limiter, ..self.api };
        self
    }

    /// How often a token is verified again while a response made with it is
    /// still streaming (half a minute unless set). A stream is cut off at
    /// the first check that finds its token revoked or expired.
    pub fn with_stream_recheck(mut self, every: std::time::Duration) -> Self {
        self.api.recheck = every;
        self
    }
}

/// Every `Cookie` header of a request as one `a=1; b=2` string. HTTP/2 (the
/// edge reaches the API over h2c) may send each cookie as a header field of
/// its own (RFC 9113, 8.2.3); reading only the first would lose the rest —
/// the refresh token whenever another cookie happens to come first.
pub fn cookie_header(headers: &http::HeaderMap) -> String {
    headers
        .get_all(http::header::COOKIE)
        .iter()
        .filter_map(|value| value.to_str().ok())
        .map(str::trim)
        .filter(|value| !value.is_empty())
        .collect::<Vec<_>>()
        .join("; ")
}

/// Axum middleware: authenticates the request and records [`AuthState`] and
/// [`ClientMeta`] for handlers.
///
/// A request with a session token, a bad token or none is only rejected
/// here over the overall limits ([`crate::request_limits`]), for a staff
/// session that cannot be checked ([`SESSION_UNVERIFIABLE`]), or for an
/// account under the minimum age ([`ACCOUNT_TOO_YOUNG`]): handlers decide
/// what an anonymous caller may do. A request with an API token is held to
/// the token's rate limit and scopes first, and may end here (see
/// [`crate::api_tokens`]).
///
/// The client address is the TCP peer, or — when the peer is one of our
/// proxies — the client that proxy names in `X-Forwarded-For`. Serve the
/// router with `into_make_service_with_connect_info::<SocketAddr>()` so the
/// peer is known; without it the address stays empty.
pub async fn auth_middleware(
    axum::extract::State(layer): axum::extract::State<AuthLayer>,
    mut req: Request,
    next: Next,
) -> Response {
    let headers = req.headers();
    let header = |name: &str| headers.get(name).and_then(|v| v.to_str().ok());
    let text = |name: &str| header(name).unwrap_or_default().to_owned();
    let address = req
        .extensions()
        .get::<axum::extract::ConnectInfo<std::net::SocketAddr>>()
        .map(|peer| layer.trusted_proxies.client_of(peer.0.ip(), headers));
    let meta = ClientMeta {
        ip: address.map(|address| address.to_string()).unwrap_or_default(),
        user_agent: text("user-agent"),
        is_web: text("x-tokuly-client").eq_ignore_ascii_case("web"),
        cookies: cookie_header(headers),
        language: preferred_language(&text("accept-language")),
    };
    let (state, admitted) = match bearer_token(headers.get(http::header::AUTHORIZATION)) {
        Bearer::Absent => (AuthState::Anonymous, None),
        Bearer::Malformed => (AuthState::Invalid("TOKEN_INVALID"), None),
        Bearer::Token(token) if api_tokens::is_api_token(&token) => {
            match layer.api.admit(&token, req.uri().path(), headers, &meta).await {
                Ok(admitted) => {
                    (AuthState::Authenticated(AuthContext::from_api_token(admitted.token.clone())), Some(admitted))
                }
                Err(Refusal::Unauthenticated(reason)) => (AuthState::Invalid(reason), None),
                Err(Refusal::Respond(response)) => return response,
            }
        }
        Bearer::Token(token) => (layer.tokens.authenticate_shared(&token).await, None),
    };
    if let AuthState::Invalid(SESSION_UNVERIFIABLE) = &state {
        // Unavailable rather than unauthenticated: the app keeps the session and tries again.
        let error =
            AppError::unavailable(SESSION_UNVERIFIABLE, "the session could not be checked right now, try again");
        return api_tokens::render(error, headers);
    }
    // API tokens were held to their own limit above.
    if admitted.is_none()
        && let Some(refused) = layer.requests.refusal(req.uri().path(), &state, address).await
    {
        let mut response = api_tokens::render(refused.error, headers);
        refused.status.write_headers(response.headers_mut());
        return response;
    }
    if let AuthState::Authenticated(ctx) = &state
        && ctx.too_young
        && !reachable_while_too_young(req.uri().path())
    {
        let error = AppError::denied(ACCOUNT_TOO_YOUNG, "Tokuly is for people of the minimum age and older");
        return api_tokens::render(error, headers);
    }
    // A stream opened with a session must not outlive it either, nor the
    // account's becoming too young for what it streams.
    let session = match &state {
        AuthState::Authenticated(ctx) if ctx.is_session() => Some(StreamSession {
            session_id: ctx.session_id,
            expires_at: ctx.expires_at,
            staff: !ctx.roles.is_empty(),
            held_back_from: (!reachable_while_too_young(req.uri().path())).then_some(ctx.user_id),
        }),
        _ => None,
    };
    req.extensions_mut().insert(state);
    req.extensions_mut().insert(meta);
    let mut response = next.run(req).await;
    if let Some(admitted) = admitted {
        admitted.respond(&mut response);
    } else if let Some(session) = session {
        Guarded::wrap(&mut response, session_outlived(layer.tokens.clone(), session, layer.api.recheck));
    }
    response
}

/// The session a response is streamed to.
struct StreamSession {
    session_id: Uuid,
    expires_at: Time,
    staff: bool,
    /// The account, when the stream is not one a too-young account may have.
    held_back_from: Option<Uuid>,
}

/// Resolves when a session's access token stops being valid: it expired,
/// the session was revoked (here or, through Valkey, elsewhere), or the
/// account became too young for the stream ([`Tokens::hold_too_young`]). A staff
/// session fails closed as its new requests do: once Valkey has not answered
/// for [`UNVERIFIABLE_GRACE`], a revocation it missed cannot be ruled out, and
/// the stream ends. Valkey being down does not end anyone else's stream.
async fn session_outlived(tokens: Tokens, session: StreamSession, recheck: Duration) {
    let StreamSession { session_id, expires_at, staff, held_back_from } = session;
    let user_id = held_back_from.unwrap_or_default();
    let mut unverified_since = None;
    loop {
        let left = (expires_at - Utc::now()).to_std().unwrap_or_default();
        let pause = if unverified_since.is_some() { recheck.min(UNVERIFIABLE_GRACE) } else { recheck };
        tokio::time::sleep(left.min(pause)).await;
        if expires_at <= Utc::now() || tokens.is_revoked(session_id) {
            return;
        }
        let revocation = tokens.revocation(session_id, user_id).await;
        if held_back_from.is_some_and(|user_id| tokens.is_too_young(user_id)) {
            return;
        }
        match revocation {
            Revocation::Revoked => return,
            Revocation::Absent => unverified_since = None,
            Revocation::Unknown if staff => {
                let since = *unverified_since.get_or_insert_with(std::time::Instant::now);
                if since.elapsed() >= UNVERIFIABLE_GRACE {
                    return;
                }
            }
            Revocation::Unknown => {}
        }
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn cookies_split_over_several_header_fields_are_all_read() {
        let mut headers = http::HeaderMap::new();
        // As HTTP/2 may deliver them: one field per cookie, in any order.
        headers.append(http::header::COOKIE, "tokuly_ra=parked.token".parse().unwrap());
        headers.append(http::header::COOKIE, "tokuly_rt=active.token; theme=dark".parse().unwrap());
        assert_eq!(cookie_header(&headers), "tokuly_ra=parked.token; tokuly_rt=active.token; theme=dark");
        assert_eq!(cookie_header(&http::HeaderMap::new()), "");
    }

    fn tokens() -> Tokens {
        Tokens::new(&Keys::new("0123456789abcdef0123456789abcdef")).unwrap()
    }

    #[tokio::test]
    async fn sessions_made_before_the_cut_off_are_refused_and_later_ones_not() {
        let t = tokens();
        let (user, old) = (Uuid::now_v7(), Uuid::now_v7());
        let (token, _) = t.issue(user, old, &[]).unwrap();
        tokio::time::sleep(Duration::from_millis(2)).await;
        t.revoke_sessions_made_before(Utc::now()).await.unwrap();
        tokio::time::sleep(Duration::from_millis(2)).await;
        let new = Uuid::now_v7();
        assert_eq!(t.verify(&token).unwrap_err(), "SESSION_REVOKED");
        assert_eq!(
            t.verify(&t.issue(user, old, &[]).unwrap().0).unwrap_err(),
            "SESSION_REVOKED",
            "nor a refreshed one"
        );
        assert!(t.verify(&t.issue(user, new, &[]).unwrap().0).is_ok());
        // An ID that carries no instant is the database's to revoke.
        assert!(t.verify(&t.issue(user, Uuid::new_v4(), &[]).unwrap().0).is_ok());
    }

    #[test]
    fn a_too_young_session_reaches_signing_in_and_its_deletion_only() {
        let t = tokens();
        let (user, session) = (Uuid::now_v7(), Uuid::now_v7());
        let (young, _) = t.issue_too_young(user, session).unwrap();
        assert!(t.verify(&young).unwrap().too_young);
        let (token, _) = t.issue(user, session, &[]).unwrap();
        assert!(!t.verify(&token).unwrap().too_young);
        for path in [
            "/tokuly.identity.v1.AuthService/RefreshToken",
            "/tokuly.identity.v1.AuthService/SignOut",
            "/tokuly.identity.v1.AccountService/GetMe",
            "/tokuly.identity.v1.AccountService/RequestAccountDeletion",
        ] {
            assert!(reachable_while_too_young(path), "{path}");
        }
        for path in [
            "/tokuly.identity.v1.AccountService/UpdateSettings",
            "/tokuly.chat.v1.MessageService/SendMessage",
            "/tokuly.identity.v1.AuthServiceX/SignIn",
            "/media/upload",
        ] {
            assert!(!reachable_while_too_young(path), "{path}");
        }
    }

    #[test]
    fn issue_then_verify_roundtrips() {
        let t = tokens();
        let (user, session) = (Uuid::now_v7(), Uuid::now_v7());
        let (token, _) = t.issue(user, session, &["moderator".into()]).unwrap();
        let ctx = t.verify(&token).unwrap();
        assert_eq!((ctx.user_id, ctx.session_id), (user, session));
        assert!(ctx.has_role("moderator") && ctx.is_staff() && !ctx.has_role("staff"));
    }

    #[test]
    fn tokens_from_another_secret_are_rejected() {
        let other = Tokens::new(&Keys::new("ffffffffffffffffffffffffffffffff")).unwrap();
        let (token, _) = other.issue(Uuid::now_v7(), Uuid::now_v7(), &[]).unwrap();
        assert_eq!(tokens().verify(&token).unwrap_err(), "TOKEN_INVALID");
    }

    #[test]
    fn tokens_of_the_previous_secret_verify_until_it_is_removed() {
        const OLD: &str = "0123456789abcdef0123456789abcdef";
        const NEW: &str = "ffffffffffffffffffffffffffffffff";
        let (user, session) = (Uuid::now_v7(), Uuid::now_v7());
        let (old_token, _) = tokens().issue(user, session, &[]).unwrap();
        let rotated = Tokens::new(&Keys::new(NEW).with_previous(OLD)).unwrap();
        assert_eq!(rotated.verify(&old_token).unwrap().user_id, user);
        let (new_token, _) = rotated.issue(user, session, &[]).unwrap();
        let after = Tokens::new(&Keys::new(NEW)).unwrap();
        assert_eq!(after.verify(&new_token).unwrap().user_id, user, "new tokens are signed with the new secret");
        assert_eq!(after.verify(&old_token).unwrap_err(), "TOKEN_INVALID");
    }

    #[test]
    fn revoked_sessions_fail_verification() {
        let t = tokens();
        let session = Uuid::now_v7();
        let (token, _) = t.issue(Uuid::now_v7(), session, &[]).unwrap();
        t.revoke_session(session);
        assert_eq!(t.verify(&token).unwrap_err(), "SESSION_REVOKED");
    }

    #[test]
    fn the_bearer_scheme_is_read_in_any_case() {
        let token = |value: &'static str| match bearer_token(Some(&http::HeaderValue::from_static(value))) {
            Bearer::Token(token) => Some(token),
            Bearer::Absent | Bearer::Malformed => None,
        };
        for value in ["Bearer abc", "bearer abc", "BEARER abc", "bEaReR  abc "] {
            assert_eq!(token(value).as_deref(), Some("abc"), "{value}");
        }
        for value in ["Basic abc", "Bearerabc", "Bearer", "Token abc"] {
            assert_eq!(token(value), None, "{value}");
        }
        assert!(matches!(bearer_token(None), Bearer::Absent));
    }

    #[test]
    fn the_preferred_language_is_the_best_valid_tag_by_quality() {
        assert_eq!(preferred_language("ja-JP,ja;q=0.9,en-US;q=0.8"), "ja-jp");
        assert_eq!(preferred_language("en;q=0.1, ja;q=0.9"), "ja", "quality decides, not order");
        assert_eq!(preferred_language("fr, de"), "fr", "equal quality keeps the order");
        assert_eq!(preferred_language("*, en;q=0.5"), "en", "a wildcard is no language");
        assert_eq!(preferred_language("ja;q=0, en;q=0.2"), "en", "q=0 means not acceptable");
        assert_eq!(preferred_language("zh_hant_tw"), "zh-hant-tw");
        assert_eq!(preferred_language(""), "");
        assert_eq!(preferred_language("nihongo, *"), "");
    }

    #[test]
    fn header_parsing_distinguishes_anonymous_from_invalid() {
        let t = tokens();
        assert!(matches!(t.authenticate_header(None), AuthState::Anonymous));
        let bad = http::HeaderValue::from_static("Bearer nope");
        assert!(matches!(t.authenticate_header(Some(&bad)), AuthState::Invalid("TOKEN_INVALID")));
    }

    /// The client address a handler sees for a request from `peer` carrying
    /// this `X-Forwarded-For`, when only 10.0.0.0/8 holds our proxies.
    async fn address_seen(peer: Option<&str>, forwarded_for: Option<&str>) -> String {
        use tower::ServiceExt as _;

        let proxies = crate::proxies::TrustedProxies::parse(&["10.0.0.0/8".to_owned()]).unwrap();
        let app = axum::Router::new()
            .route("/", axum::routing::get(|axum::Extension(meta): axum::Extension<ClientMeta>| async move { meta.ip }))
            .layer(axum::middleware::from_fn_with_state(AuthLayer::new(tokens(), proxies), auth_middleware));
        let mut request = http::Request::builder().uri("/");
        if let Some(forwarded_for) = forwarded_for {
            request = request.header("x-forwarded-for", forwarded_for);
        }
        if let Some(peer) = peer {
            request =
                request.extension(axum::extract::ConnectInfo(std::net::SocketAddr::new(peer.parse().unwrap(), 40_000)));
        }
        let response = app.oneshot(request.body(axum::body::Body::empty()).unwrap()).await.unwrap();
        String::from_utf8(axum::body::to_bytes(response.into_body(), 256).await.unwrap().to_vec()).unwrap()
    }

    #[tokio::test]
    async fn the_client_address_comes_from_our_proxies_only() {
        // Through the edge proxy: the client it names.
        assert_eq!(address_seen(Some("10.0.0.2"), Some("203.0.113.7")).await, "203.0.113.7");
        // Reached directly: the header is the caller's own claim and is ignored.
        assert_eq!(address_seen(Some("198.51.100.4"), Some("203.0.113.7")).await, "198.51.100.4");
        assert_eq!(address_seen(Some("198.51.100.4"), None).await, "198.51.100.4");
        // Served without peer information: unknown rather than whatever the header says.
        assert_eq!(address_seen(None, Some("203.0.113.7")).await, "");
    }

    // ───────────────────────────── API tokens ─────────────────────────────

    use std::{
        collections::HashMap,
        sync::atomic::{AtomicUsize, Ordering},
    };

    use axum::response::IntoResponse as _;
    use futures::StreamExt as _;

    use crate::api_tokens::{ApiCall, ApiTokenKind, ApiTokenVerifier, RateTier, TokenRejection};

    /// A verifier that knows a fixed set of tokens and remembers what the
    /// middleware reported.
    #[derive(Default)]
    struct FakeVerifier {
        known: HashMap<&'static str, Result<ApiToken, TokenRejection>>,
        calls: parking_lot::Mutex<Vec<(Uuid, ApiCall)>>,
        /// Tokens revoked while the test runs.
        revoked: parking_lot::Mutex<Vec<String>>,
    }

    #[async_trait::async_trait]
    impl ApiTokenVerifier for FakeVerifier {
        async fn verify(&self, token: &str) -> Result<ApiToken, TokenRejection> {
            if self.revoked.lock().iter().any(|revoked| revoked == token) {
                return Err(TokenRejection::Revoked);
            }
            self.known.get(token).cloned().unwrap_or(Err(TokenRejection::Invalid))
        }

        async fn record(&self, token: &ApiToken, call: ApiCall) {
            self.calls.lock().push((token.id, call));
        }
    }

    impl FakeVerifier {
        /// The calls reported so far, once `count` of them arrived (the hook runs after the response).
        async fn calls(&self, count: usize) -> Vec<(Uuid, ApiCall)> {
            for _ in 0..200 {
                if self.calls.lock().len() >= count {
                    break;
                }
                tokio::time::sleep(Duration::from_millis(5)).await;
            }
            self.calls.lock().clone()
        }
    }

    fn api_token(scopes: &[&str]) -> ApiToken {
        ApiToken {
            kind: ApiTokenKind::Personal,
            id: Uuid::now_v7(),
            user_id: Uuid::now_v7(),
            app_id: None,
            scopes: Scopes::new(scopes.iter().copied()),
            expires_at: None,
            rate: RateTier { name: "standard".into(), per_minute: 0 },
        }
    }

    /// An app whose only handler says what the middleware made of the caller.
    struct TokenApp {
        router: axum::Router,
        verifier: Arc<FakeVerifier>,
        /// Requests that reached the handler.
        handled: Arc<AtomicUsize>,
    }

    impl TokenApp {
        fn new(known: impl IntoIterator<Item = (&'static str, Result<ApiToken, TokenRejection>)>) -> Self {
            let verifier = Arc::new(FakeVerifier { known: known.into_iter().collect(), ..Default::default() });
            let registry = ApiTokens::default();
            registry.register(verifier.clone());
            let layer = AuthLayer::new(tokens(), crate::proxies::TrustedProxies::parse(&[]).unwrap())
                .with_api_tokens(registry, None);
            Self::with_layer(layer, verifier)
        }

        fn with_layer(layer: AuthLayer, verifier: Arc<FakeVerifier>) -> Self {
            let handled = Arc::new(AtomicUsize::new(0));
            let counter = handled.clone();
            let describe = move |axum::Extension(state): axum::Extension<AuthState>, uri: http::Uri| async move {
                counter.fetch_add(1, Ordering::SeqCst);
                if uri.path().ends_with("/WatchAsset") {
                    // A server stream: one message, then silence for as long as the client listens.
                    let messages = futures::stream::once(async {
                        Ok::<_, std::convert::Infallible>(bytes::Bytes::from_static(b"first"))
                    })
                    .chain(futures::stream::pending());
                    return axum::body::Body::from_stream(messages).into_response();
                }
                if uri.path().ends_with("/GetNoteThread") {
                    // What a handler's `AppError::not_found` looks like on the way out.
                    return (http::StatusCode::NOT_FOUND, [(crate::error::REASON_HEADER, "THING_NOT_FOUND")])
                        .into_response();
                }
                let seen = match state {
                    AuthState::Anonymous => "anonymous".to_owned(),
                    AuthState::Invalid(reason) => format!("invalid {reason}"),
                    AuthState::Authenticated(auth) => format!(
                        "user {} session {} roles {:?} scopes {}",
                        auth.user_id,
                        auth.session_id,
                        auth.roles,
                        auth.scopes().map(Scopes::to_string).unwrap_or_else(|| "everything".to_owned())
                    ),
                };
                seen.into_response()
            };
            let router = axum::Router::new()
                .fallback(describe)
                .layer(axum::middleware::from_fn_with_state(layer, auth_middleware));
            Self { router, verifier, handled }
        }

        async fn call(
            &self,
            path: &str,
            bearer: Option<&str>,
            content_type: &str,
        ) -> (http::response::Parts, bytes::Bytes) {
            use tower::ServiceExt as _;

            let mut request = http::Request::builder()
                .method("POST")
                .uri(path)
                .header("content-type", content_type)
                .header("user-agent", "curl/8");
            if let Some(bearer) = bearer {
                request = request.header("authorization", format!("Bearer {bearer}"));
            }
            let response = self.router.clone().oneshot(request.body(axum::body::Body::empty()).unwrap()).await.unwrap();
            let (parts, body) = response.into_parts();
            (parts, axum::body::to_bytes(body, 64 * 1024).await.unwrap())
        }

        /// A Connect unary call: status, error reason and body text.
        async fn unary(&self, path: &str, bearer: Option<&str>) -> (u16, String, String) {
            let (parts, body) = self.call(path, bearer, "application/json").await;
            let reason = parts
                .headers
                .get(crate::error::REASON_HEADER)
                .and_then(|v| v.to_str().ok())
                .unwrap_or_default()
                .to_owned();
            (parts.status.as_u16(), reason, String::from_utf8_lossy(&body).into_owned())
        }
    }

    const LIST_NOTES: &str = "/tokuly.notes.v1.NoteService/GetNote";
    const CREATE_NOTE: &str = "/tokuly.notes.v1.NoteService/CreateNote";

    #[tokio::test]
    async fn an_api_token_acts_as_its_account_within_its_scopes() {
        let token = api_token(&["notes:write", "geo:read"]);
        let app = TokenApp::new([("tkl_pat_reader", Ok(token.clone()))]);
        let expected = format!("user {} session {} roles [] scopes geo:read notes:write", token.user_id, token.id);
        // Writing includes reading.
        for path in [LIST_NOTES, CREATE_NOTE, "/tokuly.geo.v1.LocationService/ListFriendLocations"] {
            assert_eq!(app.unary(path, Some("tkl_pat_reader")).await, (200, String::new(), expected.clone()), "{path}");
        }
    }

    #[tokio::test]
    async fn a_token_without_the_scope_never_reaches_the_handler() {
        let app = TokenApp::new([("tkl_pat_reader", Ok(api_token(&["notes:read"])))]);
        let (parts, body) = app.call(CREATE_NOTE, Some("tkl_pat_reader"), "application/json").await;
        assert_eq!(parts.status, http::StatusCode::FORBIDDEN);
        assert_eq!(parts.headers[crate::error::REASON_HEADER], "INSUFFICIENT_SCOPE");
        assert_eq!(parts.headers["x-tokuly-scope"], "notes:write");
        assert_eq!(parts.headers["www-authenticate"], r#"Bearer error="insufficient_scope", scope="notes:write""#);
        let error: serde_json::Value = serde_json::from_slice(&body).unwrap();
        assert_eq!(error["code"], "permission_denied");
        assert_eq!(error["message"], "this token lacks the scope notes:write");
        // Another domain entirely.
        let (status, reason, _) =
            app.unary("/tokuly.geo.v1.LocationService/ListFriendLocations", Some("tkl_pat_reader")).await;
        assert_eq!((status, reason.as_str()), (403, "INSUFFICIENT_SCOPE"));
        assert_eq!(app.handled.load(Ordering::SeqCst), 0);
    }

    #[tokio::test]
    async fn refusals_speak_the_protocol_of_the_request() {
        let app = TokenApp::new([("tkl_pat_reader", Ok(api_token(&["notes:read"])))]);
        let reason =
            |parts: &http::response::Parts| parts.headers[crate::error::REASON_HEADER].to_str().unwrap().to_owned();

        // Connect streaming: 200 and an end-of-stream envelope carrying the error.
        let (parts, body) = app.call(CREATE_NOTE, Some("tkl_pat_reader"), "application/connect+json").await;
        assert_eq!((parts.status.as_u16(), reason(&parts).as_str()), (200, "INSUFFICIENT_SCOPE"));
        assert_eq!(parts.headers["content-type"], "application/connect+json");
        assert_eq!(body[0], 0x02, "end-of-stream flag");
        let end: serde_json::Value = serde_json::from_slice(&body[5..]).unwrap();
        assert_eq!(end["error"]["code"], "permission_denied");
        assert_eq!(end["metadata"][crate::error::REASON_HEADER][0], "INSUFFICIENT_SCOPE");

        // gRPC: 200 with the status where a trailers-only response puts it.
        let (parts, body) = app.call(CREATE_NOTE, Some("tkl_pat_reader"), "application/grpc").await;
        assert_eq!((parts.status.as_u16(), reason(&parts).as_str()), (200, "INSUFFICIENT_SCOPE"));
        assert_eq!(parts.headers["grpc-status"], "7");
        assert_eq!(parts.headers["grpc-message"], "this token lacks the scope notes:write");
        assert!(body.is_empty());

        // gRPC-Web: 200 with the trailers as the only body frame.
        let (parts, body) = app.call(CREATE_NOTE, Some("tkl_pat_reader"), "application/grpc-web+proto").await;
        assert_eq!((parts.status.as_u16(), reason(&parts).as_str()), (200, "INSUFFICIENT_SCOPE"));
        assert_eq!(body[0], 0x80, "trailer frame flag");
        let trailers = String::from_utf8_lossy(&body[5..]).into_owned();
        assert!(
            trailers.contains("grpc-status: 7\r\n") && trailers.contains("x-tokuly-error: INSUFFICIENT_SCOPE\r\n"),
            "{trailers}"
        );
        assert_eq!(app.handled.load(Ordering::SeqCst), 0);
    }

    #[tokio::test]
    async fn tokens_cannot_reach_session_only_rpcs_or_anything_that_is_not_an_rpc() {
        // Even a token holding every scope of the domain.
        let app = TokenApp::new([("tkl_pat_all", Ok(api_token(&["identity:write", "dev:write", "admin:write"])))]);
        for path in [
            "/tokuly.identity.v1.AuthService/SignIn",
            "/tokuly.identity.v1.AccountService/ChangePassword",
            "/tokuly.identity.v1.AccountService/RequestAccountDeletion",
            "/tokuly.dev.v1.TokenService/CreateToken",
            "/tokuly.admin.v1.UserAdminService/SuspendUser",
        ] {
            let (status, reason, _) = app.unary(path, Some("tkl_pat_all")).await;
            assert_eq!((status, reason.as_str()), (403, "SESSION_REQUIRED"), "{path}");
        }
        for path in ["/oauth/token", "/healthz", "/"] {
            let (status, reason, _) = app.unary(path, Some("tkl_pat_all")).await;
            assert_eq!((status, reason.as_str()), (403, "TOKEN_NOT_ALLOWED"), "{path}");
        }
        assert_eq!(app.handled.load(Ordering::SeqCst), 0);
        // What every token may call, whatever its scopes.
        let (status, _, _) = app.unary("/tokuly.dev.v1.TokenService/GetCurrentToken", Some("tkl_pat_all")).await;
        assert_eq!(status, 200);
    }

    #[tokio::test]
    async fn a_rejected_token_leaves_the_request_unauthenticated_with_the_reason() {
        let app = TokenApp::new([
            ("tkl_pat_revoked", Err(TokenRejection::Revoked)),
            ("tkl_pat_expired", Err(TokenRejection::Expired)),
            ("tkl_pat_outage", Err(TokenRejection::Unavailable)),
        ]);
        for (token, seen) in [
            ("tkl_pat_revoked", "invalid TOKEN_REVOKED"),
            ("tkl_pat_expired", "invalid TOKEN_EXPIRED"),
            ("tkl_pat_unknown", "invalid TOKEN_INVALID"),
        ] {
            assert_eq!(app.unary(LIST_NOTES, Some(token)).await, (200, String::new(), seen.to_owned()), "{token}");
        }
        // A verifier that cannot answer fails the request instead of demoting the caller to a guest.
        let (status, reason, _) = app.unary(LIST_NOTES, Some("tkl_pat_outage")).await;
        assert_eq!((status, reason.as_str()), (503, "TOKEN_CHECK_UNAVAILABLE"));
        assert!(app.verifier.calls(0).await.is_empty(), "nothing is recorded for tokens that were never valid");

        // Without a verifier no API token is valid.
        let bare = TokenApp::with_layer(
            AuthLayer::new(tokens(), crate::proxies::TrustedProxies::parse(&[]).unwrap()),
            Arc::default(),
        );
        assert_eq!(bare.unary(LIST_NOTES, Some("tkl_pat_reader")).await.2, "invalid TOKEN_INVALID");
    }

    #[tokio::test]
    async fn sessions_are_unaffected_by_the_token_rules() {
        let app = TokenApp::new([]);
        let (user, session) = (Uuid::now_v7(), Uuid::now_v7());
        let (jwt, _) = tokens().issue(user, session, &["admin".into()]).unwrap();
        let expected = format!("user {user} session {session} roles [\"admin\"] scopes everything");
        // Including the RPCs and paths closed to API tokens.
        for path in [
            CREATE_NOTE,
            "/tokuly.identity.v1.AccountService/ChangePassword",
            "/tokuly.admin.v1.UserAdminService/SuspendUser",
            "/healthz",
        ] {
            assert_eq!(app.unary(path, Some(&jwt)).await, (200, String::new(), expected.clone()), "{path}");
        }
        assert_eq!(app.unary(CREATE_NOTE, None).await.2, "anonymous");
        assert_eq!(app.unary(CREATE_NOTE, Some("nope")).await.2, "invalid TOKEN_INVALID");
        assert!(app.verifier.calls(0).await.is_empty());

        let auth = tokens().verify(&jwt).unwrap();
        assert!(auth.is_session() && auth.scopes().is_none() && auth.allows("geo:write"));
        let auth = AuthContext::from_api_token(api_token(&["geo:read"]));
        assert!(!auth.is_session() && auth.allows("geo:read") && !auth.allows("geo:write") && !auth.is_staff());
    }

    #[tokio::test]
    async fn every_request_made_with_a_token_is_reported_to_its_verifier() {
        let token = api_token(&["notes:read"]);
        let app = TokenApp::new([("tkl_pat_reader", Ok(token.clone()))]);
        app.unary(LIST_NOTES, Some("tkl_pat_reader")).await;
        app.unary("/tokuly.notes.v1.NoteService/GetNoteThread", Some("tkl_pat_reader")).await;
        app.unary(CREATE_NOTE, Some("tkl_pat_reader")).await;
        let calls = app.verifier.calls(3).await;
        let mut seen: Vec<(String, Option<String>)> =
            calls.iter().map(|(_, call)| (call.procedure.clone(), call.error.clone())).collect();
        seen.sort();
        assert_eq!(
            seen,
            [
                ("tokuly.notes.v1.NoteService/CreateNote".to_owned(), Some("INSUFFICIENT_SCOPE".to_owned())),
                ("tokuly.notes.v1.NoteService/GetNote".to_owned(), None),
                ("tokuly.notes.v1.NoteService/GetNoteThread".to_owned(), Some("THING_NOT_FOUND".to_owned())),
            ]
        );
        assert!(calls.iter().all(|(id, call)| *id == token.id && call.user_agent == "curl/8"));
    }

    #[tokio::test]
    async fn an_rpc_nobody_classified_is_closed_to_tokens() {
        let app = TokenApp::new([("tkl_pat_all", Ok(api_token(&["notes:write", "live:write", "wallet:write"])))]);
        // Names a prefix rule would have waved through as reads, and a service that does not exist.
        for path in [
            "/tokuly.notes.v1.NoteService/BatchDeleteNotes",
            "/tokuly.wallet.v1.WalletService/CheckoutCart",
            "/tokuly.live.v1.LiveService/GetStreamKey",
        ] {
            let (status, reason, _) = app.unary(path, Some("tkl_pat_all")).await;
            assert_eq!((status, reason.as_str()), (403, "TOKEN_NOT_ALLOWED"), "{path}");
        }
        assert_eq!(app.handled.load(Ordering::SeqCst), 0);
    }

    #[tokio::test]
    async fn an_rpc_that_needs_several_scopes_names_the_one_that_is_missing() {
        let app = TokenApp::new([
            ("tkl_pat_feed", Ok(api_token(&["feed:read"]))),
            ("tkl_pat_both", Ok(api_token(&["feed:read", "geo:read"]))),
        ]);
        let (parts, _) =
            app.call("/tokuly.feed.v1.MapStoryService/ListMapStories", Some("tkl_pat_feed"), "application/json").await;
        assert_eq!(
            (parts.status.as_u16(), parts.headers[crate::error::REASON_HEADER].to_str().unwrap()),
            (403, "INSUFFICIENT_SCOPE")
        );
        assert_eq!(parts.headers["x-tokuly-scope"], "geo:read");
        assert_eq!(app.unary("/tokuly.feed.v1.MapStoryService/ListMapStories", Some("tkl_pat_both")).await.0, 200);
        assert_eq!(app.unary("/tokuly.feed.v1.NewsService/ListNews", Some("tkl_pat_feed")).await.0, 200);
    }

    /// Reads a streaming response until it ends; `None` if it is still open after `patience`.
    async fn stream_ends_within(mut body: axum::body::BodyDataStream, patience: Duration) -> Option<Vec<bytes::Bytes>> {
        let mut received = Vec::new();
        let read = async {
            while let Some(Ok(chunk)) = body.next().await {
                received.push(chunk);
            }
        };
        tokio::time::timeout(patience, read).await.ok().map(|()| received)
    }

    #[tokio::test]
    async fn a_stream_ends_when_its_token_is_revoked_or_expires() {
        use tower::ServiceExt as _;

        let expiring = ApiToken {
            expires_at: Some(Utc::now() + chrono::Duration::milliseconds(300)),
            ..api_token(&["media:read"])
        };
        let verifier = Arc::new(FakeVerifier {
            known: [("tkl_pat_stream", Ok(api_token(&["media:read"]))), ("tkl_pat_expiring", Ok(expiring))]
                .into_iter()
                .collect(),
            ..Default::default()
        });
        let registry = ApiTokens::default();
        registry.register(verifier.clone());
        let layer_tokens = tokens();
        let layer = AuthLayer::new(layer_tokens.clone(), crate::proxies::TrustedProxies::parse(&[]).unwrap())
            .with_api_tokens(registry, None)
            .with_stream_recheck(Duration::from_millis(50));
        let app = TokenApp::with_layer(layer, verifier.clone());
        let open = |bearer: String| {
            let router = app.router.clone();
            async move {
                let request = http::Request::builder()
                    .method("POST")
                    .uri("/tokuly.media.v1.MediaService/WatchAsset")
                    .header("content-type", "application/connect+json");
                let request = request
                    .header("authorization", format!("Bearer {bearer}"))
                    .body(axum::body::Body::empty())
                    .unwrap();
                router.oneshot(request).await.unwrap().into_body().into_data_stream()
            }
        };

        // While the token is good the stream stays open through many re-checks.
        let stream = open("tkl_pat_stream".to_owned()).await;
        assert!(stream_ends_within(stream, Duration::from_millis(400)).await.is_none());
        // Revoked while a stream is open: the stream ends at the next check.
        let stream = open("tkl_pat_stream".to_owned()).await;
        verifier.revoked.lock().push("tkl_pat_stream".to_owned());
        assert_eq!(
            stream_ends_within(stream, Duration::from_secs(5)).await.expect("the stream was cut off"),
            ["first"]
        );
        // A token that runs out mid-stream ends it too, without the verifier having to say so.
        let stream = open("tkl_pat_expiring".to_owned()).await;
        assert!(stream_ends_within(stream, Duration::from_secs(5)).await.is_some());
        // A session's stream is watched the same way: open while the session
        // lasts, cut off at the next check once it is revoked.
        let session = Uuid::now_v7();
        let (jwt, _) = layer_tokens.issue(Uuid::now_v7(), session, &[]).unwrap();
        assert!(stream_ends_within(open(jwt.clone()).await, Duration::from_millis(300)).await.is_none());
        let stream = open(jwt).await;
        layer_tokens.revoke(session).await;
        assert_eq!(
            stream_ends_within(stream, Duration::from_secs(5)).await.expect("the stream was cut off"),
            ["first"]
        );
    }

    /// A Valkey that knows no key (`EXISTS` is 0, `MGET` of two keys two
    /// nils; anything else `+OK`) until it is taken down; then it stops
    /// answering.
    struct FakeValkey {
        url: String,
        down: Arc<std::sync::atomic::AtomicBool>,
    }

    impl FakeValkey {
        async fn start() -> Self {
            use tokio::io::{AsyncReadExt as _, AsyncWriteExt as _};

            let listener = tokio::net::TcpListener::bind("127.0.0.1:0").await.unwrap();
            let url = format!("redis://{}", listener.local_addr().unwrap());
            let down = Arc::new(std::sync::atomic::AtomicBool::new(false));
            let silent = down.clone();
            tokio::spawn(async move {
                while let Ok((mut socket, _)) = listener.accept().await {
                    let silent = silent.clone();
                    tokio::spawn(async move {
                        let mut buffer = [0u8; 4096];
                        while let Ok(read) = socket.read(&mut buffer).await {
                            if read == 0 {
                                break;
                            }
                            if silent.load(Ordering::Relaxed) {
                                continue;
                            }
                            // One answer per command (each starts with `*` at the start of a line).
                            let received = &buffer[..read];
                            let starts: Vec<usize> = (0..read)
                                .filter(|&at| received[at] == b'*' && (at == 0 || received[at - 1] == b'\n'))
                                .collect();
                            let mut answers = Vec::new();
                            for (i, &start) in starts.iter().enumerate() {
                                let command = &received[start..starts.get(i + 1).copied().unwrap_or(read)];
                                let asks =
                                    |name: &[u8]| command.windows(name.len()).any(|w| w.eq_ignore_ascii_case(name));
                                answers.extend_from_slice(match () {
                                    () if asks(b"EXISTS") => b":0\r\n",
                                    () if asks(b"MGET") => b"*3\r\n$-1\r\n$-1\r\n$-1\r\n",
                                    () => b"+OK\r\n",
                                });
                            }
                            let _ = socket.write_all(&answers).await;
                        }
                    });
                }
            });
            Self { url, down }
        }

        fn take_down(&self) {
            self.down.store(true, Ordering::Relaxed);
        }
    }

    #[tokio::test]
    async fn a_staff_stream_ends_soon_after_valkey_stops_answering() {
        use tower::ServiceExt as _;

        let valkey = FakeValkey::start().await;
        let cache = crate::cache::Cache::connect(&valkey.url).await.unwrap();
        let layer_tokens = tokens().with_revocations(cache);
        let layer = AuthLayer::new(layer_tokens.clone(), crate::proxies::TrustedProxies::parse(&[]).unwrap())
            .with_stream_recheck(Duration::from_millis(50));
        let app = TokenApp::with_layer(layer, Arc::new(FakeVerifier::default()));
        let open = |bearer: String| {
            let router = app.router.clone();
            async move {
                let request = http::Request::builder()
                    .method("POST")
                    .uri("/tokuly.media.v1.MediaService/WatchAsset")
                    .header("content-type", "application/connect+json");
                let request = request
                    .header("authorization", format!("Bearer {bearer}"))
                    .body(axum::body::Body::empty())
                    .unwrap();
                let response = router.oneshot(request).await.unwrap();
                assert_eq!(response.status(), http::StatusCode::OK);
                response.into_body().into_data_stream()
            }
        };
        let session = Uuid::now_v7();
        let (moderator, _) = layer_tokens.issue(Uuid::now_v7(), session, &["moderator".to_owned()]).unwrap();
        let (member, _) = layer_tokens.issue(Uuid::now_v7(), Uuid::now_v7(), &[]).unwrap();
        let (staff_stream, member_stream) = (open(moderator).await, open(member).await);

        // Revoked on another instance while Valkey is down: the revocation is
        // stored nowhere this process can read, and its broadcast never arrives.
        valkey.take_down();
        tokens().revoke(session).await;

        let (staff, member) = tokio::join!(
            stream_ends_within(staff_stream, UNVERIFIABLE_GRACE + Duration::from_secs(2)),
            stream_ends_within(member_stream, UNVERIFIABLE_GRACE + Duration::from_secs(2)),
        );
        assert_eq!(staff.expect("the staff stream was cut off"), ["first"]);
        assert!(member.is_none(), "a member's stream goes on through the outage");
    }
}

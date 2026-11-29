//! [`Core`]: the bundle of shared infrastructure handed to every domain.
use std::{ops::Deref, sync::Arc};

use futures::StreamExt as _;
use serde::Serialize;
use sqlx::PgPool;
use tokio_util::sync::CancellationToken;
use uuid::Uuid;

use crate::{
    analytics::Analytics,
    api_tokens::ApiTokens,
    auth::{AuthLayer, Tokens},
    bus::Bus,
    cache::Cache,
    config::Config,
    db,
    error::AppResult,
    events,
    export::Exporters,
    flags::Flags,
    jobs::Jobs,
    keys::Keys,
    livekit::LiveKit,
    mail::Mailer,
    realtime::{Realtime, TopicGuards},
    settings::{self, Settings},
    storage::Storage,
    subject::Subjects,
};

const SESSION_REVOKED_SUBJECT: &str = "sys.session.revoked";
const ACCOUNT_TOO_YOUNG_SUBJECT: &str = "sys.account.too_young";
const SESSIONS_CUT_OFF_SUBJECT: &str = "sys.sessions.cut_off";
/// How far ahead of the database's clock [`Core::sessions_cut_off`] cuts.
pub const SESSIONS_CUT_OFF_MARGIN: chrono::TimeDelta = chrono::TimeDelta::seconds(2);
/// Broadcast after a console settings change: every process reloads the console layer.
const SETTINGS_CHANGED_SUBJECT: &str = "sys.settings.changed";
/// How often every process looks at the console layer without being told.
const SETTINGS_RECHECK: std::time::Duration = std::time::Duration::from_secs(60);

pub struct CoreInner {
    pub cfg: Config,
    pub keys: Keys,
    pub db: PgPool,
    pub cache: Cache,
    pub bus: Bus,
    pub rt: Realtime,
    pub jobs: Jobs,
    pub storage: Storage,
    pub tokens: Tokens,
    /// Where the domain that issues API tokens registers their verifier.
    pub api_tokens: ApiTokens,
    /// State for [`crate::auth::auth_middleware`] on every HTTP router serving RPCs.
    pub auth_layer: AuthLayer,
    pub mail: Mailer,
    pub analytics: Analytics,
    pub search: meilisearch_sdk::client::Client,
    pub http: reqwest::Client,
    /// Voice and video rooms; not configured unless the `TOKULY_LIVEKIT_*`
    /// settings are present.
    pub livekit: LiveKit,
    pub subjects: Subjects,
    pub topic_guards: TopicGuards,
    pub exporters: Exporters,
    pub flags: Flags,
    /// Every setting with where its value comes from; the live ones are read through it.
    pub settings: Settings,
    /// Cancelled when the process is asked to stop; background loops watch it.
    pub shutdown: CancellationToken,
}

/// Cheap to clone; every domain service holds one.
#[derive(Clone)]
pub struct Core(Arc<CoreInner>);

impl Deref for Core {
    type Target = CoreInner;

    fn deref(&self) -> &CoreInner {
        &self.0
    }
}

impl Core {
    /// Connects to every backing service. Fails fast with a readable error
    /// when a required dependency is unreachable.
    pub async fn connect(cfg: Config) -> anyhow::Result<Self> {
        Self::connect_with(cfg, Settings::default()).await
    }

    /// [`Self::connect`] for a process whose settings were resolved from
    /// their layers (the server binary).
    pub async fn connect_with(cfg: Config, settings: Settings) -> anyhow::Result<Self> {
        cfg.validate()?;
        let keys = Keys::new(&cfg.secret).with_previous(&cfg.secret_previous);
        let db = db::connect(&cfg.database_url, cfg.database_max_connections).await?;
        let cache = Cache::connect(&cfg.valkey_url).await?.with_rate_limits(cfg.rate_limits);
        if !cfg.rate_limits {
            tracing::warn!(
                "request rate limits are OFF (TOKULY_RATE_LIMITS=false): never expose this deployment to the internet"
            );
        }
        let bus = Bus::connect(&cfg.nats_url, &cfg.nats_prefix)
            .await?
            .with_dead_letter_retention(cfg.dead_letter_retention());
        bus.ensure_streams().await?;
        let tokens = Tokens::new(&keys)?.with_revocations(cache.clone()).in_namespace(&cfg.nats_prefix);
        let api_tokens = ApiTokens::default();
        let auth_layer = AuthLayer::new(tokens.clone(), cfg.trusted_proxies()?)
            .with_api_tokens(api_tokens.clone(), Some(cache.clone()))
            .with_request_limits(cfg.request_limits(), cache.clone());
        let storage = Storage::new(&cfg);
        let mail = Mailer::new(&cfg.smtp_url, &cfg.mail_from)?;
        let analytics = Analytics::new(bus.clone(), &cfg);
        let search = meilisearch_sdk::client::Client::new(&cfg.meili_url, Some(&cfg.meili_key))
            .map_err(|e| anyhow::anyhow!("invalid Meilisearch configuration: {e}"))?;
        let http = reqwest::Client::builder()
            .user_agent("Tokuly/1.0")
            .timeout(std::time::Duration::from_secs(20))
            .build()
            .map_err(|e| anyhow::anyhow!("http client: {e}"))?;
        let livekit = LiveKit::from_config(&cfg)?;
        let core = Self(Arc::new(CoreInner {
            rt: Realtime::new(bus.clone()),
            jobs: Jobs::new(bus.clone()),
            flags: Flags::new(db.clone()),
            exporters: Exporters::default(),
            topic_guards: TopicGuards::default(),
            cfg,
            keys,
            db,
            cache,
            bus,
            storage,
            tokens,
            api_tokens,
            auth_layer,
            mail,
            analytics,
            search,
            http,
            livekit,
            subjects: Subjects::default(),
            settings,
            shutdown: CancellationToken::new(),
        }));
        core.spawn_system_listeners().await?;
        // After subscribing: a revocation is either broadcast to us or stored already.
        let loaded = core.tokens.load_revocations().await?;
        tracing::debug!(loaded, "session revocations loaded");
        Ok(core)
    }

    /// Process-wide listeners every service needs (session revocations, settings changes).
    async fn spawn_system_listeners(&self) -> anyhow::Result<()> {
        let mut changed = self
            .bus
            .subscribe(SETTINGS_CHANGED_SUBJECT)
            .await
            .map_err(|e| anyhow::anyhow!("cannot subscribe to system subjects: {e}"))?;
        let core = self.clone();
        tokio::spawn(async move {
            // The broadcast is fire-and-forget: one lost while NATS was away
            // must not leave this process stale, so it also looks every minute.
            let mut every_minute = tokio::time::interval(SETTINGS_RECHECK);
            every_minute.set_missed_tick_behavior(tokio::time::MissedTickBehavior::Delay);
            every_minute.tick().await;
            loop {
                tokio::select! {
                    _ = core.shutdown.cancelled() => break,
                    message = changed.next() => {
                        if message.is_none() { break }
                    }
                    _ = every_minute.tick() => {}
                }
                if let Err(e) = core.reload_settings().await {
                    tracing::warn!(error = %e, "settings: reloading the console layer failed");
                }
            }
        });
        let mut revoked = self
            .bus
            .subscribe(SESSION_REVOKED_SUBJECT)
            .await
            .map_err(|e| anyhow::anyhow!("cannot subscribe to system subjects: {e}"))?;
        let mut too_young = self
            .bus
            .subscribe(ACCOUNT_TOO_YOUNG_SUBJECT)
            .await
            .map_err(|e| anyhow::anyhow!("cannot subscribe to system subjects: {e}"))?;
        let mut cut_off = self
            .bus
            .subscribe(SESSIONS_CUT_OFF_SUBJECT)
            .await
            .map_err(|e| anyhow::anyhow!("cannot subscribe to system subjects: {e}"))?;
        let core = self.clone();
        tokio::spawn(async move {
            let id = |payload: &[u8]| std::str::from_utf8(payload).ok().and_then(|s| Uuid::parse_str(s).ok());
            loop {
                tokio::select! {
                    _ = core.shutdown.cancelled() => break,
                    message = revoked.next() => {
                        let Some(message) = message else { break };
                        if let Some(id) = id(&message.payload) {
                            core.tokens.revoke_session(id);
                        }
                    }
                    message = too_young.next() => {
                        let Some(message) = message else { break };
                        if let Some(id) = id(&message.payload) {
                            core.tokens.mark_too_young(id);
                        }
                    }
                    message = cut_off.next() => {
                        let Some(message) = message else { break };
                        if let Some(millis) = std::str::from_utf8(&message.payload).ok().and_then(|s| s.parse().ok()) {
                            core.tokens.mark_made_before(millis);
                        }
                    }
                }
            }
        });
        Ok(())
    }

    /// Invalidates a session's access tokens on every service instance:
    /// stored in Valkey for their next request, and broadcast to the running
    /// ones (the realtime gateway checks only what it was told).
    pub async fn revoke_session(&self, session_id: Uuid) {
        self.tokens.revoke(session_id).await;
        if let Err(e) = self.bus.publish(SESSION_REVOKED_SUBJECT, session_id.to_string()).await {
            tracing::warn!(error = %e, "session revocation broadcast failed");
        }
    }

    /// Where `tokuly sessions revoke-all` cuts: the database's clock (that of
    /// every `created_at`), not the operator's machine's, plus
    /// [`SESSIONS_CUT_OFF_MARGIN`] for the servers that make session IDs
    /// with a clock ahead of it. Who signs in within the margin signs in again.
    pub async fn sessions_cut_off(&self) -> AppResult<crate::time::Time> {
        let now: crate::time::Time = sqlx::query_scalar("SELECT now()").fetch_one(&self.db).await?;
        Ok(now + SESSIONS_CUT_OFF_MARGIN)
    }

    /// Revokes every session made at or before `cut_off` on every service
    /// instance at once ([`auth::Tokens::revoke_sessions_made_before`]):
    /// stored in Valkey and broadcast to the running ones (the realtime
    /// gateway and open streams); fails when either did not take it.
    pub async fn revoke_sessions_made_before(&self, cut_off: crate::time::Time) -> AppResult<()> {
        self.tokens.revoke_sessions_made_before(cut_off).await?;
        // The realtime gateway learns it only from the broadcast.
        self.bus.publish(SESSIONS_CUT_OFF_SUBJECT, cut_off.timestamp_millis().to_string()).await
    }

    /// Holds the access tokens an account has already to what one under the
    /// minimum age reaches, on every instance at once
    /// ([`auth::Tokens::hold_too_young`]): its open streams and realtime
    /// connections end, and its next request is answered as too young.
    pub async fn hold_too_young(&self, user_id: Uuid) {
        self.tokens.hold_too_young(user_id).await;
        if let Err(e) = self.bus.publish(ACCOUNT_TOO_YOUNG_SUBJECT, user_id.to_string()).await {
            tracing::warn!(error = %e, "too-young broadcast failed");
        }
    }

    /// Reads the console layer of the settings again and applies the live
    /// settings core owns (the rate limits). Does nothing without registered settings.
    pub async fn reload_settings(&self) -> anyhow::Result<()> {
        let Some(state) = self.settings.state() else { return Ok(()) };
        let console = settings::store::load(&self.db, &state.registry, &self.keys).await?;
        // Unchanged (the periodic check): keep the state, and the parses cached for it.
        if !self.settings.needs_reload(&console) {
            return Ok(());
        }
        self.settings.set_console(console);
        if let Some(cfg) = self.settings.current::<Config>("core") {
            self.cache.set_rate_limits(cfg.rate_limits);
        }
        Ok(())
    }

    /// After a console settings change was committed: applies it here and
    /// tells the other processes to do the same.
    pub async fn settings_changed(&self) -> anyhow::Result<()> {
        self.reload_settings().await?;
        if let Err(e) = self.bus.publish(SETTINGS_CHANGED_SUBJECT, String::new()).await {
            tracing::warn!(error = %e, "settings change broadcast failed");
        }
        Ok(())
    }

    /// Emits a domain event outside of a transaction. Prefer
    /// [`events::emit`] with the open transaction when one exists.
    pub async fn emit<T: Serialize + ?Sized>(&self, topic: &str, actor_id: Option<Uuid>, data: &T) -> AppResult<()> {
        events::emit(&self.db, topic, actor_id, data).await
    }

    /// Absolute URL of a path in the web app.
    pub fn web_url(&self, path: &str) -> String {
        format!("{}/{}", self.cfg.public_url(), path.trim_start_matches('/'))
    }
}

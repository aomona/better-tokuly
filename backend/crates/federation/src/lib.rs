//! Federation: accounts and their public notes on the fediverse, over
//! ActivityPub (Misskey, Mastodon and the other servers that speak it).
//!
//! The server takes part only when its operator turns it on
//! (`TOKULY_FEDERATION_ENABLED`), and an account only when its owner does
//! (never a minor). An account that federates is an actor others can find
//! by WebFinger and follow; its notes that everyone may see go to its
//! followers' servers as signed deliveries, and nothing else leaves the
//! server. `docs/federation.md` is the security model.
//!
//! # For other domains
//!
//! Nothing calls in. The notes it publishes come through [`PublicNotes`],
//! which the server bridges to the notes domain; it follows the
//! `notes.note.*` events and `identity.user.deleted`.
//!
//! # Map of the crate
//!
//! | module | what lives there |
//! |---|---|
//! | [`keys`] | RSA keys: making, sealing, signing, verifying |
//! | [`signatures`] | HTTP Signatures on requests going out and coming in |
//! | [`documents`] | the URLs and the ActivityPub documents (actors, notes, activities, collections) |
//! | [`notes`] | the bridge to the notes domain |
//! | `accounts` | who federates, their keys, the settings, turning it on and off |
//! | [`remote`] | other servers: fetching their documents through the egress guard, their actors |
//! | `inbox` | activities other servers post: Follow, Undo, Delete |
//! | `publishing` | notes events → Create, Update and Delete for the followers |
//! | `delivery` | the deliveries: signing, sending, retries |
//! | `http` | the plain HTTP endpoints (WebFinger, actors, outbox, inboxes, notes) |
//! | `service` | `FederationService`, thin handlers over the modules above |
//! | `cleanup`, `workers` | account deletion, the data export; background work |
use std::{ops::Deref, sync::Arc};

use parking_lot::RwLock;
use tokuly_core::{Core, egress};
use tokuly_identity::Identity;

mod accounts;
mod cleanup;
pub mod config;
pub mod delivery;
pub mod documents;
mod http;
mod inbox;
pub mod keys;
pub mod notes;
mod publishing;
pub mod remote;
mod service;
pub mod signatures;
mod workers;

pub use config::FederationConfig;
pub use delivery::DELIVER_JOB;
pub use notes::{PublicNote, PublicNotes};

/// The columns this domain seals with the server secret (`tokuly rekey`).
pub const SEALED: &[tokuly_core::rekey::Sealed] = &[
    tokuly_core::rekey::Sealed::bytes("federation_accounts", "private_key", keys::ACCOUNT_KEY_LABEL),
    tokuly_core::rekey::Sealed::bytes("federation_instance_key", "private_key", keys::INSTANCE_KEY_LABEL),
];

pub struct FederationInner {
    pub core: Core,
    pub identity: Identity,
    pub cfg: FederationConfig,
    pub urls: documents::Urls,
    /// Every request to another server goes through it: the egress guard,
    /// no redirects, no proxy, a time limit.
    http: reqwest::Client,
    notes: RwLock<Arc<dyn PublicNotes>>,
    /// The server's own key, once loaded (see `accounts`).
    instance_key: tokio::sync::OnceCell<Arc<keys::SigningKey>>,
}

/// The federation domain. Cheap to clone.
#[derive(Clone)]
pub struct Federation(Arc<FederationInner>);

impl Deref for Federation {
    type Target = FederationInner;

    fn deref(&self) -> &FederationInner {
        &self.0
    }
}

impl Federation {
    /// Builds the domain and registers its section of the personal data export.
    pub fn new(core: Core, identity: Identity, cfg: FederationConfig) -> anyhow::Result<Self> {
        cfg.validate(core.cfg.is_production())?;
        let http = egress::client_builder(Some(cfg.policy()), cfg.timeout())
            .user_agent(format!("Tokuly/{} (+{})", env!("CARGO_PKG_VERSION"), core.cfg.public_url()))
            .build()
            .map_err(|e| anyhow::anyhow!("federation http client: {e}"))?;
        let federation = Self(Arc::new(FederationInner {
            urls: documents::Urls::new(core.cfg.public_url()),
            http,
            notes: RwLock::new(Arc::new(notes::NoNotes)),
            instance_key: tokio::sync::OnceCell::new(),
            core,
            identity,
            cfg,
        }));
        federation.core.exporters.register(Arc::new(cleanup::FederationExporter(federation.clone())));
        Ok(federation)
    }

    /// Connects the notes domain. Until this is called no note is published.
    pub fn set_public_notes(&self, notes: Arc<dyn PublicNotes>) {
        *self.notes.write() = notes;
    }

    pub(crate) fn notes(&self) -> Arc<dyn PublicNotes> {
        self.notes.read().clone()
    }

    /// Registers `FederationService` on the Connect router.
    pub fn register(&self, router: connectrpc::Router) -> connectrpc::Router {
        use tokuly_proto::federation::FederationServiceExt;
        FederationServiceExt::register(Arc::new(self.clone()), router)
    }

    /// The plain HTTP endpoints other servers call: WebFinger and
    /// everything under `/ap/`. Merge it into the API router (the edge
    /// forwards `/.well-known/webfinger` and `/ap/*` to the API unchanged).
    pub fn http_routes(&self) -> axum::Router {
        http::routes(self.clone())
    }
}

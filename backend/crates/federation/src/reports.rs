//! Accounts on other servers as reportable subjects
//! (`SUBJECT_TYPE_REMOTE_ACCOUNT`), through the existing moderation path:
//! engagement files the report, the admin domain handles the case, and a
//! moderator's removal (`admin.content.removed`) suspends the account here.
//!
//! A suspended account is cut off like a suspended server, alone: what it
//! sends is acknowledged and dropped before anything is fetched for it, it
//! cannot be looked up or followed, and follows both ways and its posts in
//! the timelines go at once. Its posts can be reported one by one as notes
//! (`tokuly_notes::remote`).
use std::sync::Arc;

use async_trait::async_trait;
use serde::Deserialize;
use tokuly_core::{
    events::Event,
    prelude::*,
    subject::{SubjectInfo, SubjectResolver},
};
use tokuly_proto::common::SubjectType;

use crate::Federation;

/// The events of the moderation path this domain follows.
pub(crate) const MODERATION_TOPICS: &[&str] = &["admin.content.removed"];

#[derive(Deserialize)]
struct ContentRemoved {
    subject_type: i32,
    subject_id: Uuid,
}

/// Remote accounts for reports: anyone signed in may report one this
/// server knows (they are public on their server), until it is suspended.
struct RemoteAccounts(Federation);

#[async_trait]
impl SubjectResolver for RemoteAccounts {
    async fn resolve(&self, id: &str, viewer: Option<Uuid>) -> AppResult<Option<SubjectInfo>> {
        let (Ok(id), Some(_)) = (Uuid::parse_str(id), viewer) else { return Ok(None) };
        let found: Option<(String, String, String)> = sqlx::query_as(
            "SELECT username, host, display_name FROM federation_remote_actors WHERE id = $1 AND suspended_at IS NULL",
        )
        .bind(id)
        .fetch_optional(&self.0.core.db)
        .await?;
        Ok(found.map(|(username, host, display_name)| {
            let address = format!("@{username}@{host}");
            SubjectInfo {
                id,
                // Nobody here owns it.
                owner_id: Uuid::nil(),
                title: if display_name.is_empty() { address.clone() } else { format!("{display_name} ({address})") },
                path: format!("/fediverse/{address}"),
                image_url: None,
                interactions_enabled: false,
            }
        }))
    }
}

/// Registers the resolver; called once from `Federation::new`.
pub(crate) fn register(federation: &Federation) {
    federation
        .core
        .subjects
        .register(SubjectType::SUBJECT_TYPE_REMOTE_ACCOUNT, Arc::new(RemoteAccounts(federation.clone())));
}

impl Federation {
    /// `admin.content.removed`: a moderator acted on a report of an account
    /// elsewhere. Other subject types are other domains'. Idempotent.
    pub async fn on_moderation_event(&self, event: &Event) -> AppResult<()> {
        let Ok(removal) = event.data::<ContentRemoved>() else { return Ok(()) };
        if removal.subject_type != SubjectType::SUBJECT_TYPE_REMOTE_ACCOUNT as i32 {
            return Ok(());
        }
        self.suspend_actor(removal.subject_id).await
    }

    /// Suspends one account elsewhere (see the module documentation).
    pub(crate) async fn suspend_actor(&self, id: Uuid) -> AppResult<()> {
        let mut tx = self.core.db.begin().await?;
        let uri: Option<String> = sqlx::query_scalar(
            "UPDATE federation_remote_actors SET suspended_at = now() WHERE id = $1 AND suspended_at IS NULL RETURNING uri",
        )
        .bind(id)
        .fetch_optional(&mut *tx)
        .await?;
        let Some(uri) = uri else { return Ok(()) };
        let readers: Vec<Uuid> =
            sqlx::query_scalar("DELETE FROM federation_following WHERE actor_uri = $1 RETURNING user_id")
                .bind(&uri)
                .fetch_all(&mut *tx)
                .await?;
        for user_id in readers {
            self.timeline().remove_reader(&mut tx, user_id, Some(&uri)).await?;
        }
        sqlx::query("DELETE FROM federation_followers WHERE actor_uri = $1").bind(&uri).execute(&mut *tx).await?;
        self.timeline().forget_author(&mut tx, &uri).await?;
        tx.commit().await?;
        Ok(())
    }

    /// Whether a moderator suspended the account whose actor is `uri`.
    pub(crate) async fn actor_suspended(&self, uri: &str) -> AppResult<bool> {
        Ok(sqlx::query_scalar(
            "SELECT EXISTS (SELECT 1 FROM federation_remote_actors WHERE uri = $1 AND suspended_at IS NOT NULL)",
        )
        .bind(uri)
        .fetch_one(&self.core.db)
        .await?)
    }
}

//! Account deletion and suspension, and the personal data export.
use async_trait::async_trait;
use serde::Deserialize;
use tokuly_core::{events::Event, export::DataExporter, prelude::*};

use crate::Federation;

pub(crate) const ACCOUNT_TOPICS: &[&str] = &["identity.user.deleted", "identity.user.banned"];

#[derive(Deserialize)]
struct AccountEvent {
    user_id: Uuid,
}

impl Federation {
    /// `identity.user.deleted` and `identity.user.banned`: the account leaves
    /// the fediverse like one turned off (its followers' servers are told,
    /// and drop its notes). A suspended account stays off when the
    /// suspension is lifted, until its owner turns it on again. Of an erased
    /// account, what this domain keeps goes: its blocks (both ways), hidden servers and what accounts elsewhere did to it now, its key,
    /// publications and deliveries once the farewell is out
    /// (`delivery::purge`). Idempotent.
    pub async fn on_account_event(&self, event: &Event) -> AppResult<()> {
        let Ok(AccountEvent { user_id }) = event.data::<AccountEvent>() else { return Ok(()) };
        self.withdraw(user_id).await?;
        if event.topic != "identity.user.deleted" {
            return Ok(());
        }
        for sql in [
            "DELETE FROM federation_blocked_actors WHERE user_id = $1",
            "DELETE FROM federation_blocked_by WHERE user_id = $1",
            "DELETE FROM federation_hidden_hosts WHERE user_id = $1",
            "DELETE FROM federation_interactions WHERE user_id = $1",
        ] {
            sqlx::query(sql).bind(user_id).execute(&self.core.db).await?;
        }
        Ok(())
    }
}

/// The `federation` section of the personal data export.
pub(crate) struct FederationExporter(pub Federation);

#[async_trait]
impl DataExporter for FederationExporter {
    fn name(&self) -> &'static str {
        "federation"
    }

    async fn export(&self, user_id: Uuid) -> AppResult<serde_json::Value> {
        let db = &self.0.core.db;
        let section = |sql: &'static str| async move {
            let rows: Vec<serde_json::Value> = sqlx::query_scalar(sql).bind(user_id).fetch_all(db).await?;
            AppResult::Ok(serde_json::Value::Array(rows))
        };
        Ok(serde_json::json!({
            // The key itself stays out: it is the server's to keep sealed.
            "account": section(
                "SELECT jsonb_build_object('enabled', enabled, 'public_key_pem', public_key_pem, 'key_created_at', key_created_at,
                        'created_at', created_at, 'disabled_at', disabled_at)
                 FROM federation_accounts WHERE user_id = $1"
            ).await?,
            "remote_following": section(
                "SELECT jsonb_build_object('actor', actor_uri, 'state', state, 'followed_at', created_at)
                 FROM federation_following WHERE user_id = $1 ORDER BY created_at"
            ).await?,
            "remote_followers": section(
                "SELECT jsonb_build_object('actor', actor_uri, 'followed_at', created_at)
                 FROM federation_followers WHERE user_id = $1 ORDER BY created_at"
            ).await?,
            "hidden_remote_servers": section(
                "SELECT jsonb_build_object('host', host, 'hidden_at', created_at)
                 FROM federation_hidden_hosts WHERE user_id = $1 ORDER BY created_at"
            ).await?,
            "remote_interactions": section(
                "SELECT jsonb_build_object('kind', kind, 'note_id', note_id, 'actor', actor_uri, 'url', url, 'at', created_at)
                 FROM federation_interactions WHERE user_id = $1 ORDER BY created_at"
            ).await?,
            "blocked_remote_accounts": section(
                "SELECT jsonb_build_object('actor', actor_uri, 'blocked_at', created_at)
                 FROM federation_blocked_actors WHERE user_id = $1 ORDER BY created_at"
            ).await?,
            "published_notes": section(
                "SELECT jsonb_build_object('note_id', note_id, 'state', state, 'published_at', published_at)
                 FROM federation_notes WHERE author_id = $1 ORDER BY published_at"
            ).await?,
        }))
    }
}

//! Who federates: the opt-in, the account keys, the server's own key, and
//! the settings the owner sees.
//!
//! An account federates while all of these hold, checked whenever it is
//! served or something of it is sent: the server federates, the owner
//! turned it on, the account is in good standing (not suspended, not
//! deleted) and its owner is an adult today (a bot goes by its owner;
//! `tokuly_identity::age`). Turning it off — or erasing the account — tells
//! the followers' servers the actor is gone (`Delete(Person)`, which takes
//! its notes with it there); the key stays until that is delivered.
use std::{sync::Arc, time::Duration};

use tokuly_core::prelude::*;
use tokuly_proto::federation::{FederationSettings, FederationUnavailableReason};

use crate::{
    Federation,
    delivery::{self, Outgoing},
    documents::{self, LocalActor},
    keys::{ACCOUNT_KEY_LABEL, INSTANCE_KEY_LABEL, SigningKey},
};

/// Changes of the setting one account may make per hour (each on makes a key).
const SETTING_CHANGES_PER_HOUR: u32 = 10;
/// Key rotations one account may make per day (each tells every follower's server).
const ROTATIONS_PER_DAY: u32 = 3;

#[derive(Debug, Clone, sqlx::FromRow)]
pub(crate) struct AccountRow {
    pub user_id: Uuid,
    pub actor_id: Uuid,
    pub enabled: bool,
    pub private_key: Vec<u8>,
    pub public_key_pem: String,
    pub key_created_at: Time,
}

const ACCOUNT_COLUMNS: &str = "user_id, actor_id, enabled, private_key, public_key_pem, key_created_at";

/// The public face of an account in good standing.
#[derive(Debug, sqlx::FromRow)]
struct UserRow {
    handle: String,
    display_name: String,
    bot: bool,
}

/// Makes a key off the async threads (RSA key generation takes a while).
async fn generate_key() -> AppResult<SigningKey> {
    tokio::task::spawn_blocking(SigningKey::generate)
        .await
        .map_err(|e| AppError::internal(anyhow::anyhow!("key generation: {e}")))?
        .map_err(AppError::internal)
}

impl Federation {
    pub(crate) async fn account(&self, user_id: Uuid) -> AppResult<Option<AccountRow>> {
        Ok(sqlx::query_as(sqlx::AssertSqlSafe(format!(
            "SELECT {ACCOUNT_COLUMNS} FROM federation_accounts WHERE user_id = $1"
        )))
        .bind(user_id)
        .fetch_optional(&self.core.db)
        .await?)
    }

    /// The account, if it federates now (see the module documentation).
    pub(crate) async fn federating(&self, user_id: Uuid) -> AppResult<Option<LocalActor>> {
        if !self.cfg.enabled {
            return Ok(None);
        }
        let Some(account) = self.account(user_id).await?.filter(|account| account.enabled) else { return Ok(None) };
        let user: Option<UserRow> = sqlx::query_as(
            "SELECT handle::text AS handle, display_name, bot FROM users
             WHERE id = $1 AND banned_at IS NULL AND deleted_at IS NULL",
        )
        .bind(user_id)
        .fetch_optional(&self.core.db)
        .await?;
        let Some(user) = user else { return Ok(None) };
        if tokuly_identity::age::is_minor(&self.core, user_id).await? {
            return Ok(None);
        }
        let summary = tokuly_identity::summary(&self.core, user_id).await?;
        let avatar_url = summary.avatar.as_option().map(|image| image.url.clone()).filter(|url| !url.is_empty());
        Ok(Some(LocalActor {
            id: user_id,
            actor_id: account.actor_id,
            handle: user.handle,
            display_name: user.display_name,
            bot: user.bot,
            avatar_url,
            public_key_pem: account.public_key_pem,
        }))
    }

    /// The account with this handle, if it federates now.
    pub(crate) async fn federating_by_handle(&self, handle: &str) -> AppResult<Option<LocalActor>> {
        let id: Option<Uuid> = sqlx::query_scalar("SELECT id FROM users WHERE handle = $1::citext")
            .bind(handle)
            .fetch_optional(&self.core.db)
            .await?;
        match id {
            Some(id) => self.federating(id).await,
            None => Ok(None),
        }
    }

    /// The account other servers know by `actor_id`, if it federates now.
    pub(crate) async fn federating_actor(&self, actor_id: Uuid) -> AppResult<Option<LocalActor>> {
        match self.account_of_actor(actor_id).await? {
            Some(user_id) => self.federating(user_id).await,
            None => Ok(None),
        }
    }

    /// The account other servers know by `actor_id`, whether it federates or not.
    pub(crate) async fn account_of_actor(&self, actor_id: Uuid) -> AppResult<Option<Uuid>> {
        Ok(sqlx::query_scalar("SELECT user_id FROM federation_accounts WHERE actor_id = $1")
            .bind(actor_id)
            .fetch_optional(&self.core.db)
            .await?)
    }

    /// The account's private key, unsealed.
    pub(crate) fn signing_key(&self, account: &AccountRow) -> AppResult<SigningKey> {
        let der = self.core.keys.open(ACCOUNT_KEY_LABEL, &account.private_key).ok_or_else(|| {
            AppError::internal(anyhow::anyhow!("the federation key of {} does not open", account.user_id))
        })?;
        SigningKey::from_pkcs8(&der).map_err(AppError::internal)
    }

    /// The server's own key: made the first time it is needed, kept in memory after.
    pub(crate) async fn instance_key(&self) -> AppResult<Arc<SigningKey>> {
        self.instance_key
            .get_or_try_init(|| async {
                let load = || async {
                    let row: Option<(Vec<u8>,)> =
                        sqlx::query_as("SELECT private_key FROM federation_instance_key WHERE id = 1")
                            .fetch_optional(&self.core.db)
                            .await?;
                    AppResult::Ok(row)
                };
                if load().await?.is_none() {
                    let key = generate_key().await?;
                    let sealed = self.core.keys.seal(INSTANCE_KEY_LABEL, &key.to_pkcs8().map_err(AppError::internal)?);
                    // Two servers starting together: the first key stays.
                    sqlx::query(
                        "INSERT INTO federation_instance_key (id, private_key, public_key_pem) VALUES (1, $1, $2) ON CONFLICT (id) DO NOTHING",
                    )
                    .bind(sealed)
                    .bind(key.public_key_pem().map_err(AppError::internal)?)
                    .execute(&self.core.db)
                    .await?;
                }
                let (sealed,) = load().await?.ok_or_else(|| AppError::internal(anyhow::anyhow!("the server's federation key is missing")))?;
                let der = self
                    .core
                    .keys
                    .open(INSTANCE_KEY_LABEL, &sealed)
                    .ok_or_else(|| AppError::internal(anyhow::anyhow!("the server's federation key does not open")))?;
                Ok(Arc::new(SigningKey::from_pkcs8(&der).map_err(AppError::internal)?))
            })
            .await
            .cloned()
    }

    pub(crate) async fn instance_public_key(&self) -> AppResult<String> {
        self.instance_key().await?.public_key_pem().map_err(AppError::internal)
    }

    /// Why the account cannot federate, if it cannot.
    async fn unavailable(&self, user_id: Uuid) -> AppResult<FederationUnavailableReason> {
        Ok(if !self.cfg.enabled {
            FederationUnavailableReason::FEDERATION_UNAVAILABLE_REASON_SERVER
        } else if tokuly_identity::age::is_minor(&self.core, user_id).await? {
            FederationUnavailableReason::FEDERATION_UNAVAILABLE_REASON_MINOR
        } else {
            FederationUnavailableReason::FEDERATION_UNAVAILABLE_REASON_UNSPECIFIED
        })
    }

    pub(crate) async fn settings(&self, user_id: Uuid) -> AppResult<FederationSettings> {
        let reason = self.unavailable(user_id).await?;
        let account = self.account(user_id).await?.filter(|account| account.enabled);
        let handle: String = sqlx::query_scalar("SELECT handle::text FROM users WHERE id = $1")
            .bind(user_id)
            .fetch_one(&self.core.db)
            .await?;
        let enabled =
            account.is_some() && reason == FederationUnavailableReason::FEDERATION_UNAVAILABLE_REASON_UNSPECIFIED;
        let (followers, following): (i64, i64) = if enabled {
            sqlx::query_as(
                "SELECT (SELECT count(*) FROM federation_followers WHERE user_id = $1),
                        (SELECT count(*) FROM federation_following WHERE user_id = $1)",
            )
            .bind(user_id)
            .fetch_one(&self.core.db)
            .await?
        } else {
            (0, 0)
        };
        Ok(FederationSettings {
            enabled,
            unavailable_reason: reason.into(),
            address: self.urls.address(&handle),
            actor_url: account
                .as_ref()
                .filter(|_| enabled)
                .map(|account| self.urls.actor(account.actor_id))
                .unwrap_or_default(),
            key_created_at: opt_ts(account.filter(|_| enabled).map(|account| account.key_created_at)),
            remote_follower_count: followers.min(i32::MAX as i64) as i32,
            remote_following_count: following.min(i32::MAX as i64) as i32,
            ..Default::default()
        })
    }

    /// Turns federation on or off for the account.
    pub(crate) async fn set_enabled(&self, user_id: Uuid, enabled: bool) -> AppResult<()> {
        self.core
            .cache
            .rate_limit(&format!("federation:setting:{user_id}"), SETTING_CHANGES_PER_HOUR, Duration::from_secs(3600))
            .await?;
        if !enabled {
            return self.withdraw(user_id).await;
        }
        match self.unavailable(user_id).await? {
            FederationUnavailableReason::FEDERATION_UNAVAILABLE_REASON_UNSPECIFIED => {}
            FederationUnavailableReason::FEDERATION_UNAVAILABLE_REASON_MINOR => {
                bail!(precondition, "MINORS_CANNOT_FEDERATE", "accounts under 18 cannot federate")
            }
            _ => bail!(precondition, "FEDERATION_UNAVAILABLE", "this server does not federate"),
        }
        if self.account(user_id).await?.is_none() {
            let key = generate_key().await?;
            let sealed = self.core.keys.seal(ACCOUNT_KEY_LABEL, &key.to_pkcs8().map_err(AppError::internal)?);
            // Two requests at once: the first key stays.
            sqlx::query(
                "INSERT INTO federation_accounts (user_id, private_key, public_key_pem) VALUES ($1, $2, $3)
                 ON CONFLICT (user_id) DO NOTHING",
            )
            .bind(user_id)
            .bind(sealed)
            .bind(key.public_key_pem().map_err(AppError::internal)?)
            .execute(&self.core.db)
            .await?;
        }
        let mut tx = self.core.db.begin().await?;
        sqlx::query("UPDATE federation_accounts SET enabled = true, disabled_at = NULL WHERE user_id = $1")
            .bind(user_id)
            .execute(&mut *tx)
            .await?;
        // The farewell of an earlier "off" must not arrive after this "on".
        sqlx::query(
            "UPDATE federation_deliveries SET status = 'cancelled', next_attempt_at = NULL, completed_at = now()
             WHERE user_id = $1 AND kind = 'delete_actor' AND status IN ('pending', 'retrying')",
        )
        .bind(user_id)
        .execute(&mut *tx)
        .await?;
        tx.commit().await?;
        Ok(())
    }

    /// Takes the account off the fediverse: its followers' servers are told
    /// it is gone, the servers of the accounts it follows that it stops
    /// following them; its followers, follows and publications here are
    /// dropped. Does nothing for an account that does not federate.
    pub(crate) async fn withdraw(&self, user_id: Uuid) -> AppResult<()> {
        let mut tx = self.core.db.begin().await?;
        let account: Option<(bool, Uuid)> =
            sqlx::query_as("SELECT enabled, actor_id FROM federation_accounts WHERE user_id = $1 FOR UPDATE")
                .bind(user_id)
                .fetch_optional(&mut *tx)
                .await?;
        let Some((true, actor_id)) = account else { return Ok(()) };
        let inboxes = delivery::follower_inboxes(&mut tx, user_id).await?;
        let farewell = documents::delete_actor(&self.urls, actor_id, new_id());
        let mut queued = delivery::queue(
            &mut tx,
            &Outgoing { user_id, kind: "delete_actor", activity: &farewell, note: None },
            &inboxes,
        )
        .await?;
        queued.extend(self.unfollow_all(&mut tx, user_id, actor_id).await?);
        sqlx::query("UPDATE federation_accounts SET enabled = false, disabled_at = now() WHERE user_id = $1")
            .bind(user_id)
            .execute(&mut *tx)
            .await?;
        sqlx::query("DELETE FROM federation_followers WHERE user_id = $1").bind(user_id).execute(&mut *tx).await?;
        delivery::forget_notes(&mut tx, user_id, None).await?;
        // The notes went with the actor; turned on again, they are not sent again.
        sqlx::query("UPDATE federation_notes SET state = 'withdrawn' WHERE author_id = $1 AND state = 'published'")
            .bind(user_id)
            .execute(&mut *tx)
            .await?;
        tx.commit().await?;
        self.dispatch(&queued).await;
        Ok(())
    }

    /// Replaces the account's key and tells its followers' servers
    /// (`Update(Person)` with the new key; they also fetch it again when an
    /// old signature fails).
    pub(crate) async fn rotate_key(&self, user_id: Uuid) -> AppResult<()> {
        let Some(actor) = self.federating(user_id).await? else {
            bail!(precondition, "FEDERATION_OFF", "the account does not federate")
        };
        self.core
            .cache
            .rate_limit(&format!("federation:rotate:{user_id}"), ROTATIONS_PER_DAY, Duration::from_secs(24 * 3600))
            .await?;
        let key = generate_key().await?;
        let pem = key.public_key_pem().map_err(AppError::internal)?;
        let sealed = self.core.keys.seal(ACCOUNT_KEY_LABEL, &key.to_pkcs8().map_err(AppError::internal)?);
        let actor = LocalActor { public_key_pem: pem.clone(), ..actor };
        let announcement = documents::update_actor(&self.urls, &actor, new_id());
        let mut tx = self.core.db.begin().await?;
        let updated = sqlx::query(
            "UPDATE federation_accounts SET private_key = $2, public_key_pem = $3, key_created_at = now()
             WHERE user_id = $1 AND enabled",
        )
        .bind(user_id)
        .bind(sealed)
        .bind(&pem)
        .execute(&mut *tx)
        .await?;
        ensure!(updated.rows_affected() == 1, precondition, "FEDERATION_OFF", "the account does not federate");
        let inboxes = delivery::follower_inboxes(&mut tx, user_id).await?;
        let queued = delivery::queue(
            &mut tx,
            &Outgoing { user_id, kind: "update_actor", activity: &announcement, note: None },
            &inboxes,
        )
        .await?;
        tx.commit().await?;
        self.dispatch(&queued).await;
        Ok(())
    }
}

//! Deliveries: one activity for one inbox of another server
//! (`federation_deliveries`).
//!
//! A delivery is stored in the transaction that decides it, then settled
//! by attempts. Each attempt is one `federation.deliver` job; a failed one
//! schedules the next (`next_attempt_at`, growing fourfold), and a sweep
//! queues whatever is due — so a retry survives restarts and a lost job only
//! delays a delivery. An answer of 2xx delivers it; any other 4xx (but 408
//! and 429) fails it for good, as does running out of attempts.
//!
//! Every attempt asks again whether it may still go: a note's Create or
//! Update only while that publication of the note stands, a Follow only
//! while that follow stands, an account's activities only while it
//! federates (its farewell only while it does not). It is signed then, with the account's key as it is then, and sent
//! through the egress guard like every request to another server.
use std::{sync::Arc, time::Duration};

use axum::http::Method;
use opentelemetry::KeyValue;
use serde::{Deserialize, Serialize};
use serde_json::Value;
use sqlx::PgConnection;
use tokuly_core::{egress, prelude::*};

use crate::{Federation, documents, signatures};

pub const DELIVER_JOB: &str = "federation.deliver";
/// How much of an inbox's answer is read.
const MAX_ANSWER_BYTES: usize = 16 * 1024;

/// The job payload.
#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct DeliverJob {
    pub delivery_id: Uuid,
}

/// An activity to deliver.
pub(crate) struct Outgoing<'a> {
    /// Whose key signs it.
    pub user_id: Uuid,
    /// `create`, `update`, `delete`, `accept`, `reject`, `update_actor`,
    /// `delete_actor`, `follow`, `undo_follow`.
    pub kind: &'static str,
    pub activity: &'a Value,
    /// For `create` and `update`: the note and its generation.
    pub note: Option<(Uuid, i32)>,
}

/// The inboxes the account's followers' servers take deliveries at, each once.
pub(crate) async fn follower_inboxes(tx: &mut PgConnection, user_id: Uuid) -> AppResult<Vec<String>> {
    Ok(sqlx::query_scalar(
        "SELECT DISTINCT COALESCE(a.shared_inbox, a.inbox) FROM federation_followers f
         JOIN federation_remote_actors a ON a.uri = f.actor_uri WHERE f.user_id = $1",
    )
    .bind(user_id)
    .fetch_all(&mut *tx)
    .await?)
}

/// Forgets what the deliveries of a withdrawn note (or, with `note_id`
/// `None`, of every note of `user_id`) said: their activities keep only
/// their ID and type, and those not sent yet will not be. In flight ones
/// are left to `still_wanted`, which cancels their next attempt.
pub(crate) async fn forget_notes(tx: &mut PgConnection, user_id: Uuid, note_id: Option<Uuid>) -> AppResult<()> {
    sqlx::query(
        "UPDATE federation_deliveries
         SET activity = jsonb_build_object('id', activity -> 'id', 'type', activity -> 'type'),
             status = CASE WHEN status IN ('pending', 'retrying') AND claimed_at IS NULL THEN 'cancelled' ELSE status END,
             last_error = CASE WHEN status IN ('pending', 'retrying') AND claimed_at IS NULL THEN 'the note was withdrawn' ELSE last_error END,
             next_attempt_at = CASE WHEN status IN ('pending', 'retrying') AND claimed_at IS NULL THEN NULL ELSE next_attempt_at END,
             completed_at = CASE WHEN status IN ('pending', 'retrying') AND claimed_at IS NULL THEN now() ELSE completed_at END
         WHERE user_id = $1 AND kind IN ('create', 'update') AND ($2::uuid IS NULL OR note_id = $2)",
    )
    .bind(user_id)
    .bind(note_id)
    .execute(&mut *tx)
    .await?;
    Ok(())
}

/// Stores the deliveries of `out` to `inboxes` (once per activity and
/// inbox, whatever happens twice). Hand the IDs to [`Federation::dispatch`]
/// after the commit.
/// Queues an activity of this server's own (signed with its key, naming no
/// account here) for `inbox`: a forwarded report (`flag`). Queued once per
/// activity ID and inbox.
pub(crate) async fn queue_from_server(
    tx: &mut PgConnection,
    kind: &'static str,
    activity: &Value,
    inbox: &str,
) -> AppResult<Option<Uuid>> {
    Ok(sqlx::query_scalar(
        "INSERT INTO federation_deliveries (user_id, kind, activity_id, inbox, activity, next_attempt_at)
         VALUES (NULL, $1, $2, $3, $4, now() + interval '2 minutes')
         ON CONFLICT (activity_id, inbox) DO NOTHING RETURNING id",
    )
    .bind(kind)
    .bind(activity["id"].as_str().unwrap_or_default())
    .bind(inbox)
    .bind(activity)
    .fetch_optional(&mut *tx)
    .await?)
}

pub(crate) async fn queue(tx: &mut PgConnection, out: &Outgoing<'_>, inboxes: &[String]) -> AppResult<Vec<Uuid>> {
    if inboxes.is_empty() {
        return Ok(Vec::new());
    }
    let activity_id = out.activity["id"].as_str().unwrap_or_default();
    // `next_attempt_at` is the safety net: if the job is lost, the sweep queues another.
    Ok(sqlx::query_scalar(
        "INSERT INTO federation_deliveries (user_id, kind, activity_id, note_id, generation, inbox, activity, next_attempt_at)
         SELECT $1, $2, $3, $4, $5, inbox, $7, now() + interval '2 minutes' FROM unnest($6::text[]) AS inbox
         ON CONFLICT (activity_id, inbox) DO NOTHING RETURNING id",
    )
    .bind(out.user_id)
    .bind(out.kind)
    .bind(activity_id)
    .bind(out.note.map(|(id, _)| id))
    .bind(out.note.map(|(_, generation)| generation))
    .bind(inboxes)
    .bind(out.activity)
    .fetch_all(&mut *tx)
    .await?)
}

#[derive(Debug, Clone, sqlx::FromRow)]
pub(crate) struct DeliveryRow {
    pub id: Uuid,
    /// Whose key signs it; `None`: this server's own (a forwarded report).
    pub user_id: Option<Uuid>,
    pub kind: String,
    pub note_id: Option<Uuid>,
    pub generation: Option<i32>,
    pub inbox: String,
    pub activity: Value,
    pub attempt_count: i32,
}

/// How one attempt ended.
#[derive(Debug, PartialEq, Eq)]
pub enum Outcome {
    Delivered,
    /// Worth trying again later (network, 5xx, 408, 429).
    Retry(String),
    /// Never going to work (another 4xx, a refused address).
    Failed(String),
    /// Not to be sent any more.
    Cancelled(&'static str),
}

impl Federation {
    /// Queues the first attempt of each delivery. A job that cannot be
    /// queued is left to the sweep.
    pub(crate) async fn dispatch(&self, ids: &[Uuid]) {
        for delivery_id in ids {
            if let Err(e) = self.core.jobs.enqueue(DELIVER_JOB, &DeliverJob { delivery_id: *delivery_id }).await {
                tracing::warn!(%delivery_id, error = %e, "federation delivery not queued; the sweep will pick it up");
            }
        }
    }

    /// Whether the delivery may still go, and if not, why.
    async fn still_wanted(&self, delivery: &DeliveryRow) -> AppResult<Option<&'static str>> {
        // Nothing goes to a suspended server, not even a withdrawal.
        let host = url::Url::parse(&delivery.inbox).ok().and_then(|url| crate::remote::authority(&url));
        if let Some(host) = host
            && self.policy_of(&host).await? == crate::instances::Policy::Suspend
        {
            return Ok(Some("the server is suspended"));
        }
        // This server's own: wanted while it federates.
        let Some(user_id) = delivery.user_id else {
            return Ok((!self.cfg.enabled).then_some("the server does not federate"));
        };
        let enabled: Option<bool> = sqlx::query_scalar("SELECT enabled FROM federation_accounts WHERE user_id = $1")
            .bind(user_id)
            .fetch_optional(&self.core.db)
            .await?;
        // Withdrawals go out while the key is there, whatever the account's
        // standing now — and even once the server stopped federating: what
        // was decided before is still owed to the other servers.
        match delivery.kind.as_str() {
            "delete_actor" => return Ok((enabled == Some(true)).then_some("the account federates again")),
            "delete" | "undo_follow" => return Ok(enabled.is_none().then_some("the account is gone")),
            _ => {}
        }
        if !self.cfg.enabled {
            return Ok(Some("the server does not federate"));
        }
        if self.federating(user_id).await?.is_none() {
            return Ok(Some("the account does not federate"));
        }
        if delivery.kind == "follow" {
            let standing: bool =
                sqlx::query_scalar("SELECT EXISTS (SELECT 1 FROM federation_following WHERE follow_id = $1)")
                    .bind(delivery.activity["id"].as_str().unwrap_or_default())
                    .fetch_one(&self.core.db)
                    .await?;
            if !standing {
                return Ok(Some("the follow was withdrawn"));
            }
        }
        if let (Some(note_id), Some(generation)) = (delivery.note_id, delivery.generation) {
            let standing: Option<bool> = sqlx::query_scalar(
                "SELECT state = 'published' AND generation = $2 FROM federation_notes WHERE note_id = $1",
            )
            .bind(note_id)
            .bind(generation)
            .fetch_optional(&self.core.db)
            .await?;
            if standing != Some(true) {
                return Ok(Some("the note was withdrawn"));
            }
        }
        Ok(None)
    }

    /// Signs and sends one attempt.
    async fn send(&self, delivery: &DeliveryRow) -> AppResult<Outcome> {
        let (key, key_id) = match delivery.user_id {
            Some(user_id) => {
                let Some(account) = self.account(user_id).await? else {
                    return Ok(Outcome::Cancelled("the account is gone"));
                };
                (Arc::new(self.signing_key(&account)?), self.urls.key_id(account.actor_id))
            }
            None => (self.instance_key().await?, self.urls.instance_key_id()),
        };
        let url = match self.check_remote_url(&delivery.inbox) {
            Ok(url) => url,
            Err(e) => return Ok(Outcome::Failed(e.to_string())),
        };
        let body = delivery.activity.to_string().into_bytes();
        let headers = signatures::sign_request(
            &key,
            &key_id,
            &Method::POST,
            &url,
            Some(&body),
            documents::ACTIVITY_JSON,
            chrono::Utc::now(),
        )
        .map_err(AppError::internal)?;
        let mut request = self.http.post(url).header("content-type", documents::ACTIVITY_JSON);
        for (name, value) in headers.into_iter().filter(|(name, _)| *name != "host") {
            request = request.header(name, value);
        }
        let mut response = match request.body(body).send().await {
            Ok(response) => response,
            Err(e) if egress::refusal_of(&e).is_some() => {
                return Ok(Outcome::Failed("address not allowed".into()));
            }
            Err(e) if e.is_timeout() => return Ok(Outcome::Retry("timeout".into())),
            Err(_) => return Ok(Outcome::Retry("connection failed".into())),
        };
        if egress::check_peer(&response, self.cfg.policy()).is_err() {
            return Ok(Outcome::Failed("address not allowed".into()));
        }
        let status = response.status().as_u16();
        // The other end is not ours: read a bounded amount, and nothing of it is kept.
        let _ = egress::read_capped(&mut response, MAX_ANSWER_BYTES).await;
        Ok(match status {
            200..=299 => Outcome::Delivered,
            408 | 429 | 500..=599 => Outcome::Retry(format!("HTTP {status}")),
            _ => Outcome::Failed(format!("HTTP {status}")),
        })
    }

    /// Makes the next attempt at a delivery, if one is due and nobody else
    /// is making it: the body of the `federation.deliver` job. Returns how
    /// it ended, `None` when there was nothing to do.
    pub async fn deliver(&self, delivery_id: Uuid) -> AppResult<Option<Outcome>> {
        let claimed: Option<DeliveryRow> = sqlx::query_as(
            "UPDATE federation_deliveries SET claimed_at = now()
             WHERE id = $1 AND status IN ('pending', 'retrying') AND (claimed_at IS NULL OR claimed_at < now() - interval '5 minutes')
             RETURNING id, user_id, kind, note_id, generation, inbox, activity, attempt_count",
        )
        .bind(delivery_id)
        .fetch_optional(&self.core.db)
        .await?;
        let Some(delivery) = claimed else { return Ok(None) };
        let outcome = match self.still_wanted(&delivery).await? {
            Some(why) => Outcome::Cancelled(why),
            None => self.send(&delivery).await?,
        };
        self.settle(&delivery, &outcome).await?;
        Ok(Some(outcome))
    }

    async fn settle(&self, delivery: &DeliveryRow, outcome: &Outcome) -> AppResult<()> {
        let attempts = delivery.attempt_count + i32::from(!matches!(outcome, Outcome::Cancelled(_)));
        let (status, error, next) = match outcome {
            Outcome::Delivered => ("delivered", String::new(), None),
            Outcome::Cancelled(why) => ("cancelled", (*why).to_owned(), None),
            Outcome::Failed(why) => ("failed", why.clone(), None),
            Outcome::Retry(why) if attempts >= self.cfg.max_attempts => ("failed", why.clone(), None),
            Outcome::Retry(why) => ("retrying", why.clone(), Some(chrono::Utc::now() + self.cfg.retry_delay(attempts))),
        };
        sqlx::query(
            "UPDATE federation_deliveries SET status = $2, last_error = $3, attempt_count = $4, next_attempt_at = $5, claimed_at = NULL,
                    completed_at = CASE WHEN $5::timestamptz IS NULL THEN now() END
             WHERE id = $1",
        )
        .bind(delivery.id)
        .bind(status)
        .bind(error)
        .bind(attempts)
        .bind(next)
        .execute(&self.core.db)
        .await?;
        Ok(())
    }

    /// Queues every delivery whose next attempt is due. Run periodically;
    /// returns how many were queued.
    pub async fn queue_due_deliveries(&self) -> AppResult<usize> {
        // Moving the due time forward is the lease: a job that gets lost is queued again later.
        let due: Vec<Uuid> = sqlx::query_scalar(
            "UPDATE federation_deliveries SET next_attempt_at = now() + interval '5 minutes'
             WHERE id IN (SELECT id FROM federation_deliveries WHERE next_attempt_at <= now()
                          ORDER BY next_attempt_at LIMIT 500 FOR UPDATE SKIP LOCKED)
             RETURNING id",
        )
        .fetch_all(&self.core.db)
        .await?;
        self.dispatch(&due).await;
        Ok(due.len())
    }

    /// Records how many deliveries wait to be sent, by status (pending, retrying):
    /// `tokuly.federation.deliveries.waiting`.
    pub(crate) async fn report_waiting_deliveries(&self) -> AppResult<()> {
        let waiting: Vec<(String, i64)> = sqlx::query_as(
            "SELECT status, count(*) FROM federation_deliveries WHERE status IN ('pending', 'retrying') GROUP BY status",
        )
        .fetch_all(&self.core.db)
        .await?;
        for status in ["pending", "retrying"] {
            let count = waiting.iter().find(|(name, _)| name == status).map_or(0, |(_, count)| *count);
            self.waiting_deliveries.record(u64::try_from(count).unwrap_or(0), &[KeyValue::new("status", status)]);
        }
        Ok(())
    }

    /// Drops settled deliveries after a week, accounts that were turned off
    /// once nothing is left to tell their followers' servers, and what was
    /// kept of other servers' accounts that follow nobody here (unless a
    /// moderator suspended them). The hourly janitor (`workers`).
    pub async fn purge(&self) -> AppResult<()> {
        sqlx::query(
            "DELETE FROM federation_deliveries WHERE next_attempt_at IS NULL AND status NOT IN ('pending', 'retrying')
             AND created_at < now() - interval '7 days'",
        )
        .execute(&self.core.db)
        .await?;
        let gone: Vec<Uuid> = sqlx::query_scalar(
            "DELETE FROM federation_accounts a WHERE NOT a.enabled AND a.disabled_at < now() - interval '1 day'
             AND NOT EXISTS (SELECT 1 FROM federation_deliveries d WHERE d.user_id = a.user_id AND d.status IN ('pending', 'retrying'))
             RETURNING a.user_id",
        )
        .fetch_all(&self.core.db)
        .await?;
        // Accounts elsewhere that follow nobody here, nobody here follows, did
        // nothing to our notes that is kept (their likes would go uncounted
        // and could not be undone), and have not been heard of for a week.
        // A suspended account is kept: its row is the suspension, and nothing
        // refreshes it (its deliveries are dropped, lookups refused).
        sqlx::query(
            "DELETE FROM federation_remote_actors a WHERE a.fetched_at < now() - interval '7 days'
             AND a.suspended_at IS NULL
             AND NOT EXISTS (SELECT 1 FROM federation_followers f WHERE f.actor_uri = a.uri)
             AND NOT EXISTS (SELECT 1 FROM federation_following f WHERE f.actor_uri = a.uri)
             AND NOT EXISTS (SELECT 1 FROM federation_interactions x WHERE x.actor_uri = a.uri)",
        )
        .execute(&self.core.db)
        .await?;
        // What is kept about erased accounts goes with their key.
        sqlx::query(
            "DELETE FROM federation_notes n USING users u WHERE n.author_id = u.id AND u.deleted_at IS NOT NULL AND n.author_id = ANY($1)",
        )
        .bind(&gone)
        .execute(&self.core.db)
        .await?;
        Ok(())
    }

    /// For the worker: the lease of a delivery job outlasts the slowest attempt.
    pub(crate) fn delivery_lease(&self) -> Duration {
        self.cfg.timeout() * 2 + Duration::from_secs(30)
    }
}

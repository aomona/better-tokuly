//! Activities other servers post to the inboxes (an account's, or the
//! shared one).
//!
//! Nothing is believed before the signature is: the request must be signed
//! (see [`crate::signatures`]) by a key whose owner is the activity's
//! actor. The key is fetched from its server through the egress guard and
//! cached; a signature that fails with a cached key fetches it once more
//! (the other side may have rotated it). The request must have been made to
//! this server's host. Each server may post `inbox_per_host_per_minute`
//! activities a minute, counted once its signature holds. A signed request
//! is taken once: the same key, inbox, date and body again is refused.
//!
//! Understood: `Follow` of an account that federates (accepted at once,
//! unless that account blocked the follower or has as many followers as
//! allowed: then rejected), `Undo` of such a Follow, and `Delete` of the
//! actor itself (its follows go). Everything else is acknowledged and
//! ignored for now.
use std::time::Duration;

use axum::http::{HeaderMap, Method, StatusCode};
use serde_json::Value;
use tokuly_core::prelude::*;

use crate::{
    Federation,
    delivery::{self, Outgoing},
    documents,
    remote::{FetchError, RemoteActor, authority},
    signatures::SignedRequest,
};

/// The largest activity accepted.
pub(crate) const MAX_ACTIVITY_BYTES: usize = 256 * 1024;
/// Activities one address may post per minute, whoever signs them.
const POSTS_PER_ADDRESS_PER_MINUTE: u32 = 600;
/// How long a signed request is remembered: the dates a signature is
/// accepted with lie within this span (`signatures::MAX_SKEW` either way).
const REPLAY_MEMORY: Duration = Duration::from_secs(2 * 3600 + 300);
/// A cached key that fails is fetched again only if it is older than this.
const REFETCH_AFTER: chrono::Duration = chrono::Duration::minutes(1);

/// What an inbox answers.
pub(crate) type Answer = (StatusCode, &'static str);

/// An inbox request as it arrived.
pub(crate) struct Delivered<'a> {
    /// The account whose inbox it is; `None` for the shared inbox.
    pub inbox_of: Option<Uuid>,
    pub method: &'a Method,
    pub path_and_query: &'a str,
    pub host: Option<&'a str>,
    pub headers: &'a HeaderMap,
    pub body: &'a [u8],
    pub client_ip: Option<String>,
}

/// The ID an activity field names, as a string or as an object with an `id`.
fn id_of(value: &Value) -> Option<&str> {
    value.as_str().or_else(|| value["id"].as_str())
}

impl Federation {
    /// Handles one posted activity; the status (and a word for logs) to answer with.
    pub(crate) async fn receive(&self, request: Delivered<'_>) -> Answer {
        match self.try_receive(request).await {
            Ok(answer) | Err(answer) => answer,
        }
    }

    async fn try_receive(&self, request: Delivered<'_>) -> Result<Answer, Answer> {
        if request.body.len() > MAX_ACTIVITY_BYTES {
            return Err((StatusCode::PAYLOAD_TOO_LARGE, "too large"));
        }
        if let Some(ip) = &request.client_ip {
            self.core
                .cache
                .rate_limit(&format!("federation:inbox:ip:{ip}"), POSTS_PER_ADDRESS_PER_MINUTE, Duration::from_secs(60))
                .await
                .map_err(|_| (StatusCode::TOO_MANY_REQUESTS, "slow down"))?;
        }
        let now = chrono::Utc::now();
        let signed = SignedRequest::read(
            request.method,
            request.path_and_query,
            request.host,
            request.headers,
            Some(request.body),
            now,
        )
        .map_err(|_| (StatusCode::UNAUTHORIZED, "signature"))?;
        // The signature covers the host: a request recorded at another server's inbox is not for this one.
        if !request.host.is_some_and(|host| self.urls.is_host(host)) {
            return Err((StatusCode::UNAUTHORIZED, "host"));
        }
        let activity: Value =
            serde_json::from_slice(request.body).map_err(|_| (StatusCode::BAD_REQUEST, "not JSON"))?;
        let actor_uri = activity["actor"].as_str().ok_or((StatusCode::BAD_REQUEST, "no actor"))?.to_owned();
        let actor_url = self.check_remote_url(&actor_uri).map_err(|_| (StatusCode::BAD_REQUEST, "actor"))?;
        let host = authority(&actor_url).ok_or((StatusCode::BAD_REQUEST, "actor"))?;
        // The key must be on the actor's server before anything is fetched for it.
        let key_host = url::Url::parse(&signed.key_id).ok().and_then(|url| authority(&url));
        if key_host.as_deref() != Some(host.as_str()) {
            return Err((StatusCode::UNAUTHORIZED, "key"));
        }
        let is_self_delete = activity["type"] == "Delete" && id_of(&activity["object"]) == Some(actor_uri.as_str());
        let requester = request.client_ip.as_deref();
        let signer = match self.verified_signer(&signed, requester).await {
            Ok(signer) => signer,
            // An account that is gone cannot show its key any more: nothing to undo.
            Err(_) if is_self_delete => return Ok((StatusCode::ACCEPTED, "unknown actor")),
            Err(answer) => return Err(answer),
        };
        if signer.uri != actor_uri {
            return Err((StatusCode::UNAUTHORIZED, "signed by someone else"));
        }
        // A request is taken once: a recording sent again (Follow after Undo) is refused.
        let first = self
            .core
            .cache
            .set_nx(&format!("federation:seen:{}", signed.replay_key()), "1", REPLAY_MEMORY)
            .await
            .map_err(|_| (StatusCode::SERVICE_UNAVAILABLE, "try again"))?;
        if !first {
            return Err((StatusCode::UNAUTHORIZED, "replayed"));
        }
        // Counted once the signature holds: nobody else can use up a server's share by naming it.
        self.core
            .cache
            .rate_limit(
                &format!("federation:inbox:host:{host}"),
                self.cfg.inbox_per_host_per_minute,
                Duration::from_secs(60),
            )
            .await
            .map_err(|_| (StatusCode::TOO_MANY_REQUESTS, "slow down"))?;
        self.act(request.inbox_of, &signer, &activity).await.map_err(|e| {
            tracing::warn!(error = %e, actor = %signer.uri, "federation: activity not handled");
            (StatusCode::INTERNAL_SERVER_ERROR, "error")
        })
    }

    /// The actor whose key made the signature.
    async fn verified_signer(&self, signed: &SignedRequest, requester: Option<&str>) -> Result<RemoteActor, Answer> {
        let unverified = |e: FetchError| {
            tracing::debug!(error = %e, key = %signed.key_id, "federation: key not had");
            (StatusCode::UNAUTHORIZED, "key")
        };
        let actor = self.actor_for_key(&signed.key_id, false, requester).await.map_err(unverified)?;
        if signed.verify(&actor.public_key_pem) {
            return Ok(actor);
        }
        if chrono::Utc::now() - actor.fetched_at < REFETCH_AFTER {
            return Err((StatusCode::UNAUTHORIZED, "signature"));
        }
        let actor = self.actor_for_key(&signed.key_id, true, requester).await.map_err(unverified)?;
        if signed.verify(&actor.public_key_pem) { Ok(actor) } else { Err((StatusCode::UNAUTHORIZED, "signature")) }
    }

    async fn act(&self, inbox_of: Option<Uuid>, signer: &RemoteActor, activity: &Value) -> AppResult<Answer> {
        match activity["type"].as_str() {
            Some("Follow") => self.followed(inbox_of, signer, activity).await,
            Some("Undo") if activity["object"]["type"] == "Follow" || activity["object"].is_string() => {
                self.unfollowed(signer, activity).await
            }
            Some("Delete") if id_of(&activity["object"]) == Some(signer.uri.as_str()) => {
                // The account is gone on its server: so are its follows.
                sqlx::query("DELETE FROM federation_remote_actors WHERE uri = $1")
                    .bind(&signer.uri)
                    .execute(&self.core.db)
                    .await?;
                Ok((StatusCode::ACCEPTED, "deleted"))
            }
            _ => Ok((StatusCode::ACCEPTED, "ignored")),
        }
    }

    async fn followed(&self, inbox_of: Option<Uuid>, signer: &RemoteActor, activity: &Value) -> AppResult<Answer> {
        let follow_id = activity["id"].as_str().filter(|id| !id.is_empty() && id.len() <= 2048);
        let target = id_of(&activity["object"]).and_then(|object| self.urls.actor_id(object));
        let (Some(follow_id), Some(user_id)) = (follow_id, target) else {
            return Ok((StatusCode::BAD_REQUEST, "not a follow of an account here"));
        };
        if inbox_of.is_some_and(|inbox| inbox != user_id) {
            return Ok((StatusCode::BAD_REQUEST, "not this inbox's account"));
        }
        // An account that does not federate does not exist out there.
        if self.federating(user_id).await?.is_none() {
            return Ok((StatusCode::NOT_FOUND, "no such account"));
        }
        let mut tx = self.core.db.begin().await?;
        // Follows of one account are counted and stored one at a time.
        sqlx::query("SELECT pg_advisory_xact_lock(hashtextextended('federation-followers:' || $1::text, 0))")
            .bind(user_id)
            .execute(&mut *tx)
            .await?;
        let blocked: bool = sqlx::query_scalar(
            "SELECT EXISTS (SELECT 1 FROM federation_blocked_actors WHERE user_id = $1 AND actor_uri = $2)",
        )
        .bind(user_id)
        .bind(&signer.uri)
        .fetch_one(&mut *tx)
        .await?;
        let (followers, already): (i64, bool) = sqlx::query_as(
            "SELECT count(*), bool_or(actor_uri = $2) IS TRUE FROM federation_followers WHERE user_id = $1",
        )
        .bind(user_id)
        .bind(&signer.uri)
        .fetch_one(&mut *tx)
        .await?;
        let accepted = !blocked && (already || followers < self.cfg.max_followers);
        if accepted {
            sqlx::query(
                "INSERT INTO federation_followers (user_id, actor_uri, follow_id) VALUES ($1, $2, $3)
                 ON CONFLICT (user_id, actor_uri) DO UPDATE SET follow_id = EXCLUDED.follow_id",
            )
            .bind(user_id)
            .bind(&signer.uri)
            .bind(follow_id)
            .execute(&mut *tx)
            .await?;
        }
        let kind = if accepted { "Accept" } else { "Reject" };
        let answer = documents::answer(&self.urls, kind, user_id, follow_id, &signer.uri, new_id());
        let queued = delivery::queue(
            &mut tx,
            &Outgoing { user_id, kind: if accepted { "accept" } else { "reject" }, activity: &answer, note: None },
            &[signer.inbox.clone()],
        )
        .await?;
        tx.commit().await?;
        self.dispatch(&queued).await;
        Ok((StatusCode::ACCEPTED, if accepted { "accepted" } else { "rejected" }))
    }

    async fn unfollowed(&self, signer: &RemoteActor, activity: &Value) -> AppResult<Answer> {
        let object = &activity["object"];
        let done = match object.as_str() {
            // Only the Follow's ID: it must be one this actor sent.
            Some(follow_id) => {
                sqlx::query("DELETE FROM federation_followers WHERE actor_uri = $1 AND follow_id = $2")
                    .bind(&signer.uri)
                    .bind(follow_id)
                    .execute(&self.core.db)
                    .await?
            }
            None => {
                if object["actor"].as_str().is_some_and(|actor| actor != signer.uri) {
                    return Ok((StatusCode::BAD_REQUEST, "someone else's follow"));
                }
                let Some(user_id) = id_of(&object["object"]).and_then(|target| self.urls.actor_id(target)) else {
                    return Ok((StatusCode::ACCEPTED, "ignored"));
                };
                sqlx::query("DELETE FROM federation_followers WHERE user_id = $1 AND actor_uri = $2")
                    .bind(user_id)
                    .bind(&signer.uri)
                    .execute(&self.core.db)
                    .await?
            }
        };
        Ok((StatusCode::ACCEPTED, if done.rows_affected() > 0 { "unfollowed" } else { "ignored" }))
    }

    /// Removes a follower (`block`: for good) and tells their server.
    pub(crate) async fn remove_follower(&self, user_id: Uuid, follower_id: Uuid, block: bool) -> AppResult<()> {
        let mut tx = self.core.db.begin().await?;
        let removed: Option<(String, String)> = sqlx::query_as(
            "DELETE FROM federation_followers WHERE id = $1 AND user_id = $2 RETURNING actor_uri, follow_id",
        )
        .bind(follower_id)
        .bind(user_id)
        .fetch_optional(&mut *tx)
        .await?;
        let (actor_uri, follow_id) = removed.or_not_found("FOLLOWER_NOT_FOUND", "no such follower")?;
        if block {
            sqlx::query(
                "INSERT INTO federation_blocked_actors (user_id, actor_uri) VALUES ($1, $2) ON CONFLICT DO NOTHING",
            )
            .bind(user_id)
            .bind(&actor_uri)
            .execute(&mut *tx)
            .await?;
        }
        let inbox: Option<String> = sqlx::query_scalar("SELECT inbox FROM federation_remote_actors WHERE uri = $1")
            .bind(&actor_uri)
            .fetch_optional(&mut *tx)
            .await?;
        let reject = documents::answer(&self.urls, "Reject", user_id, &follow_id, &actor_uri, new_id());
        let queued = delivery::queue(
            &mut tx,
            &Outgoing { user_id, kind: "reject", activity: &reject, note: None },
            &inbox.into_iter().collect::<Vec<_>>(),
        )
        .await?;
        tx.commit().await?;
        self.dispatch(&queued).await;
        Ok(())
    }
}

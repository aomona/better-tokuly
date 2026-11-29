//! The plain HTTP endpoints other servers call.
//!
//! - `GET /.well-known/webfinger?resource=acct:<handle>@<host>` (RFC 7033)
//! - `GET /ap/users/<id>` — the actor; `/outbox` (`?page=true[&before=<note>]`),
//!   `/followers` and `/following` (counts only), `POST /inbox`
//! - `POST /ap/inbox` — the shared inbox
//! - `GET /ap/notes/<id>` — a published note, or a Tombstone (410)
//! - `GET /ap/actor` — the server's actor, whose key signs fetches
//! - `GET /.well-known/nodeinfo`, `GET /nodeinfo/2.1` — NodeInfo (`nodeinfo`)
//!
//! While the server does not federate, all of them answer 404; so does
//! everything of an account that does not federate (off, suspended, deleted,
//! a minor), exactly as for an account that does not exist.
use std::time::Duration;

use axum::{
    Extension, Router,
    body::Bytes,
    extract::{DefaultBodyLimit, Path, Query, State},
    http::{HeaderMap, HeaderValue, Method, StatusCode, Uri, header},
    response::{IntoResponse, Response},
    routing::{get, post},
};
use serde::Deserialize;
use serde_json::Value;
use tokuly_core::{auth::ClientMeta, prelude::*};
use webfinger_rs::WebFingerRequest;

use crate::{
    Federation,
    documents::{self, OUTBOX_PAGE},
    inbox::{Delivered, MAX_ACTIVITY_BYTES},
};

/// Documents one address may ask for per minute.
const READS_PER_ADDRESS_PER_MINUTE: u32 = 300;

pub(crate) fn routes(federation: Federation) -> Router {
    Router::new()
        .route("/.well-known/webfinger", get(webfinger))
        .route("/.well-known/nodeinfo", get(nodeinfo_discovery))
        .route("/nodeinfo/2.1", get(nodeinfo))
        .route("/ap/actor", get(instance_actor))
        .route("/ap/users/{id}", get(actor))
        .route("/ap/users/{id}/outbox", get(outbox))
        .route("/ap/users/{id}/followers", get(followers))
        .route("/ap/users/{id}/following", get(following))
        .route("/ap/users/{id}/inbox", post(personal_inbox))
        .route("/ap/inbox", post(shared_inbox))
        .route("/ap/notes/{id}", get(note))
        .layer(DefaultBodyLimit::max(MAX_ACTIVITY_BYTES))
        .with_state(federation)
}

fn not_found() -> Response {
    StatusCode::NOT_FOUND.into_response()
}

fn document(status: StatusCode, media_type: &'static str, body: &Value) -> Response {
    let mut response = (status, body.to_string()).into_response();
    response.headers_mut().insert(header::CONTENT_TYPE, HeaderValue::from_static(media_type));
    response
}

fn activity_json(body: &Value) -> Response {
    document(StatusCode::OK, "application/activity+json; charset=utf-8", body)
}

fn client_ip(client: &Option<Extension<ClientMeta>>) -> Option<String> {
    client.as_ref().map(|Extension(client)| client.ip.clone())
}

/// The common gate of every GET: the server federates, and the address is not asking too often.
async fn admit(federation: &Federation, client: &Option<Extension<ClientMeta>>) -> Result<(), Response> {
    if !federation.cfg.enabled {
        return Err(not_found());
    }
    if let Some(ip) = client_ip(client) {
        let limited = federation
            .core
            .cache
            .rate_limit(&format!("federation:read:{ip}"), READS_PER_ADDRESS_PER_MINUTE, Duration::from_secs(60))
            .await;
        if limited.is_err() {
            return Err(StatusCode::TOO_MANY_REQUESTS.into_response());
        }
    }
    Ok(())
}

fn failed(error: AppError) -> Response {
    tracing::warn!(error = %error, "federation endpoint failed");
    StatusCode::INTERNAL_SERVER_ERROR.into_response()
}

/// WebFinger (RFC 7033), the query read by `webfinger-rs`.
async fn webfinger(
    State(federation): State<Federation>,
    client: Option<Extension<ClientMeta>>,
    request: Result<WebFingerRequest, webfinger_rs::axum::Rejection>,
) -> Response {
    if let Err(response) = admit(&federation, &client).await {
        return response;
    }
    let Ok(request) = request else { return StatusCode::BAD_REQUEST.into_response() };
    let resource = request.resource.as_str();
    // `acct:handle@host` (RFC 7565), or the actor's own URL.
    let found = if let Some(acct) = resource.strip_prefix("acct:") {
        let Some((handle, host)) = acct.trim_start_matches('@').rsplit_once('@') else {
            return StatusCode::BAD_REQUEST.into_response();
        };
        if !host.eq_ignore_ascii_case(federation.urls.host()) {
            return not_found();
        }
        federation.federating_by_handle(handle).await
    } else {
        match federation.urls.actor_id(resource) {
            Some(id) => federation.federating_actor(id).await,
            None => return not_found(),
        }
    };
    match found {
        Ok(Some(account)) => {
            documents::webfinger(&federation.urls, &account.handle, account.actor_id, &request.rels).into_response()
        }
        Ok(None) => not_found(),
        Err(e) => failed(e),
    }
}

async fn nodeinfo_discovery(State(federation): State<Federation>, client: Option<Extension<ClientMeta>>) -> Response {
    if let Err(response) = admit(&federation, &client).await {
        return response;
    }
    match federation
        .nodeinfo_discovery()
        .and_then(|discovery| serde_json::to_value(discovery).map_err(|e| AppError::internal(anyhow::anyhow!("{e}"))))
    {
        Ok(body) => document(StatusCode::OK, "application/json; charset=utf-8", &body),
        Err(e) => failed(e),
    }
}

async fn nodeinfo(State(federation): State<Federation>, client: Option<Extension<ClientMeta>>) -> Response {
    if let Err(response) = admit(&federation, &client).await {
        return response;
    }
    let profile = r#"application/json; profile="http://nodeinfo.diaspora.software/ns/schema/2.1#"; charset=utf-8"#;
    match federation
        .nodeinfo()
        .await
        .and_then(|info| serde_json::to_value(info).map_err(|e| AppError::internal(anyhow::anyhow!("{e}"))))
    {
        Ok(body) => document(StatusCode::OK, profile, &body),
        Err(e) => failed(e),
    }
}

async fn instance_actor(State(federation): State<Federation>, client: Option<Extension<ClientMeta>>) -> Response {
    if let Err(response) = admit(&federation, &client).await {
        return response;
    }
    match federation.instance_public_key().await {
        Ok(pem) => activity_json(&documents::instance_actor(&federation.urls, &pem)),
        Err(e) => failed(e),
    }
}

/// The account behind `/ap/users/<actor id>`, if it federates.
async fn account(federation: &Federation, id: &str) -> Result<documents::LocalActor, Response> {
    let Ok(id) = id.parse::<Uuid>() else { return Err(not_found()) };
    match federation.federating_actor(id).await {
        Ok(Some(account)) => Ok(account),
        Ok(None) => Err(not_found()),
        Err(e) => Err(failed(e)),
    }
}

async fn actor(
    State(federation): State<Federation>,
    client: Option<Extension<ClientMeta>>,
    Path(id): Path<String>,
) -> Response {
    if let Err(response) = admit(&federation, &client).await {
        return response;
    }
    match account(&federation, &id).await {
        Ok(account) => activity_json(&documents::actor(&federation.urls, &account)),
        Err(response) => response,
    }
}

#[derive(Deserialize)]
struct OutboxQuery {
    page: Option<String>,
    before: Option<Uuid>,
}

async fn outbox(
    State(federation): State<Federation>,
    client: Option<Extension<ClientMeta>>,
    Path(id): Path<String>,
    Query(query): Query<OutboxQuery>,
) -> Response {
    if let Err(response) = admit(&federation, &client).await {
        return response;
    }
    let account = match account(&federation, &id).await {
        Ok(account) => account,
        Err(response) => return response,
    };
    let (user_id, actor) = (account.id, account.actor_id);
    let notes = federation.notes();
    if query.page.is_none() {
        return match notes.count_by(user_id).await {
            Ok(total) => activity_json(&documents::outbox(&federation.urls, actor, total)),
            Err(e) => failed(e),
        };
    }
    let page = match notes.notes_by(user_id, query.before, OUTBOX_PAGE + 1).await {
        Ok(page) => page,
        Err(e) => return failed(e),
    };
    let more = page.len() as i64 > OUTBOX_PAGE;
    let page: Vec<_> = page.into_iter().take(OUTBOX_PAGE as usize).collect();
    let generations = match federation.generations(&page.iter().map(|note| note.id).collect::<Vec<_>>()).await {
        Ok(generations) => generations,
        Err(e) => return failed(e),
    };
    let next = if more { page.last().map(|note| note.id) } else { None };
    // A note withdrawn from other servers (its account was turned off since) is not offered again.
    let items: Vec<_> = page
        .into_iter()
        .filter_map(|note| match generations.get(&note.id) {
            Some((_, false)) => None,
            Some((generation, true)) => Some((note, *generation)),
            None => Some((note, 1)),
        })
        .collect();
    let mut page_id = format!("{}?page=true", federation.urls.outbox(actor));
    if let Some(before) = query.before {
        page_id.push_str(&format!("&before={before}"));
    }
    activity_json(&documents::outbox_page(&federation.urls, actor, &page_id, &items, next))
}

async fn followers(
    State(federation): State<Federation>,
    client: Option<Extension<ClientMeta>>,
    Path(id): Path<String>,
) -> Response {
    if let Err(response) = admit(&federation, &client).await {
        return response;
    }
    let account = match account(&federation, &id).await {
        Ok(account) => account,
        Err(response) => return response,
    };
    let count: Result<i64, _> = sqlx::query_scalar("SELECT count(*) FROM federation_followers WHERE user_id = $1")
        .bind(account.id)
        .fetch_one(&federation.core.db)
        .await;
    match count {
        Ok(count) => activity_json(&documents::counted_collection(federation.urls.followers(account.actor_id), count)),
        Err(e) => failed(e.into()),
    }
}

async fn following(
    State(federation): State<Federation>,
    client: Option<Extension<ClientMeta>>,
    Path(id): Path<String>,
) -> Response {
    if let Err(response) = admit(&federation, &client).await {
        return response;
    }
    let account = match account(&federation, &id).await {
        Ok(account) => account,
        Err(response) => return response,
    };
    let count: Result<i64, _> =
        sqlx::query_scalar("SELECT count(*) FROM federation_following WHERE user_id = $1 AND state = 'accepted'")
            .bind(account.id)
            .fetch_one(&federation.core.db)
            .await;
    match count {
        Ok(count) => activity_json(&documents::counted_collection(federation.urls.following(account.actor_id), count)),
        Err(e) => failed(e.into()),
    }
}

async fn note(
    State(federation): State<Federation>,
    client: Option<Extension<ClientMeta>>,
    Path(id): Path<String>,
) -> Response {
    if let Err(response) = admit(&federation, &client).await {
        return response;
    }
    let Ok(note_id) = id.parse::<Uuid>() else { return not_found() };
    let state: Result<Option<(Uuid, String)>, _> =
        sqlx::query_as("SELECT author_id, state FROM federation_notes WHERE note_id = $1")
            .bind(note_id)
            .fetch_optional(&federation.core.db)
            .await;
    let public = match federation.notes().note(note_id).await {
        Ok(public) => public,
        Err(e) => return failed(e),
    };
    let public = match (state, public) {
        (Err(e), _) => return failed(e.into()),
        (Ok(Some((_, state))), Some(public)) if state == "published" => public,
        (Ok(None), Some(public)) => public,
        // Withdrawn here, or no longer everyone's: gone, as other servers were told.
        (Ok(Some(_)), _) => {
            return document(
                StatusCode::GONE,
                "application/activity+json; charset=utf-8",
                &documents::tombstone(&federation.urls, note_id),
            );
        }
        (Ok(None), None) => return not_found(),
    };
    // Everyone may see it: served while its author federates.
    match federation.federating(public.author_id).await {
        Ok(Some(account)) => activity_json(&documents::note(&federation.urls, account.actor_id, &public)),
        Ok(None) => not_found(),
        Err(e) => failed(e),
    }
}

/// The host a request was made to: its `Host` header, or the authority of an HTTP/2 request.
fn request_host<'a>(headers: &'a HeaderMap, uri: &'a Uri) -> Option<&'a str> {
    headers.get(header::HOST).and_then(|value| value.to_str().ok()).or_else(|| uri.authority().map(|a| a.as_str()))
}

async fn inbox(
    federation: Federation,
    inbox_of: Option<Uuid>,
    client: Option<Extension<ClientMeta>>,
    method: Method,
    uri: Uri,
    headers: HeaderMap,
    body: Bytes,
) -> Response {
    if !federation.cfg.enabled {
        return not_found();
    }
    let path_and_query = uri.path_and_query().map(|p| p.as_str()).unwrap_or(uri.path());
    let (status, word) = federation
        .receive(Delivered {
            inbox_of,
            method: &method,
            path_and_query,
            host: request_host(&headers, &uri),
            headers: &headers,
            body: &body,
            client_ip: client_ip(&client),
        })
        .await;
    (status, word).into_response()
}

async fn personal_inbox(
    State(federation): State<Federation>,
    client: Option<Extension<ClientMeta>>,
    Path(id): Path<String>,
    method: Method,
    uri: Uri,
    headers: HeaderMap,
    body: Bytes,
) -> Response {
    let Ok(actor_id) = id.parse::<Uuid>() else { return not_found() };
    inbox(federation, Some(actor_id), client, method, uri, headers, body).await
}

async fn shared_inbox(
    State(federation): State<Federation>,
    client: Option<Extension<ClientMeta>>,
    method: Method,
    uri: Uri,
    headers: HeaderMap,
    body: Bytes,
) -> Response {
    inbox(federation, None, client, method, uri, headers, body).await
}

impl Federation {
    /// The notes among `note_ids` other servers were sent: their generation
    /// and whether that publication stands.
    async fn generations(&self, note_ids: &[Uuid]) -> AppResult<std::collections::HashMap<Uuid, (i32, bool)>> {
        let rows: Vec<(Uuid, i32, bool)> = sqlx::query_as(
            "SELECT note_id, generation, state = 'published' FROM federation_notes WHERE note_id = ANY($1)",
        )
        .bind(note_ids)
        .fetch_all(&self.core.db)
        .await?;
        Ok(rows.into_iter().map(|(id, generation, standing)| (id, (generation, standing))).collect())
    }
}

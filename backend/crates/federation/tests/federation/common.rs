//! Shared fixtures: the app with the real notes domain behind the bridge,
//! and a fake server of the fediverse on a loopback port.
#![allow(dead_code)]

use std::{
    collections::HashMap,
    net::SocketAddr,
    sync::{Arc, Mutex},
};

use async_trait::async_trait;
use axum::{
    Router,
    body::{Body, Bytes},
    extract::{Path, State},
    http::{HeaderMap, Method, Request, StatusCode},
    response::IntoResponse,
    routing::{get, post},
};
use http_body_util::BodyExt as _;
use serde_json::{Value, json};
use tokuly_core::prelude::*;
use tokuly_federation::{
    Federation, FederationConfig, PublicNote, PublicNotes,
    keys::SigningKey,
    signatures::{self, SignedRequest},
};
use tokuly_notes::{Notes, NotesConfig};
use tokuly_social::{Social, SocialConfig};
use tokuly_testkit::{TestApp, TestUser};
use tower::ServiceExt as _;

pub const MIGRATIONS: &[&str] = &["0001", "0100", "0200", "0400", "0500", "0700", "1400", "1700", "2600"];
/// Where the test app says it lives (`TestApp` sets this public URL).
pub const HERE: &str = "http://localhost:8080";

/// The bridge the server gives this domain, for the tests.
struct NotesBridge(Notes);

fn public(note: tokuly_notes::listed::ListedNote) -> PublicNote {
    PublicNote {
        id: note.id,
        author_id: note.author_id,
        text: note.text,
        content_warning: note.content_warning,
        language: note.language,
        reply_to_id: note.reply_to_id,
        created_at: note.created_at,
        edited_at: note.edited_at,
    }
}

#[async_trait]
impl PublicNotes for NotesBridge {
    async fn note(&self, note_id: Uuid) -> AppResult<Option<PublicNote>> {
        Ok(self.0.listed_note(note_id).await?.map(public))
    }

    async fn notes_by(&self, author_id: Uuid, before: Option<Uuid>, limit: i64) -> AppResult<Vec<PublicNote>> {
        Ok(self.0.listed_notes_by(author_id, before, limit).await?.into_iter().map(public).collect())
    }

    async fn count_by(&self, author_id: Uuid) -> AppResult<i64> {
        self.0.listed_note_count(author_id).await
    }
}

pub struct Ctx {
    pub app: TestApp,
    pub fed: Federation,
    pub routes: Router,
}

/// Federation on, loopback allowed (the fake server lives there).
pub fn config() -> FederationConfig {
    FederationConfig { enabled: true, allow_loopback: true, ..Default::default() }
}

pub async fn start() -> Ctx {
    start_with(config()).await
}

pub async fn start_with(cfg: FederationConfig) -> Ctx {
    let mut domain = None;
    let app = TestApp::start(MIGRATIONS, |core, identity, router| {
        let social = Social::new(core.clone(), identity.clone(), SocialConfig::default()).expect("social");
        let notes = Notes::new(core.clone(), identity.clone(), NotesConfig::default()).expect("notes");
        let fed = Federation::new(core.clone(), identity.clone(), cfg).expect("federation");
        fed.set_public_notes(Arc::new(NotesBridge(notes.clone())));
        let router = fed.register(notes.register(social.register(identity.register(router))));
        domain = Some(fed);
        router
    })
    .await;
    let fed = domain.expect("register ran");
    let routes = fed.http_routes();
    Ctx { app, fed, routes }
}

/// An HTTP answer of the federation endpoints.
pub struct Answer {
    pub status: StatusCode,
    pub headers: HeaderMap,
    pub body: Value,
}

impl Ctx {
    pub async fn rpc(&self, method: &str, user: Option<&TestUser>, request: Value) -> Result<Value, String> {
        self.app
            .call::<_, Value>(&format!("tokuly.federation.v1.FederationService/{method}"), user, &request)
            .await
            .map_err(|e| e.reason)
    }

    pub async fn notes(&self, method: &str, user: &TestUser, request: Value) -> Value {
        self.app.call(&format!("tokuly.notes.v1.NoteService/{method}"), Some(user), &request).await.unwrap()
    }

    /// An adult who agreed to the note rules.
    pub async fn member(&self, name: &str) -> TestUser {
        let user = self.app.user(name).await;
        let rules = self.notes("GetNoteRules", &user, json!({})).await;
        self.notes("AgreeToNoteRules", &user, json!({ "version": rules["version"] })).await;
        user
    }

    /// A member who turned federation on.
    pub async fn federating(&self, name: &str) -> TestUser {
        let user = self.member(name).await;
        let settings = self.rpc("UpdateFederationSettings", Some(&user), json!({ "enabled": true })).await.unwrap();
        assert_eq!(settings["settings"]["enabled"], true);
        user
    }

    /// Posts a note with that audience; its ID.
    pub async fn post(&self, user: &TestUser, text: &str, visibility: &str) -> Uuid {
        let note = self.notes("CreateNote", user, json!({ "text": text, "visibility": visibility })).await;
        note["note"]["id"].as_str().unwrap().parse().unwrap()
    }

    pub async fn get(&self, path: &str) -> Answer {
        self.send(Request::get(path).header("accept", "application/activity+json").body(Body::empty()).unwrap()).await
    }

    pub async fn send(&self, request: Request<Body>) -> Answer {
        let response = self.routes.clone().oneshot(request).await.unwrap();
        let status = response.status();
        let headers = response.headers().clone();
        let bytes = response.into_body().collect().await.unwrap().to_bytes();
        Answer { status, headers, body: serde_json::from_slice(&bytes).unwrap_or(Value::Null) }
    }

    pub fn actor_url(&self, user: &TestUser) -> String {
        format!("{HERE}/ap/users/{}", user.id)
    }

    /// The deliveries of `user` not settled yet, oldest first: (id, kind, inbox).
    pub async fn pending(&self, user: &TestUser) -> Vec<(Uuid, String, String)> {
        sqlx::query_as(
            "SELECT id, kind, inbox FROM federation_deliveries WHERE user_id = $1 AND status IN ('pending', 'retrying') ORDER BY created_at, id",
        )
        .bind(user.id)
        .fetch_all(&self.app.core.db)
        .await
        .unwrap()
    }

    /// Makes every pending delivery of `user`; the kinds sent.
    pub async fn deliver_all(&self, user: &TestUser) -> Vec<String> {
        let mut kinds = Vec::new();
        for (id, kind, _) in self.pending(user).await {
            self.fed.deliver(id).await.unwrap();
            kinds.push(kind);
        }
        kinds
    }

    pub async fn follower_count(&self, user: &TestUser) -> i64 {
        sqlx::query_scalar("SELECT count(*) FROM federation_followers WHERE user_id = $1")
            .bind(user.id)
            .fetch_one(&self.app.core.db)
            .await
            .unwrap()
    }
}

/// What the fake server received.
#[derive(Debug, Clone)]
pub struct Received {
    pub path: String,
    pub headers: HeaderMap,
    pub body: Bytes,
}

impl Received {
    pub fn activity(&self) -> Value {
        serde_json::from_slice(&self.body).unwrap()
    }

    /// Whether the request carries a valid signature by `public_key_pem`.
    pub fn signed_by(&self, public_key_pem: &str) -> bool {
        SignedRequest::read(&Method::POST, &self.path, None, &self.headers, Some(&self.body), chrono::Utc::now())
            .is_ok_and(|signed| signed.verify(public_key_pem))
    }
}

struct RemoteState {
    base: String,
    keys: Mutex<HashMap<String, Arc<SigningKey>>>,
    /// Accounts whose documents show a key other than the one they sign with.
    impostors: Mutex<Vec<String>>,
    /// Accounts whose documents show these (`preferredUsername`, `name`).
    names: Mutex<HashMap<String, (Value, Value)>>,
    received: Mutex<Vec<Received>>,
}

/// A server of the fediverse on a loopback port: actors with keys, inboxes
/// that record what arrives.
#[derive(Clone)]
pub struct Remote {
    state: Arc<RemoteState>,
}

impl Remote {
    pub async fn start() -> Self {
        let listener = tokio::net::TcpListener::bind("127.0.0.1:0").await.unwrap();
        let address: SocketAddr = listener.local_addr().unwrap();
        let state = Arc::new(RemoteState {
            base: format!("http://{address}"),
            keys: Mutex::default(),
            impostors: Mutex::default(),
            names: Mutex::default(),
            received: Mutex::default(),
        });
        let router = Router::new()
            .route("/users/{name}", get(remote_actor))
            .route("/users/{name}/inbox", post(remote_inbox))
            .route("/inbox", post(remote_inbox_shared))
            .with_state(state.clone());
        tokio::spawn(async move { axum::serve(listener, router).await.unwrap() });
        Self { state }
    }

    pub fn host(&self) -> String {
        self.state.base.trim_start_matches("http://").to_owned()
    }

    pub fn actor(&self, name: &str) -> String {
        format!("{}/users/{name}", self.state.base)
    }

    pub fn key_id(&self, name: &str) -> String {
        format!("{}#main-key", self.actor(name))
    }

    pub fn key(&self, name: &str) -> Arc<SigningKey> {
        self.state
            .keys
            .lock()
            .unwrap()
            .entry(name.to_owned())
            .or_insert_with(|| Arc::new(SigningKey::generate().unwrap()))
            .clone()
    }

    /// From now on the actor's document shows someone else's key.
    pub fn impersonate(&self, name: &str) {
        self.state.impostors.lock().unwrap().push(name.to_owned());
    }

    /// From now on the actor's document shows this username and display name.
    pub fn rename(&self, name: &str, username: Value, display_name: Value) {
        self.state.names.lock().unwrap().insert(name.to_owned(), (username, display_name));
    }

    pub fn received(&self) -> Vec<Received> {
        self.state.received.lock().unwrap().clone()
    }

    pub fn activities(&self) -> Vec<Value> {
        self.received().iter().map(Received::activity).collect()
    }

    /// A signed POST of `activity` to an inbox of the app (`path`), as `name` sends it.
    pub fn signed(&self, name: &str, path: &str, activity: &Value) -> Request<Body> {
        self.signed_at(name, path, activity, chrono::Utc::now())
    }

    pub fn signed_at(
        &self,
        name: &str,
        path: &str,
        activity: &Value,
        at: chrono::DateTime<chrono::Utc>,
    ) -> Request<Body> {
        let body = activity.to_string().into_bytes();
        let url = url::Url::parse(&format!("{HERE}{path}")).unwrap();
        let headers = signatures::sign_request(
            &self.key(name),
            &self.key_id(name),
            &Method::POST,
            &url,
            Some(&body),
            "application/activity+json",
            at,
        )
        .unwrap();
        let mut request = Request::post(path).header("content-type", "application/activity+json");
        for (name, value) in headers {
            request = request.header(name, value);
        }
        request.body(Body::from(body)).unwrap()
    }

    pub fn follow(&self, name: &str, target: &str) -> Value {
        json!({
            "@context": "https://www.w3.org/ns/activitystreams",
            "id": format!("{}/follows/{}", self.actor(name), Uuid::now_v7()),
            "type": "Follow",
            "actor": self.actor(name),
            "object": target,
        })
    }
}

async fn remote_actor(State(state): State<Arc<RemoteState>>, Path(name): Path<String>) -> impl IntoResponse {
    let remote = Remote { state: state.clone() };
    let key = if state.impostors.lock().unwrap().contains(&name) {
        SigningKey::generate().unwrap()
    } else {
        return actor_document(&remote, &name, &remote.key(&name)).into_response();
    };
    actor_document(&remote, &name, &key).into_response()
}

fn actor_document(remote: &Remote, name: &str, key: &SigningKey) -> impl IntoResponse + use<> {
    let actor = remote.actor(name);
    let (username, display_name) = remote
        .state
        .names
        .lock()
        .unwrap()
        .get(name)
        .cloned()
        .unwrap_or_else(|| (json!(name), json!(format!("{name} (remote)"))));
    (
        [("content-type", "application/activity+json")],
        json!({
            "@context": ["https://www.w3.org/ns/activitystreams", "https://w3id.org/security/v1"],
            "id": actor,
            "type": "Person",
            "preferredUsername": username,
            "name": display_name,
            "inbox": format!("{actor}/inbox"),
            "endpoints": { "sharedInbox": format!("{}/inbox", remote.state.base) },
            "url": format!("{}/@{name}", remote.state.base),
            "publicKey": { "id": remote.key_id(name), "owner": actor, "publicKeyPem": key.public_key_pem().unwrap() },
        })
        .to_string(),
    )
}

async fn remote_inbox(
    State(state): State<Arc<RemoteState>>,
    Path(name): Path<String>,
    headers: HeaderMap,
    body: Bytes,
) -> StatusCode {
    state.received.lock().unwrap().push(Received { path: format!("/users/{name}/inbox"), headers, body });
    StatusCode::ACCEPTED
}

async fn remote_inbox_shared(State(state): State<Arc<RemoteState>>, headers: HeaderMap, body: Bytes) -> StatusCode {
    state.received.lock().unwrap().push(Received { path: "/inbox".into(), headers, body });
    StatusCode::ACCEPTED
}

//! Other servers: fetching their documents and keeping what their actors
//! said (`federation_remote_actors`).
//!
//! Every URL here comes from another server, so every request goes through
//! the egress guard (`tokuly_core::egress`): `https` only, default ports,
//! never a redirect, never a proxy, and never an address outside the public
//! internet — checked on the URL, on what the name resolves to when the
//! connection is made, and on the peer that answered. Requests are signed
//! with the server's own key, answers are read up to [`MAX_DOCUMENT_BYTES`],
//! and one host is asked at most [`FETCHES_PER_HOST_PER_MINUTE`] times a
//! minute on behalf of one requester (the address whose request made the
//! fetch necessary): nobody can use up the share of the host's own server.
use std::time::Duration;

use axum::http::Method;
use serde_json::Value;
use tokuly_core::{egress, prelude::*};

use crate::{Federation, documents, keys, signatures};

/// The most read of another server's answer.
const MAX_DOCUMENT_BYTES: usize = 256 * 1024;
const FETCHES_PER_HOST_PER_MINUTE: u32 = 60;
/// A cached actor is used for this long before it is fetched again.
const ACTOR_FRESH_FOR: chrono::Duration = chrono::Duration::days(1);
/// Longest username and display name kept from another server.
const MAX_USERNAME_CHARS: usize = 64;
const MAX_DISPLAY_NAME_CHARS: usize = 100;
const MAX_URL_BYTES: usize = 2048;

/// Why another server's document could not be had.
#[derive(Debug, Clone, PartialEq, Eq)]
pub enum FetchError {
    /// The egress guard refused the URL or where it led.
    Refused(String),
    /// Too many fetches from that host just now.
    Limited,
    /// No usable answer (network, status, size, not JSON).
    Failed(String),
    /// An answer, but not the document it should be.
    Invalid(&'static str),
}

impl std::fmt::Display for FetchError {
    fn fmt(&self, f: &mut std::fmt::Formatter<'_>) -> std::fmt::Result {
        match self {
            Self::Refused(why) => write!(f, "refused: {why}"),
            Self::Limited => write!(f, "too many requests to that host"),
            Self::Failed(why) => write!(f, "fetch failed: {why}"),
            Self::Invalid(why) => write!(f, "invalid document: {why}"),
        }
    }
}

/// An account on another server, as its actor document said.
#[derive(Debug, Clone, sqlx::FromRow)]
pub struct RemoteActor {
    pub uri: String,
    pub host: String,
    pub inbox: String,
    pub shared_inbox: Option<String>,
    pub key_id: String,
    pub public_key_pem: String,
    pub username: String,
    pub display_name: String,
    pub profile_url: String,
    pub fetched_at: Time,
}

pub(crate) const ACTOR_COLUMNS: &str =
    "uri, host, inbox, shared_inbox, key_id, public_key_pem, username, display_name, profile_url, fetched_at";

impl RemoteActor {
    /// Where deliveries for this account go: its server's shared inbox if it has one.
    pub fn delivery_inbox(&self) -> &str {
        self.shared_inbox.as_deref().unwrap_or(&self.inbox)
    }

    /// `@name@host`.
    pub fn address(&self) -> String {
        format!("@{}@{}", self.username, self.host)
    }
}

/// The host of a URL, with its port when it has one (`host[:port]`).
pub fn authority(url: &url::Url) -> Option<String> {
    let host = url.host_str()?.to_ascii_lowercase();
    Some(match url.port() {
        Some(port) => format!("{host}:{port}"),
        None => host,
    })
}

/// A username as addresses show it (`@name@host`): ASCII letters, digits,
/// `_`, `.` and `-` only, at most [`MAX_USERNAME_CHARS`]. `None` for anything
/// else: no space, `@`, look-alike or direction mark can make an address
/// read as another one.
pub fn clean_username(value: &Value) -> Option<String> {
    let name = value.as_str()?;
    let fits = !name.is_empty()
        && name.chars().count() <= MAX_USERNAME_CHARS
        && name.chars().all(|c| c.is_ascii_alphanumeric() || matches!(c, '_' | '.' | '-'));
    fits.then(|| name.to_owned())
}

/// Characters that change how the text around them reads without showing
/// themselves: direction overrides and isolates, zero-width characters (the
/// joiner emoji are made of stays),
/// invisible fillers, tags, private use. Never kept from another server.
fn is_invisible(c: char) -> bool {
    matches!(c,
        '\u{00AD}' | '\u{034F}' | '\u{061C}' | '\u{115F}' | '\u{1160}' | '\u{17B4}' | '\u{17B5}' | '\u{180E}'
        | '\u{200B}' | '\u{200C}' | '\u{200E}' | '\u{200F}' | '\u{202A}'..='\u{202E}' | '\u{2060}'..='\u{206F}' | '\u{3164}'
        | '\u{FEFF}' | '\u{FFA0}' | '\u{FFF9}'..='\u{FFFB}' | '\u{E000}'..='\u{F8FF}'
        | '\u{E0000}'..='\u{E007F}' | '\u{F0000}'..='\u{10FFFF}')
}

/// Combining marks, of which a run longer than [`MAX_MARKS`] stacks into
/// text that covers its neighbours.
fn is_combining(c: char) -> bool {
    matches!(c, '\u{0300}'..='\u{036F}' | '\u{1AB0}'..='\u{1AFF}' | '\u{1DC0}'..='\u{1DFF}' | '\u{20D0}'..='\u{20FF}' | '\u{FE20}'..='\u{FE2F}')
}
const MAX_MARKS: usize = 2;

/// A display name safe to show next to ours: control and invisible
/// characters dropped, combining marks at most [`MAX_MARKS`] in a row, every
/// run of whitespace one space, at most [`MAX_DISPLAY_NAME_CHARS`].
pub fn clean_display_name(value: &Value) -> String {
    let mut out = String::new();
    let mut marks = 0;
    let mut space = false;
    for c in value.as_str().unwrap_or_default().chars() {
        if c.is_whitespace() || matches!(c, '\u{2028}' | '\u{2029}') {
            space = !out.is_empty();
            continue;
        }
        if c.is_control() || is_invisible(c) {
            continue;
        }
        if is_combining(c) {
            marks += 1;
            if marks > MAX_MARKS {
                continue;
            }
        } else {
            marks = 0;
        }
        if space {
            out.push(' ');
            space = false;
        }
        out.push(c);
    }
    out.chars().take(MAX_DISPLAY_NAME_CHARS).collect()
}

impl Federation {
    /// Checks a URL another server gave before anything is sent to it:
    /// well formed, `https` (or `http` to loopback in development), no
    /// credentials, an address the egress guard allows, and not this server.
    pub fn check_remote_url(&self, text: &str) -> Result<url::Url, FetchError> {
        if text.len() > MAX_URL_BYTES {
            return Err(FetchError::Invalid("URL too long"));
        }
        let mut url = url::Url::parse(text).map_err(|_| FetchError::Invalid("not a URL"))?;
        url.set_fragment(None);
        if url.scheme() != "https" && !(self.cfg.allow_loopback && url.scheme() == "http") {
            return Err(FetchError::Refused("only https URLs are used".into()));
        }
        egress::check_url(&url, self.cfg.policy()).map_err(|refusal| FetchError::Refused(refusal.to_string()))?;
        if authority(&url).as_deref() == Some(self.urls.host()) {
            return Err(FetchError::Refused("that is this server".into()));
        }
        Ok(url)
    }

    /// GETs a document of another server, signed with the server's key.
    /// `requester` is the address whose request needs it (`None`: this server).
    pub async fn fetch_document(&self, text: &str, requester: Option<&str>) -> Result<Value, FetchError> {
        let url = self.check_remote_url(text)?;
        let host = authority(&url).ok_or(FetchError::Invalid("no host"))?;
        self.core
            .cache
            .rate_limit(
                &format!("federation:fetch:{host}:{}", requester.unwrap_or("-")),
                FETCHES_PER_HOST_PER_MINUTE,
                Duration::from_secs(60),
            )
            .await
            .map_err(|_| FetchError::Limited)?;
        let key = self.instance_key().await.map_err(|e| FetchError::Failed(e.to_string()))?;
        let headers = signatures::sign_request(
            &key,
            &self.urls.instance_key_id(),
            &Method::GET,
            &url,
            None,
            documents::ACCEPT,
            chrono::Utc::now(),
        )
        .map_err(|e| FetchError::Failed(e.to_string()))?;
        let mut request = self.http.get(url.clone()).header("accept", documents::ACCEPT);
        for (name, value) in headers.into_iter().filter(|(name, _)| *name != "host") {
            request = request.header(name, value);
        }
        let mut response = request.send().await.map_err(|e| match egress::refusal_of(&e) {
            Some(refusal) => FetchError::Refused(refusal.to_string()),
            None if e.is_timeout() => FetchError::Failed("timeout".into()),
            None => FetchError::Failed("request failed".into()),
        })?;
        egress::check_peer(&response, self.cfg.policy()).map_err(|refusal| FetchError::Refused(refusal.to_string()))?;
        if !response.status().is_success() {
            return Err(FetchError::Failed(format!("HTTP {}", response.status().as_u16())));
        }
        let body = egress::read_capped(&mut response, MAX_DOCUMENT_BYTES)
            .await
            .map_err(|_| FetchError::Failed("unreadable answer".into()))?;
        if body.len() >= MAX_DOCUMENT_BYTES {
            return Err(FetchError::Failed("answer too large".into()));
        }
        serde_json::from_slice(&body).map_err(|_| FetchError::Invalid("not JSON"))
    }

    /// The actor whose key `key_id` names: from the cache while it is
    /// fresh (unless `refresh`), fetched otherwise.
    pub async fn actor_for_key(
        &self,
        key_id: &str,
        refresh: bool,
        requester: Option<&str>,
    ) -> Result<RemoteActor, FetchError> {
        if !refresh {
            let cached: Option<RemoteActor> = sqlx::query_as(sqlx::AssertSqlSafe(format!(
                "SELECT {ACTOR_COLUMNS} FROM federation_remote_actors WHERE key_id = $1 AND fetched_at > $2 ORDER BY fetched_at DESC LIMIT 1"
            )))
            .bind(key_id)
            .bind(chrono::Utc::now() - ACTOR_FRESH_FOR)
            .fetch_optional(&self.core.db)
            .await
            .map_err(|e| FetchError::Failed(e.to_string()))?;
            if let Some(actor) = cached {
                return Ok(actor);
            }
        }
        self.fetch_actor_by_key(key_id, requester).await
    }

    /// Fetches the actor that owns `key_id` and stores it. The key's URL
    /// leads to the actor itself (Mastodon, Misskey: `<actor>#main-key`) or
    /// to a key document naming its owner; either way the actor must list
    /// that key with itself as owner, live on the key's host, and each
    /// document must be the one its URL names.
    async fn fetch_actor_by_key(&self, key_id: &str, requester: Option<&str>) -> Result<RemoteActor, FetchError> {
        let key_url = self.check_remote_url(key_id)?;
        let host = authority(&key_url).ok_or(FetchError::Invalid("no host"))?;
        let document = self.fetch_document(key_url.as_str(), requester).await?;
        let same = |value: &Value, url: &str| value["id"].as_str().is_some_and(|id| id == url);
        let actor = if document.get("inbox").is_some() {
            if !same(&document, key_url.as_str()) {
                return Err(FetchError::Invalid("the actor is not the one its URL names"));
            }
            document
        } else {
            let owner = document["owner"].as_str().ok_or(FetchError::Invalid("the key names no owner"))?.to_owned();
            let owner_url = self.check_remote_url(&owner)?;
            if authority(&owner_url).as_deref() != Some(host.as_str()) {
                return Err(FetchError::Invalid("the key's owner lives elsewhere"));
            }
            let actor = self.fetch_document(owner_url.as_str(), requester).await?;
            if !same(&actor, &owner) {
                return Err(FetchError::Invalid("the actor is not the one its URL names"));
            }
            actor
        };
        let uri = actor["id"].as_str().unwrap_or_default().to_owned();
        let keys: Vec<&Value> = match &actor["publicKey"] {
            Value::Array(keys) => keys.iter().collect(),
            key @ Value::Object(_) => vec![key],
            _ => Vec::new(),
        };
        let key = keys
            .into_iter()
            .find(|key| key["id"].as_str() == Some(key_id))
            .ok_or(FetchError::Invalid("the actor does not list that key"))?;
        if key["owner"].as_str().is_some_and(|owner| owner != uri) {
            return Err(FetchError::Invalid("the key belongs to someone else"));
        }
        let pem = key["publicKeyPem"].as_str().unwrap_or_default();
        if !keys::is_usable_public_key(pem) {
            return Err(FetchError::Invalid("the key is not a usable RSA key"));
        }
        let on_host = |field: &Value| -> Result<Option<String>, FetchError> {
            let Some(text) = field.as_str() else { return Ok(None) };
            let url = self.check_remote_url(text)?;
            if authority(&url).as_deref() != Some(host.as_str()) {
                return Err(FetchError::Invalid("an inbox lives elsewhere"));
            }
            Ok(Some(url.to_string()))
        };
        let inbox = on_host(&actor["inbox"])?.ok_or(FetchError::Invalid("the actor has no inbox"))?;
        let shared_inbox = on_host(&actor["endpoints"]["sharedInbox"]).ok().flatten();
        let profile_url = actor["url"]
            .as_str()
            .and_then(|url| self.check_remote_url(url).ok())
            .map(|url| url.to_string())
            .unwrap_or_default();
        let remote = RemoteActor {
            uri,
            host,
            inbox,
            shared_inbox,
            key_id: key_id.to_owned(),
            public_key_pem: pem.to_owned(),
            username: clean_username(&actor["preferredUsername"])
                .ok_or(FetchError::Invalid("the username is not one an address can hold"))?,
            display_name: clean_display_name(&actor["name"]),
            profile_url,
            fetched_at: chrono::Utc::now(),
        };
        self.store_actor(&remote).await.map_err(|e| FetchError::Failed(e.to_string()))?;
        Ok(remote)
    }

    async fn store_actor(&self, actor: &RemoteActor) -> AppResult<()> {
        sqlx::query(
            "INSERT INTO federation_remote_actors (uri, host, inbox, shared_inbox, key_id, public_key_pem, username, display_name, profile_url, fetched_at)
             VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10)
             ON CONFLICT (uri) DO UPDATE SET host = $2, inbox = $3, shared_inbox = $4, key_id = $5, public_key_pem = $6,
                 username = $7, display_name = $8, profile_url = $9, fetched_at = $10",
        )
        .bind(&actor.uri)
        .bind(&actor.host)
        .bind(&actor.inbox)
        .bind(&actor.shared_inbox)
        .bind(&actor.key_id)
        .bind(&actor.public_key_pem)
        .bind(&actor.username)
        .bind(&actor.display_name)
        .bind(&actor.profile_url)
        .bind(actor.fetched_at)
        .execute(&self.core.db)
        .await?;
        Ok(())
    }
}

#[cfg(test)]
mod tests {
    use serde_json::json;

    use super::*;

    #[test]
    fn usernames_are_plain_ascii() {
        for good in ["alice", "Alice_01", "a.b-c"] {
            assert_eq!(clean_username(&json!(good)).as_deref(), Some(good));
        }
        for bad in [
            json!("al ice"),
            json!("al@ice"),
            json!("аlice"),
            json!("alice\u{202E}"),
            json!(""),
            json!("a".repeat(65)),
            json!(5),
        ] {
            assert_eq!(clean_username(&bad), None, "{bad}");
        }
    }

    #[test]
    fn display_names_lose_what_hides_or_misleads() {
        assert_eq!(clean_display_name(&json!("みか🌙")), "みか🌙");
        assert_eq!(clean_display_name(&json!("evil\u{202E}gnp.exe")), "evilgnp.exe");
        assert_eq!(clean_display_name(&json!("a\u{200B}b\u{FEFF}c\u{3164}")), "abc");
        assert_eq!(clean_display_name(&json!("  two \n\t  words \u{2028} ")), "two words");
        assert_eq!(clean_display_name(&json!("z\u{0301}\u{0301}\u{0301}\u{0301}")), "z\u{0301}\u{0301}");
        assert_eq!(clean_display_name(&json!("ok\u{E0041}\u{E000}")), "ok");
        assert_eq!(clean_display_name(&json!("あ".repeat(300))).chars().count(), MAX_DISPLAY_NAME_CHARS);
        assert_eq!(clean_display_name(&json!(null)), "");
        // Emoji keep their variation selectors and joiners.
        assert_eq!(clean_display_name(&json!("❤\u{FE0F}👩\u{200D}💻")), "❤\u{FE0F}👩\u{200D}💻");
    }
}

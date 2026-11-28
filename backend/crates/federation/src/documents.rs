//! The ActivityPub documents this server publishes and sends: where they
//! live ([`Urls`]) and what they say. Pure functions, no I/O.
//!
//! Everything lives under `<public url>/ap/`, next to WebFinger at
//! `<public url>/.well-known/webfinger`; actors are named by account ID, so
//! a new handle keeps the followers. What an actor shows is the account's
//! public face (handle, name, avatar); notes carry their text, content
//! warning, language and the note they answer, nothing else.
use serde_json::{Value, json};
use tokuly_core::prelude::*;

use crate::notes::PublicNote;

pub const ACTIVITY_STREAMS: &str = "https://www.w3.org/ns/activitystreams";
pub const SECURITY: &str = "https://w3id.org/security/v1";
pub const PUBLIC: &str = "https://www.w3.org/ns/activitystreams#Public";
/// The media type of every ActivityPub document.
pub const ACTIVITY_JSON: &str = "application/activity+json";
/// What requests for documents of other servers ask for.
pub const ACCEPT: &str =
    r#"application/activity+json, application/ld+json; profile="https://www.w3.org/ns/activitystreams""#;
/// Notes per outbox page.
pub const OUTBOX_PAGE: i64 = 20;

/// Where this server's documents live.
#[derive(Debug, Clone)]
pub struct Urls {
    base: String,
    /// The host (and port, if any) of the public URL: the part after `@` in addresses.
    host: String,
}

impl Urls {
    /// From the public URL of the web app (`TOKULY_PUBLIC_URL`).
    pub fn new(public_url: &str) -> Self {
        let base = public_url.trim_end_matches('/').to_owned();
        let host = url::Url::parse(&base)
            .ok()
            .and_then(|url| {
                let host = url.host_str()?.to_owned();
                Some(match url.port() {
                    Some(port) => format!("{host}:{port}"),
                    None => host,
                })
            })
            .unwrap_or_else(|| "localhost".to_owned());
        Self { base, host }
    }

    pub fn host(&self) -> &str {
        &self.host
    }

    /// Whether a request's `Host` names this server (the default port may be spelled out).
    pub fn is_host(&self, host: &str) -> bool {
        let default_port = if self.base.starts_with("https://") { ":443" } else { ":80" };
        let host = host.trim();
        host.eq_ignore_ascii_case(&self.host)
            || host.strip_suffix(default_port).is_some_and(|name| name.eq_ignore_ascii_case(&self.host))
    }

    pub fn actor(&self, user_id: Uuid) -> String {
        format!("{}/ap/users/{user_id}", self.base)
    }

    pub fn key_id(&self, user_id: Uuid) -> String {
        format!("{}#main-key", self.actor(user_id))
    }

    pub fn inbox(&self, user_id: Uuid) -> String {
        format!("{}/inbox", self.actor(user_id))
    }

    pub fn outbox(&self, user_id: Uuid) -> String {
        format!("{}/outbox", self.actor(user_id))
    }

    pub fn followers(&self, user_id: Uuid) -> String {
        format!("{}/followers", self.actor(user_id))
    }

    pub fn following(&self, user_id: Uuid) -> String {
        format!("{}/following", self.actor(user_id))
    }

    pub fn shared_inbox(&self) -> String {
        format!("{}/ap/inbox", self.base)
    }

    /// The server's own actor, which signs fetches.
    pub fn instance_actor(&self) -> String {
        format!("{}/ap/actor", self.base)
    }

    pub fn instance_key_id(&self) -> String {
        format!("{}#main-key", self.instance_actor())
    }

    pub fn note(&self, note_id: Uuid) -> String {
        format!("{}/ap/notes/{note_id}", self.base)
    }

    /// An activity of the account's (`kind-<suffix>`), e.g. a Create.
    pub fn activity(&self, user_id: Uuid, kind: &str, suffix: impl std::fmt::Display) -> String {
        format!("{}/activities/{kind}-{suffix}", self.actor(user_id))
    }

    /// The web pages people open.
    pub fn profile_page(&self, handle: &str) -> String {
        format!("{}/u/{handle}", self.base)
    }

    pub fn note_page(&self, note_id: Uuid) -> String {
        format!("{}/notes/{note_id}", self.base)
    }

    /// `@handle@host`.
    pub fn address(&self, handle: &str) -> String {
        format!("@{handle}@{}", self.host)
    }

    /// The account an actor URL of this server names.
    pub fn actor_id(&self, url: &str) -> Option<Uuid> {
        url.strip_prefix(&format!("{}/ap/users/", self.base))?.parse().ok()
    }
}

/// An account here, as its actor shows it.
#[derive(Debug, Clone)]
pub struct LocalActor {
    pub id: Uuid,
    pub handle: String,
    pub display_name: String,
    pub bot: bool,
    pub avatar_url: Option<String>,
    pub public_key_pem: String,
}

pub fn actor(urls: &Urls, account: &LocalActor) -> Value {
    let id = urls.actor(account.id);
    let mut actor = json!({
        "@context": [ACTIVITY_STREAMS, SECURITY],
        "id": id,
        "type": if account.bot { "Service" } else { "Person" },
        "preferredUsername": account.handle,
        "name": account.display_name,
        "summary": "",
        "url": urls.profile_page(&account.handle),
        "inbox": urls.inbox(account.id),
        "outbox": urls.outbox(account.id),
        "followers": urls.followers(account.id),
        "following": urls.following(account.id),
        "endpoints": { "sharedInbox": urls.shared_inbox() },
        "manuallyApprovesFollowers": false,
        // Not in other servers' directories and searches: following is by address.
        "discoverable": false,
        "indexable": false,
        "publicKey": { "id": urls.key_id(account.id), "owner": id, "publicKeyPem": account.public_key_pem },
    });
    if let Some(url) = &account.avatar_url {
        actor["icon"] = json!({ "type": "Image", "url": url });
    }
    actor
}

/// The server's actor: an Application that only signs fetches.
pub fn instance_actor(urls: &Urls, public_key_pem: &str) -> Value {
    let id = urls.instance_actor();
    json!({
        "@context": [ACTIVITY_STREAMS, SECURITY],
        "id": id,
        "type": "Application",
        "preferredUsername": urls.host(),
        "inbox": urls.shared_inbox(),
        "manuallyApprovesFollowers": true,
        "publicKey": { "id": urls.instance_key_id(), "owner": id, "publicKeyPem": public_key_pem },
    })
}

pub fn webfinger(urls: &Urls, handle: &str, user_id: Uuid) -> Value {
    let actor = urls.actor(user_id);
    json!({
        "subject": format!("acct:{handle}@{}", urls.host()),
        "aliases": [actor, urls.profile_page(handle)],
        "links": [
            { "rel": "self", "type": ACTIVITY_JSON, "href": actor },
            { "rel": "http://webfinger.net/rel/profile-page", "type": "text/html", "href": urls.profile_page(handle) },
        ],
    })
}

fn rfc3339(time: Time) -> String {
    time.to_rfc3339_opts(chrono::SecondsFormat::Secs, true)
}

/// A note as other servers store it. Always public, cc the followers.
pub fn note(urls: &Urls, note: &PublicNote) -> Value {
    let html = content_html(&note.text);
    let mut object = json!({
        "id": urls.note(note.id),
        "type": "Note",
        "attributedTo": urls.actor(note.author_id),
        "content": html,
        "published": rfc3339(note.created_at),
        "url": urls.note_page(note.id),
        "to": [PUBLIC],
        "cc": [urls.followers(note.author_id)],
        "sensitive": note.content_warning.is_some(),
        "summary": note.content_warning.as_deref().filter(|line| !line.is_empty()),
        "inReplyTo": note.reply_to_id.map(|id| urls.note(id)),
    });
    if !note.language.is_empty() {
        object["contentMap"] = json!({ note.language.clone(): html });
    }
    if let Some(edited) = note.edited_at {
        object["updated"] = json!(rfc3339(edited));
    }
    object
}

fn activity(urls: &Urls, id: String, kind: &str, actor: Uuid, object: Value) -> Value {
    json!({
        "@context": ACTIVITY_STREAMS,
        "id": id,
        "type": kind,
        "actor": urls.actor(actor),
        "to": [PUBLIC],
        "cc": [urls.followers(actor)],
        "object": object,
    })
}

/// `Create(Note)`, the `generation`-th publication of the note.
pub fn create(urls: &Urls, public: &PublicNote, generation: i32) -> Value {
    let mut create = activity(
        urls,
        urls.activity(public.author_id, &format!("create-{}", public.id), generation),
        "Create",
        public.author_id,
        note(urls, public),
    );
    create["published"] = json!(rfc3339(public.created_at));
    create
}

/// `Update(Note)` after an edit (`stamp` tells edits apart).
pub fn update(urls: &Urls, public: &PublicNote, stamp: impl std::fmt::Display) -> Value {
    activity(
        urls,
        urls.activity(public.author_id, &format!("update-{}", public.id), stamp),
        "Update",
        public.author_id,
        note(urls, public),
    )
}

pub fn tombstone(urls: &Urls, note_id: Uuid) -> Value {
    json!({ "@context": ACTIVITY_STREAMS, "id": urls.note(note_id), "type": "Tombstone" })
}

/// `Delete(Tombstone)`, withdrawing the `generation`-th publication.
pub fn delete(urls: &Urls, author_id: Uuid, note_id: Uuid, generation: i32) -> Value {
    activity(
        urls,
        urls.activity(author_id, &format!("delete-{note_id}"), generation),
        "Delete",
        author_id,
        json!({ "id": urls.note(note_id), "type": "Tombstone" }),
    )
}

/// The `Follow` someone on another server sent, as Accept and Reject quote it.
pub fn follow(urls: &Urls, follow_id: &str, follower: &str, user_id: Uuid) -> Value {
    json!({ "id": follow_id, "type": "Follow", "actor": follower, "object": urls.actor(user_id) })
}

/// `Accept(Follow)` or `Reject(Follow)` (`kind`), addressed to the follower only.
pub fn answer(urls: &Urls, kind: &str, user_id: Uuid, follow_id: &str, follower: &str, suffix: Uuid) -> Value {
    json!({
        "@context": ACTIVITY_STREAMS,
        "id": urls.activity(user_id, &kind.to_ascii_lowercase(), suffix),
        "type": kind,
        "actor": urls.actor(user_id),
        "to": [follower],
        "object": follow(urls, follow_id, follower, user_id),
    })
}

/// `Update(Person)`: the actor changed (a new key).
pub fn update_actor(urls: &Urls, account: &LocalActor, suffix: Uuid) -> Value {
    let mut update =
        activity(urls, urls.activity(account.id, "update-actor", suffix), "Update", account.id, actor(urls, account));
    update["@context"] = json!([ACTIVITY_STREAMS, SECURITY]);
    update
}

/// `Delete(Person)`: the account left the fediverse, with its notes.
pub fn delete_actor(urls: &Urls, user_id: Uuid, suffix: Uuid) -> Value {
    activity(urls, urls.activity(user_id, "delete-actor", suffix), "Delete", user_id, json!(urls.actor(user_id)))
}

pub fn outbox(urls: &Urls, user_id: Uuid, total: i64) -> Value {
    let id = urls.outbox(user_id);
    json!({
        "@context": ACTIVITY_STREAMS,
        "id": id,
        "type": "OrderedCollection",
        "totalItems": total,
        "first": format!("{id}?page=true"),
    })
}

/// A page of the outbox: `Create(Note)` for each note, newest first.
pub fn outbox_page(
    urls: &Urls,
    user_id: Uuid,
    page_id: &str,
    notes: &[(PublicNote, i32)],
    next: Option<Uuid>,
) -> Value {
    let outbox = urls.outbox(user_id);
    let mut page = json!({
        "@context": ACTIVITY_STREAMS,
        "id": page_id,
        "type": "OrderedCollectionPage",
        "partOf": outbox,
        "orderedItems": notes.iter().map(|(note, generation)| create(urls, note, *generation)).collect::<Vec<_>>(),
    });
    if let Some(before) = next {
        page["next"] = json!(format!("{outbox}?page=true&before={before}"));
    }
    page
}

/// A collection that says how many it has, not who (followers, following).
pub fn counted_collection(id: String, total: i64) -> Value {
    json!({ "@context": ACTIVITY_STREAMS, "id": id, "type": "OrderedCollection", "totalItems": total, "orderedItems": [] })
}

/// A note's text as the HTML other servers show: escaped, one paragraph,
/// line breaks kept, `http(s)` links made links. Markup, mentions and
/// hashtags stay plain text.
pub fn content_html(text: &str) -> String {
    let mut html = String::from("<p>");
    let mut rest = text;
    while !rest.is_empty() {
        let next_link = ["https://", "http://"].iter().filter_map(|scheme| rest.find(scheme)).min();
        let Some(start) = next_link else {
            push_escaped(&mut html, rest);
            break;
        };
        push_escaped(&mut html, &rest[..start]);
        let link = &rest[start..];
        let end = link
            .find(|c: char| c.is_whitespace() || matches!(c, '<' | '>' | '"' | '\'' | '「' | '」' | '、' | '。'))
            .unwrap_or(link.len());
        let (url, after) = link.split_at(end);
        match url::Url::parse(url) {
            Ok(parsed) if parsed.host_str().is_some() => {
                html.push_str("<a href=\"");
                push_escaped(&mut html, parsed.as_str());
                html.push_str("\" rel=\"nofollow noopener noreferrer\" target=\"_blank\">");
                push_escaped(&mut html, url);
                html.push_str("</a>");
            }
            _ => push_escaped(&mut html, url),
        }
        rest = after;
    }
    html.push_str("</p>");
    html
}

fn push_escaped(out: &mut String, text: &str) {
    for c in text.chars() {
        match c {
            '&' => out.push_str("&amp;"),
            '<' => out.push_str("&lt;"),
            '>' => out.push_str("&gt;"),
            '"' => out.push_str("&quot;"),
            '\'' => out.push_str("&#39;"),
            '\n' => out.push_str("<br>"),
            '\r' => {}
            c => out.push(c),
        }
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn urls_hang_off_the_public_url() {
        let urls = Urls::new("https://tokuly.example/");
        let id = Uuid::nil();
        assert_eq!(urls.actor(id), "https://tokuly.example/ap/users/00000000-0000-0000-0000-000000000000");
        assert_eq!(urls.address("yui"), "@yui@tokuly.example");
        assert_eq!(urls.actor_id(&urls.actor(id)), Some(id));
        assert_eq!(urls.actor_id("https://elsewhere.example/ap/users/00000000-0000-0000-0000-000000000000"), None);
        assert_eq!(Urls::new("http://localhost:8080").address("yui"), "@yui@localhost:8080");
        assert!(urls.is_host("Tokuly.example") && urls.is_host("tokuly.example:443"));
        assert!(!urls.is_host("elsewhere.example") && !urls.is_host("tokuly.example:8443"));
    }

    #[test]
    fn text_becomes_safe_html() {
        assert_eq!(
            content_html("今日は<b>晴れ</b> & \"暑い\"\n2行目"),
            "<p>今日は&lt;b&gt;晴れ&lt;/b&gt; &amp; &quot;暑い&quot;<br>2行目</p>"
        );
        assert_eq!(
            content_html("見て https://example.com/a?b=1&c=2 だよ"),
            "<p>見て <a href=\"https://example.com/a?b=1&amp;c=2\" rel=\"nofollow noopener noreferrer\" target=\"_blank\">https://example.com/a?b=1&amp;c=2</a> だよ</p>"
        );
        // No way out of the attribute or into a script.
        let html = content_html("https://x.example/\"onmouseover=alert(1) javascript:alert(1)");
        assert!(!html.contains("\"onmouseover") && !html.contains("href=\"javascript"), "{html}");
        assert_eq!(content_html("http://"), "<p>http://</p>");
    }

    #[test]
    fn a_note_is_public_and_says_what_it_answers() {
        let urls = Urls::new("https://tokuly.example");
        let note_id = Uuid::now_v7();
        let parent = Uuid::now_v7();
        let public = PublicNote {
            id: note_id,
            author_id: Uuid::nil(),
            text: "こんにちは".into(),
            content_warning: Some("ネタバレ".into()),
            language: "ja".into(),
            reply_to_id: Some(parent),
            created_at: chrono::Utc::now(),
            edited_at: None,
        };
        let create = create(&urls, &public, 1);
        assert_eq!(create["type"], "Create");
        assert_eq!(create["to"][0], PUBLIC);
        assert_eq!(create["object"]["id"], urls.note(note_id));
        assert_eq!(create["object"]["inReplyTo"], urls.note(parent));
        assert_eq!(create["object"]["summary"], "ネタバレ");
        assert_eq!(create["object"]["sensitive"], true);
        assert_eq!(create["object"]["contentMap"]["ja"], "<p>こんにちは</p>");
        // Every publication has an ID of its own.
        assert_ne!(create["id"], super::create(&urls, &public, 2)["id"]);
    }
}

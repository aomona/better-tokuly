//! The ActivityPub documents this server publishes and sends: where they
//! live ([`Urls`]) and what they say. Pure functions, no I/O.
//!
//! Everything lives under `<public url>/ap/`, next to WebFinger at
//! `<public url>/.well-known/webfinger`; actors are named by the account's
//! actor ID — never its account ID, which no other server learns — so a new
//! handle keeps the followers. Functions that take an `actor` take that ID. What an actor shows is the account's
//! public face (handle, name, avatar); notes carry their text, content
//! warning, language and the note they answer, nothing else.
use serde_json::{Value, json};
use tokuly_core::{links, prelude::*};
use webfinger_rs::{Link, Rel, WebFingerResponse};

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

    /// Scheme and host of the public URL (`https://tokuly.example`): what
    /// requests to this server are made to.
    pub fn origin(&self) -> String {
        let scheme = if self.base.starts_with("https://") { "https" } else { "http" };
        format!("{scheme}://{}", self.host)
    }

    /// Whether a request's `Host` names this server (the default port may be spelled out).
    pub fn is_host(&self, host: &str) -> bool {
        let default_port = if self.base.starts_with("https://") { ":443" } else { ":80" };
        let host = host.trim();
        host.eq_ignore_ascii_case(&self.host)
            || host.strip_suffix(default_port).is_some_and(|name| name.eq_ignore_ascii_case(&self.host))
    }

    pub fn actor(&self, actor: Uuid) -> String {
        format!("{}/ap/users/{actor}", self.base)
    }

    pub fn key_id(&self, actor: Uuid) -> String {
        format!("{}#main-key", self.actor(actor))
    }

    pub fn inbox(&self, actor: Uuid) -> String {
        format!("{}/inbox", self.actor(actor))
    }

    pub fn outbox(&self, actor: Uuid) -> String {
        format!("{}/outbox", self.actor(actor))
    }

    pub fn followers(&self, actor: Uuid) -> String {
        format!("{}/followers", self.actor(actor))
    }

    pub fn following(&self, actor: Uuid) -> String {
        format!("{}/following", self.actor(actor))
    }

    pub fn shared_inbox(&self) -> String {
        format!("{}/ap/inbox", self.base)
    }

    /// The NodeInfo 2.1 document.
    pub fn nodeinfo(&self) -> String {
        format!("{}/nodeinfo/2.1", self.base)
    }

    /// The server's own actor, which signs fetches.
    pub fn instance_actor(&self) -> String {
        format!("{}/ap/actor", self.base)
    }

    pub fn instance_key_id(&self) -> String {
        format!("{}#main-key", self.instance_actor())
    }

    /// A forwarded report; `token` tells reports apart without naming one.
    pub fn flag(&self, token: &str) -> String {
        format!("{}/ap/flags/{token}", self.base)
    }

    pub fn note(&self, note_id: Uuid) -> String {
        format!("{}/ap/notes/{note_id}", self.base)
    }

    /// An activity of the account's (`kind-<suffix>`), e.g. a Create.
    pub fn activity(&self, actor: Uuid, kind: &str, suffix: impl std::fmt::Display) -> String {
        format!("{}/activities/{kind}-{suffix}", self.actor(actor))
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

    /// The actor ID an actor URL of this server names.
    pub fn actor_id(&self, url: &str) -> Option<Uuid> {
        url.strip_prefix(&format!("{}/ap/users/", self.base))?.parse().ok()
    }

    /// The note a URL of this server names: its object (`/ap/notes/<id>`)
    /// or its page (`/notes/<id>`), as other servers may quote either.
    pub fn note_id(&self, url: &str) -> Option<Uuid> {
        let path = url.strip_prefix(&self.base)?;
        path.strip_prefix("/ap/notes/").or_else(|| path.strip_prefix("/notes/"))?.parse().ok()
    }
}

/// An account here, as its actor shows it.
#[derive(Debug, Clone)]
pub struct LocalActor {
    /// The account.
    pub id: Uuid,
    /// What other servers know it by.
    pub actor_id: Uuid,
    pub handle: String,
    pub display_name: String,
    pub bot: bool,
    pub avatar_url: Option<String>,
    pub public_key_pem: String,
}

pub fn actor(urls: &Urls, account: &LocalActor) -> Value {
    let actor = account.actor_id;
    let id = urls.actor(actor);
    let mut actor = json!({
        "@context": [ACTIVITY_STREAMS, SECURITY],
        "id": id,
        "type": if account.bot { "Service" } else { "Person" },
        "preferredUsername": account.handle,
        "name": account.display_name,
        "summary": "",
        "url": urls.profile_page(&account.handle),
        "inbox": urls.inbox(actor),
        "outbox": urls.outbox(actor),
        "followers": urls.followers(actor),
        "following": urls.following(actor),
        "endpoints": { "sharedInbox": urls.shared_inbox() },
        "manuallyApprovesFollowers": false,
        // Not in other servers' directories and searches: following is by address.
        "discoverable": false,
        "indexable": false,
        "publicKey": { "id": urls.key_id(actor), "owner": id, "publicKeyPem": account.public_key_pem },
    });
    if let Some(url) = &account.avatar_url {
        actor["icon"] = json!({ "type": "Image", "url": url });
    }
    actor
}

/// The server's actor: an Application that only signs fetches.
/// A report forwarded to another server (`Flag`, as Mastodon and Misskey
/// send and take them): by this server, never by the account that
/// reported; `objects` the account reported and its posts, `comment` what
/// the reporter wrote (may be empty).
pub fn flag(urls: &Urls, token: &str, objects: &[String], comment: &str) -> Value {
    json!({
        "@context": ACTIVITY_STREAMS,
        "id": urls.flag(token),
        "type": "Flag",
        "actor": urls.instance_actor(),
        "content": comment,
        "object": objects,
    })
}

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

/// The WebFinger answer (RFC 7033) for an account: its actor and profile
/// page, only the relations asked for (`rels`, §4.3) when some are.
pub fn webfinger(urls: &Urls, handle: &str, actor: Uuid, rels: &[Rel]) -> WebFingerResponse {
    let actor = urls.actor(actor);
    let profile = urls.profile_page(handle);
    let mut answer = WebFingerResponse::builder(format!("acct:{handle}@{}", urls.host()))
        .alias(&actor)
        .alias(&profile)
        .link(Link::builder("self").r#type(ACTIVITY_JSON).href(&actor))
        .link(Link::builder("http://webfinger.net/rel/profile-page").r#type("text/html").href(&profile))
        .build();
    if !rels.is_empty() {
        answer.links.retain(|link| rels.contains(&link.rel));
    }
    answer
}

fn rfc3339(time: Time) -> String {
    time.to_rfc3339_opts(chrono::SecondsFormat::Secs, true)
}

/// A note of `actor`'s as other servers store it. Always public, cc the followers.
pub fn note(urls: &Urls, actor: Uuid, note: &PublicNote) -> Value {
    let html = content_html(&note.text);
    let mut object = json!({
        "id": urls.note(note.id),
        "type": "Note",
        "attributedTo": urls.actor(actor),
        "content": html,
        "published": rfc3339(note.created_at),
        "url": urls.note_page(note.id),
        "to": [PUBLIC],
        "cc": [urls.followers(actor)],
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
pub fn create(urls: &Urls, actor: Uuid, public: &PublicNote, generation: i32) -> Value {
    let mut create = activity(
        urls,
        urls.activity(actor, &format!("create-{}", public.id), generation),
        "Create",
        actor,
        note(urls, actor, public),
    );
    create["published"] = json!(rfc3339(public.created_at));
    create
}

/// `Update(Note)` after an edit (`stamp` tells edits apart).
pub fn update(urls: &Urls, actor: Uuid, public: &PublicNote, stamp: impl std::fmt::Display) -> Value {
    activity(
        urls,
        urls.activity(actor, &format!("update-{}", public.id), stamp),
        "Update",
        actor,
        note(urls, actor, public),
    )
}

pub fn tombstone(urls: &Urls, note_id: Uuid) -> Value {
    json!({ "@context": ACTIVITY_STREAMS, "id": urls.note(note_id), "type": "Tombstone" })
}

/// `Delete(Tombstone)`, withdrawing the `generation`-th publication.
pub fn delete(urls: &Urls, actor: Uuid, note_id: Uuid, generation: i32) -> Value {
    activity(
        urls,
        urls.activity(actor, &format!("delete-{note_id}"), generation),
        "Delete",
        actor,
        json!({ "id": urls.note(note_id), "type": "Tombstone" }),
    )
}

/// The `Follow` someone on another server sent, as Accept and Reject quote it.
pub fn follow(urls: &Urls, follow_id: &str, follower: &str, actor: Uuid) -> Value {
    json!({ "id": follow_id, "type": "Follow", "actor": follower, "object": urls.actor(actor) })
}

/// `Accept(Follow)` or `Reject(Follow)` (`kind`), addressed to the follower only.
pub fn answer(urls: &Urls, kind: &str, actor: Uuid, follow_id: &str, follower: &str, suffix: Uuid) -> Value {
    json!({
        "@context": ACTIVITY_STREAMS,
        "id": urls.activity(actor, &kind.to_ascii_lowercase(), suffix),
        "type": kind,
        "actor": urls.actor(actor),
        "to": [follower],
        "object": follow(urls, follow_id, follower, actor),
    })
}

/// The `Follow` of an account elsewhere (`target`) that `actor` sends.
pub fn follow_out(urls: &Urls, actor: Uuid, follow_id: &str, target: &str) -> Value {
    json!({
        "@context": ACTIVITY_STREAMS,
        "id": follow_id,
        "type": "Follow",
        "actor": urls.actor(actor),
        "object": target,
    })
}

/// The ID of a new `Follow` of `actor`'s.
pub fn new_follow_id(urls: &Urls, actor: Uuid) -> String {
    urls.activity(actor, "follow", new_id())
}

/// `Undo(Follow)`: `actor` stops following `target`.
pub fn undo_follow(urls: &Urls, actor: Uuid, follow_id: &str, target: &str, suffix: Uuid) -> Value {
    json!({
        "@context": ACTIVITY_STREAMS,
        "id": urls.activity(actor, "undo-follow", suffix),
        "type": "Undo",
        "actor": urls.actor(actor),
        "to": [target],
        "object": { "id": follow_id, "type": "Follow", "actor": urls.actor(actor), "object": target },
    })
}

/// `Update(Person)`: the actor changed (a new key).
pub fn update_actor(urls: &Urls, account: &LocalActor, suffix: Uuid) -> Value {
    let id = account.actor_id;
    let mut update = activity(urls, urls.activity(id, "update-actor", suffix), "Update", id, actor(urls, account));
    update["@context"] = json!([ACTIVITY_STREAMS, SECURITY]);
    update
}

/// `Delete(Person)`: the account left the fediverse, with its notes.
pub fn delete_actor(urls: &Urls, actor: Uuid, suffix: Uuid) -> Value {
    activity(urls, urls.activity(actor, "delete-actor", suffix), "Delete", actor, json!(urls.actor(actor)))
}

pub fn outbox(urls: &Urls, actor: Uuid, total: i64) -> Value {
    let id = urls.outbox(actor);
    json!({
        "@context": ACTIVITY_STREAMS,
        "id": id,
        "type": "OrderedCollection",
        "totalItems": total,
        "first": format!("{id}?page=true"),
    })
}

/// A page of the outbox: `Create(Note)` for each note, newest first.
pub fn outbox_page(urls: &Urls, actor: Uuid, page_id: &str, notes: &[(PublicNote, i32)], next: Option<Uuid>) -> Value {
    let outbox = urls.outbox(actor);
    let mut page = json!({
        "@context": ACTIVITY_STREAMS,
        "id": page_id,
        "type": "OrderedCollectionPage",
        "partOf": outbox,
        "orderedItems": notes.iter().map(|(note, generation)| create(urls, actor, note, *generation)).collect::<Vec<_>>(),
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
    let mut written = 0;
    for link in links::http_links(text) {
        let Ok(url) = url::Url::parse(&text[link.clone()]) else { continue };
        if url.host_str().is_none() {
            continue;
        }
        push_text(&mut html, &text[written..link.start]);
        html.push_str("<a href=\"");
        html_escape::encode_double_quoted_attribute_to_string(url.as_str(), &mut html);
        html.push_str("\" rel=\"nofollow noopener noreferrer\" target=\"_blank\">");
        push_text(&mut html, &text[link.clone()]);
        html.push_str("</a>");
        written = link.end;
    }
    push_text(&mut html, &text[written..]);
    html.push_str("</p>");
    html
}

/// Escaped text with its line breaks as `<br>`.
fn push_text(html: &mut String, text: &str) {
    for (index, line) in text.split('\n').enumerate() {
        if index > 0 {
            html.push_str("<br>");
        }
        html_escape::encode_quoted_attribute_to_string(line.replace('\r', ""), html);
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
        assert_eq!(urls.note_id(&urls.note(id)), Some(id));
        assert_eq!(urls.note_id(&urls.note_page(id)), Some(id));
        assert_eq!(urls.note_id("https://elsewhere.example/ap/notes/00000000-0000-0000-0000-000000000000"), None);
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
        assert_eq!(
            content_html("「https://e.example/a」。"),
            "<p>「<a href=\"https://e.example/a\" rel=\"nofollow noopener noreferrer\" target=\"_blank\">https://e.example/a</a>」。</p>"
        );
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
        let create = create(&urls, Uuid::nil(), &public, 1);
        assert_eq!(create["type"], "Create");
        assert_eq!(create["to"][0], PUBLIC);
        assert_eq!(create["object"]["id"], urls.note(note_id));
        assert_eq!(create["object"]["inReplyTo"], urls.note(parent));
        assert_eq!(create["object"]["summary"], "ネタバレ");
        assert_eq!(create["object"]["sensitive"], true);
        assert_eq!(create["object"]["contentMap"]["ja"], "<p>こんにちは</p>");
        // Every publication has an ID of its own.
        assert_ne!(create["id"], super::create(&urls, Uuid::nil(), &public, 2)["id"]);
        // What we send passes what we ask of others (`as2`).
        let edit = update(&urls, Uuid::nil(), &public, 2);
        let deleted = delete(&urls, Uuid::nil(), note_id, 1);
        let page =
            outbox_page(&urls, Uuid::nil(), "https://tokuly.example/ap/users/x/outbox?page=true", &[(public, 1)], None);
        for document in [&create, &edit, &deleted, &page, &outbox(&urls, Uuid::nil(), 1), &tombstone(&urls, note_id)] {
            assert_eq!(crate::as2::check(document), Ok(()), "{document}");
        }
    }
}

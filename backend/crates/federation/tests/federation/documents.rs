//! WebFinger, actors, the outbox and note URLs: only what everyone may see.
use serde_json::{Value, json};

use crate::common::*;

#[tokio::test]
async fn webfinger_finds_only_accounts_that_federate() {
    let ctx = start().await;
    let yui = ctx.member("yui").await;
    let lookup = format!("/.well-known/webfinger?resource=acct:{}@localhost:8080", yui.handle);
    // Not federating looks exactly like not existing.
    assert_eq!(ctx.get(&lookup).await.status, 404);
    assert_eq!(ctx.get(&format!("/ap/users/{}", yui.id)).await.status, 404);
    assert_eq!(ctx.get("/.well-known/webfinger?resource=acct:nobody_here@localhost:8080").await.status, 404);

    ctx.rpc("UpdateFederationSettings", Some(&yui), json!({ "enabled": true })).await.unwrap();
    let finger = ctx.get(&lookup).await;
    assert_eq!(finger.status, 200);
    assert!(finger.headers["content-type"].to_str().unwrap().starts_with("application/jrd+json"));
    assert_eq!(finger.body["subject"], format!("acct:{}@localhost:8080", yui.handle));
    let link = finger.body["links"].as_array().unwrap().iter().find(|l| l["rel"] == "self").unwrap().clone();
    assert_eq!(link["href"], ctx.actor_url(&yui).await);
    assert_eq!(link["type"], "application/activity+json");
    // Another host's address is not ours; the handle is case-insensitive; the actor URL works too.
    assert_eq!(
        ctx.get(&format!("/.well-known/webfinger?resource=acct:{}@elsewhere.example", yui.handle)).await.status,
        404
    );
    let shouted = format!("/.well-known/webfinger?resource=acct:{}@localhost:8080", yui.handle.to_uppercase());
    assert_eq!(ctx.get(&shouted).await.status, 200);
    assert_eq!(ctx.get(&format!("/.well-known/webfinger?resource={}", ctx.actor_url(&yui).await)).await.status, 200);
    // Only the relations asked for (RFC 7033 §4.3); a query without a resource is refused.
    let only_self = ctx.get(&format!("{lookup}&rel=self")).await;
    assert_eq!(only_self.body["links"].as_array().unwrap().len(), 1);
    assert_eq!(only_self.body["links"][0]["rel"], "self");
    assert_eq!(ctx.get("/.well-known/webfinger").await.status, 400);
    assert_eq!(ctx.get("/.well-known/webfinger?resource=relative").await.status, 400);

    let actor = ctx.get(&ctx.actor_path(&yui).await).await;
    assert!(actor.headers["content-type"].to_str().unwrap().starts_with("application/activity+json"));
    assert_eq!(actor.body["type"], "Person");
    // What we serve passes what we ask of others.
    assert_eq!(tokuly_federation::as2::check(&actor.body), Ok(()));
    assert_eq!(finger.headers["access-control-allow-origin"], "*", "RFC 7033 §5");
    assert_eq!(actor.body["preferredUsername"], yui.handle);
    assert_eq!(actor.body["inbox"], format!("{}/inbox", ctx.actor_url(&yui).await));
    assert_eq!(actor.body["endpoints"]["sharedInbox"], format!("{HERE}/ap/inbox"));
    assert_eq!(actor.body["publicKey"]["owner"], ctx.actor_url(&yui).await);
    // Other servers never learn the account's own ID.
    assert!(!actor.body.to_string().contains(&yui.id.to_string()));
    assert_ne!(ctx.actor_id(&yui).await, yui.id);
    assert_eq!(ctx.get(&format!("/ap/users/{}", yui.id)).await.status, 404);

    // Suspended: gone from the outside at once.
    sqlx::query("UPDATE users SET banned_at = now() WHERE id = $1")
        .bind(yui.id)
        .execute(&ctx.app.core.db)
        .await
        .unwrap();
    assert_eq!(ctx.get(&lookup).await.status, 404);
    assert_eq!(ctx.get(&ctx.actor_path(&yui).await).await.status, 404);
}

/// The notes of an outbox page, by text.
fn texts(page: &Value) -> Vec<String> {
    page["orderedItems"]
        .as_array()
        .unwrap()
        .iter()
        .map(|item| {
            assert_eq!(item["type"], "Create");
            assert_eq!(item["object"]["to"][0], "https://www.w3.org/ns/activitystreams#Public");
            item["object"]["content"].as_str().unwrap().to_owned()
        })
        .collect()
}

#[tokio::test]
async fn the_outbox_never_holds_a_note_not_everyone_may_see() {
    let ctx = start().await;
    let yui = ctx.federating("yui").await;
    let public = ctx.post(&yui, "みんなへ", "VISIBILITY_PUBLIC").await;
    let mut hidden = Vec::new();
    for visibility in ["VISIBILITY_FRIENDS", "VISIBILITY_FOLLOWERS", "VISIBILITY_PRIVATE"] {
        hidden.push(ctx.post(&yui, &format!("ひみつ {visibility}"), visibility).await);
    }
    let outbox = ctx.get(&format!("{}/outbox", ctx.actor_path(&yui).await)).await;
    assert_eq!(outbox.body["type"], "OrderedCollection");
    assert_eq!(outbox.body["totalItems"], 1);
    let page = ctx.get(&format!("{}/outbox?page=true", ctx.actor_path(&yui).await)).await;
    assert_eq!(texts(&page.body), ["<p>みんなへ</p>"]);
    assert!(!page.body.to_string().contains("ひみつ"));

    // The public note is served; the others do not exist out here.
    let note = ctx.get(&format!("/ap/notes/{public}")).await;
    assert_eq!((note.status.as_u16(), note.body["type"].as_str()), (200, Some("Note")));
    for id in &hidden {
        assert_eq!(ctx.get(&format!("/ap/notes/{id}")).await.status, 404);
    }

    // A locked account's public notes reach followers and friends only: none out here.
    ctx.app
        .call::<_, Value>(
            "tokuly.social.v1.FollowService/UpdateFollowSettings",
            Some(&yui),
            &json!({ "settings": { "locked": true } }),
        )
        .await
        .unwrap();
    let page = ctx.get(&format!("{}/outbox?page=true", ctx.actor_path(&yui).await)).await;
    assert!(texts(&page.body).is_empty());
    assert_eq!(ctx.get(&format!("{}/outbox", ctx.actor_path(&yui).await)).await.body["totalItems"], 0);
    assert_eq!(ctx.get(&format!("/ap/notes/{public}")).await.status, 404);
}

#[tokio::test]
async fn the_outbox_pages_newest_first() {
    let ctx = start().await;
    let yui = ctx.federating("yui").await;
    for n in 0..23 {
        ctx.post(&yui, &format!("note {n}"), "VISIBILITY_PUBLIC").await;
    }
    let first = ctx.get(&format!("{}/outbox?page=true", ctx.actor_path(&yui).await)).await.body;
    let first_texts = texts(&first);
    assert_eq!(first_texts.len(), 20);
    assert_eq!(first_texts[0], "<p>note 22</p>");
    let next = first["next"].as_str().unwrap().strip_prefix(HERE).unwrap().to_owned();
    let second = ctx.get(&next).await.body;
    assert_eq!(texts(&second), ["<p>note 2</p>", "<p>note 1</p>", "<p>note 0</p>"]);
    assert!(second.get("next").is_none());
}

#[tokio::test]
async fn followers_are_a_count_and_nobody_is_followed() {
    let ctx = start().await;
    let yui = ctx.federating("yui").await;
    let followers = ctx.get(&format!("{}/followers", ctx.actor_path(&yui).await)).await.body;
    assert_eq!(
        (followers["totalItems"].as_i64(), followers["orderedItems"].as_array().map(Vec::len)),
        (Some(0), Some(0))
    );
    let following = ctx.get(&format!("{}/following", ctx.actor_path(&yui).await)).await.body;
    assert_eq!(following["totalItems"], 0);
    let server = ctx.get("/ap/actor").await.body;
    assert_eq!(server["type"], "Application");
    assert!(server["publicKey"]["publicKeyPem"].as_str().unwrap().contains("PUBLIC KEY"));
}

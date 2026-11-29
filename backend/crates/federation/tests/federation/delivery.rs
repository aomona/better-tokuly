//! From notes to the followers' servers: Create, Update, Delete, and the farewell.
use serde_json::json;
use tokuly_testkit::TestUser;

use crate::common::*;

/// `yui` federating with one follower, `alice` on the remote server (Accept already sent).
async fn followed(ctx: &Ctx, remote: &Remote) -> TestUser {
    let yui = ctx.federating("yui").await;
    let follow = remote.follow("alice", &ctx.actor_url(&yui).await);
    assert_eq!(ctx.send(remote.signed("alice", "/ap/inbox", &follow)).await.status, 202);
    assert_eq!(ctx.deliver_all(&yui).await, ["accept"]);
    yui
}

#[tokio::test]
async fn public_notes_go_out_and_nothing_else_does() {
    let ctx = start().await;
    let remote = Remote::start().await;
    let yui = followed(&ctx, &remote).await;

    let public = ctx.post(&yui, "おはよう!", "VISIBILITY_PUBLIC").await;
    ctx.fed.note_posted(public, yui.id).await.unwrap();
    // The event again changes nothing.
    ctx.fed.note_posted(public, yui.id).await.unwrap();
    for visibility in ["VISIBILITY_FRIENDS", "VISIBILITY_FOLLOWERS", "VISIBILITY_PRIVATE"] {
        let hidden = ctx.post(&yui, "ないしょ", visibility).await;
        ctx.fed.note_posted(hidden, yui.id).await.unwrap();
    }
    // Someone else's note named as yui's is not published.
    let other = ctx.federating("other").await;
    let theirs = ctx.post(&other, "べつのひと", "VISIBILITY_PUBLIC").await;
    ctx.fed.note_posted(theirs, yui.id).await.unwrap();

    assert_eq!(ctx.deliver_all(&yui).await, ["create"]);
    let received = remote.received();
    let create = received.last().unwrap();
    // To alice's server's shared inbox, signed by yui.
    assert_eq!(create.path, "/inbox");
    let pem = ctx.get(&ctx.actor_path(&yui).await).await.body["publicKey"]["publicKeyPem"].as_str().unwrap().to_owned();
    assert!(create.signed_by(&pem));
    let activity = create.activity();
    assert_eq!(activity["type"], "Create");
    assert_eq!(activity["object"]["content"], "<p>おはよう!</p>");
    assert_eq!(activity["object"]["attributedTo"], ctx.actor_url(&yui).await);
    assert!(
        !remote.activities().iter().any(|a| a.to_string().contains("ないしょ") || a.to_string().contains("べつのひと"))
    );
}

#[tokio::test]
async fn edits_follow_and_withdrawals_delete() {
    let ctx = start().await;
    let remote = Remote::start().await;
    let yui = followed(&ctx, &remote).await;
    let note = ctx.post(&yui, "最初", "VISIBILITY_PUBLIC").await;
    ctx.fed.note_posted(note, yui.id).await.unwrap();
    ctx.notes("EditNote", &yui, json!({ "noteId": note, "text": "直した" })).await;
    ctx.fed.note_edited(note, yui.id, Some(1)).await.unwrap();
    ctx.fed.note_edited(note, yui.id, Some(1)).await.unwrap();
    assert_eq!(ctx.deliver_all(&yui).await, ["create", "update"]);
    assert_eq!(remote.activities().last().unwrap()["object"]["content"], "<p>直した</p>");

    // Narrowed to friends: withdrawn, and the URL says gone.
    ctx.notes("SetNoteVisibility", &yui, json!({ "noteId": note, "visibility": "VISIBILITY_FRIENDS" })).await;
    ctx.fed.note_reach_changed(note, yui.id).await.unwrap();
    ctx.fed.note_reach_changed(note, yui.id).await.unwrap();
    assert_eq!(ctx.deliver_all(&yui).await, ["delete"]);
    let delete = remote.activities().last().unwrap().clone();
    assert_eq!((delete["type"].as_str(), delete["object"]["type"].as_str()), (Some("Delete"), Some("Tombstone")));
    let gone = ctx.get(&format!("/ap/notes/{note}")).await;
    assert_eq!((gone.status.as_u16(), gone.body["type"].as_str()), (410, Some("Tombstone")));

    // Public again: published again, as a new Create.
    ctx.notes("SetNoteVisibility", &yui, json!({ "noteId": note, "visibility": "VISIBILITY_PUBLIC" })).await;
    ctx.fed.note_reach_changed(note, yui.id).await.unwrap();
    assert_eq!(ctx.deliver_all(&yui).await, ["create"]);
    let creates: Vec<_> = remote.activities().into_iter().filter(|a| a["type"] == "Create").collect();
    assert_eq!(creates.len(), 2);
    assert_ne!(creates[0]["id"], creates[1]["id"]);

    // Deleted for good.
    ctx.notes("DeleteNote", &yui, json!({ "noteId": note })).await;
    ctx.fed.note_deleted(note, yui.id).await.unwrap();
    ctx.fed.note_deleted(note, yui.id).await.unwrap();
    assert_eq!(ctx.deliver_all(&yui).await, ["delete"]);
    assert_eq!(ctx.get(&format!("/ap/notes/{note}")).await.status, 410);
    // What it said is gone from the delivery log too.
    assert_eq!(logged_text(&ctx, note).await, "");
}

/// What the delivery log still holds of a note's Creates and Updates.
async fn logged_text(ctx: &Ctx, note: uuid::Uuid) -> String {
    let rows: Vec<serde_json::Value> = sqlx::query_scalar(
        "SELECT activity FROM federation_deliveries WHERE note_id = $1 AND kind IN ('create', 'update')",
    )
    .bind(note)
    .fetch_all(&ctx.app.core.db)
    .await
    .unwrap();
    assert!(!rows.is_empty());
    rows.iter().filter_map(|activity| activity.get("object")).map(|object| object.to_string()).collect()
}

#[tokio::test]
async fn a_queued_create_is_not_sent_once_the_note_is_withdrawn() {
    let ctx = start().await;
    let remote = Remote::start().await;
    let yui = followed(&ctx, &remote).await;
    let note = ctx.post(&yui, "すぐ消す", "VISIBILITY_PUBLIC").await;
    ctx.fed.note_posted(note, yui.id).await.unwrap();
    ctx.notes("DeleteNote", &yui, json!({ "noteId": note })).await;
    ctx.fed.note_deleted(note, yui.id).await.unwrap();
    let before = remote.received().len();
    ctx.deliver_all(&yui).await;
    let sent: Vec<String> =
        remote.activities()[before..].iter().map(|a| a["type"].as_str().unwrap().to_owned()).collect();
    assert_eq!(sent, ["Delete"]);
    let cancelled: String =
        sqlx::query_scalar("SELECT status FROM federation_deliveries WHERE user_id = $1 AND kind = 'create'")
            .bind(yui.id)
            .fetch_one(&ctx.app.core.db)
            .await
            .unwrap();
    assert_eq!(cancelled, "cancelled");
    assert_eq!(logged_text(&ctx, note).await, "");
}

#[tokio::test]
async fn a_narrowed_note_leaves_the_log_at_once() {
    let ctx = start().await;
    let remote = Remote::start().await;
    let yui = followed(&ctx, &remote).await;
    let note = ctx.post(&yui, "やっぱり内緒", "VISIBILITY_PUBLIC").await;
    ctx.fed.note_posted(note, yui.id).await.unwrap();
    ctx.deliver_all(&yui).await;
    assert!(logged_text(&ctx, note).await.contains("やっぱり内緒"));
    ctx.notes("SetNoteVisibility", &yui, json!({ "noteId": note, "visibility": "VISIBILITY_FRIENDS" })).await;
    ctx.fed.note_reach_changed(note, yui.id).await.unwrap();
    assert_eq!(logged_text(&ctx, note).await, "");
}

#[tokio::test]
async fn a_suspension_says_goodbye_and_stays_off() {
    let ctx = start().await;
    let remote = Remote::start().await;
    let yui = followed(&ctx, &remote).await;
    sqlx::query("UPDATE users SET banned_at = now() WHERE id = $1")
        .bind(yui.id)
        .execute(&ctx.app.core.db)
        .await
        .unwrap();
    let event = tokuly_core::events::Event {
        id: uuid::Uuid::now_v7(),
        topic: "identity.user.banned".into(),
        actor_id: None,
        occurred_at: chrono::Utc::now(),
        data: json!({ "user_id": yui.id }),
    };
    ctx.fed.on_account_event(&event).await.unwrap();
    ctx.fed.on_account_event(&event).await.unwrap();
    // The farewell goes out although the account is suspended.
    assert_eq!(ctx.deliver_all(&yui).await, ["delete_actor"]);
    assert_eq!(remote.activities().last().unwrap()["type"], "Delete");
    assert_eq!(ctx.follower_count(&yui).await, 0);
    // Lifted: the account is back, federation stays off until its owner turns it on.
    sqlx::query("UPDATE users SET banned_at = NULL WHERE id = $1")
        .bind(yui.id)
        .execute(&ctx.app.core.db)
        .await
        .unwrap();
    let settings = ctx.rpc("GetFederationSettings", Some(&yui), json!({})).await.unwrap();
    assert_eq!(settings["settings"]["enabled"], serde_json::Value::Null);
    assert_eq!(ctx.get(&ctx.actor_path(&yui).await).await.status, 404);
}

#[tokio::test]
async fn withdrawals_still_go_out_once_the_server_stops_federating() {
    let ctx = start().await;
    let remote = Remote::start().await;
    let yui = followed(&ctx, &remote).await;
    let kept = ctx.post(&yui, "のこる", "VISIBILITY_PUBLIC").await;
    let gone = ctx.post(&yui, "きえる", "VISIBILITY_PUBLIC").await;
    ctx.fed.note_posted(kept, yui.id).await.unwrap();
    ctx.fed.note_posted(gone, yui.id).await.unwrap();
    ctx.deliver_all(&yui).await;
    // A Create still queued when the switch goes off.
    let late = ctx.post(&yui, "まにあわない", "VISIBILITY_PUBLIC").await;
    ctx.fed.note_posted(late, yui.id).await.unwrap();

    // The same server with federation switched off.
    let off = tokuly_federation::Federation::new(
        ctx.app.core.clone(),
        ctx.app.identity.clone(),
        tokuly_federation::FederationConfig { enabled: false, allow_loopback: true, ..Default::default() },
    )
    .unwrap();
    // A deletion after the switch: still withdrawn there.
    ctx.notes("DeleteNote", &yui, json!({ "noteId": gone })).await;
    let deleted = tokuly_core::events::Event {
        id: uuid::Uuid::now_v7(),
        topic: "notes.note.deleted".into(),
        actor_id: Some(yui.id),
        occurred_at: chrono::Utc::now(),
        data: json!({ "note_id": gone, "author_id": yui.id, "reason": "author" }),
    };
    off.on_note_event(&deleted).await.unwrap();
    let before = remote.received().len();
    let mut sent = Vec::new();
    for (id, kind, _) in ctx.pending(&yui).await {
        let outcome = off.deliver(id).await.unwrap().unwrap();
        sent.push((kind, matches!(outcome, tokuly_federation::delivery::Outcome::Delivered)));
    }
    assert_eq!(sent, [("create".to_owned(), false), ("delete".to_owned(), true)]);
    assert_eq!(remote.received().len(), before + 1);
    // The account's farewell, decided after the switch, goes out too.
    sqlx::query("UPDATE users SET banned_at = now() WHERE id = $1")
        .bind(yui.id)
        .execute(&ctx.app.core.db)
        .await
        .unwrap();
    let banned = tokuly_core::events::Event {
        id: uuid::Uuid::now_v7(),
        topic: "identity.user.banned".into(),
        actor_id: None,
        occurred_at: chrono::Utc::now(),
        data: json!({ "user_id": yui.id }),
    };
    off.on_account_event(&banned).await.unwrap();
    let (id, kind, _) = ctx.pending(&yui).await.remove(0);
    assert_eq!(kind, "delete_actor");
    assert_eq!(off.deliver(id).await.unwrap(), Some(tokuly_federation::delivery::Outcome::Delivered));
    let _ = kept;
}

#[tokio::test]
async fn turning_off_says_goodbye_once() {
    let ctx = start().await;
    let remote = Remote::start().await;
    let yui = followed(&ctx, &remote).await;
    let note = ctx.post(&yui, "またね", "VISIBILITY_PUBLIC").await;
    ctx.fed.note_posted(note, yui.id).await.unwrap();
    ctx.deliver_all(&yui).await;

    ctx.rpc("UpdateFederationSettings", Some(&yui), json!({ "enabled": false })).await.unwrap();
    ctx.rpc("UpdateFederationSettings", Some(&yui), json!({ "enabled": false })).await.unwrap();
    assert_eq!(ctx.follower_count(&yui).await, 0);
    assert_eq!(ctx.deliver_all(&yui).await, ["delete_actor"]);
    let farewell = remote.activities().last().unwrap().clone();
    assert_eq!(
        (farewell["type"].as_str(), farewell["object"].as_str()),
        (Some("Delete"), Some(ctx.actor_url(&yui).await.as_str()))
    );
    // New notes go nowhere.
    let later = ctx.post(&yui, "もういない", "VISIBILITY_PUBLIC").await;
    ctx.fed.note_posted(later, yui.id).await.unwrap();
    assert!(ctx.pending(&yui).await.is_empty());
}

#[tokio::test]
async fn an_erased_account_says_goodbye_too() {
    let ctx = start().await;
    let remote = Remote::start().await;
    let yui = followed(&ctx, &remote).await;
    let event = tokuly_core::events::Event {
        id: uuid::Uuid::now_v7(),
        topic: "identity.user.deleted".into(),
        actor_id: None,
        occurred_at: chrono::Utc::now(),
        data: json!({ "user_id": yui.id }),
    };
    ctx.fed.on_account_event(&event).await.unwrap();
    ctx.fed.on_account_event(&event).await.unwrap();
    assert_eq!(ctx.deliver_all(&yui).await, ["delete_actor"]);
    assert_eq!(ctx.follower_count(&yui).await, 0);
}

#[tokio::test]
async fn failing_inboxes_are_retried_then_given_up() {
    let ctx = start_with(tokuly_federation::FederationConfig { max_attempts: 2, ..config() }).await;
    let remote = Remote::start().await;
    let yui = followed(&ctx, &remote).await;
    // Alice's server moved its shared inbox somewhere that answers nothing.
    sqlx::query("UPDATE federation_remote_actors SET shared_inbox = 'http://127.0.0.1:9/inbox' WHERE uri = $1")
        .bind(remote.actor("alice"))
        .execute(&ctx.app.core.db)
        .await
        .unwrap();
    let note = ctx.post(&yui, "届くかな", "VISIBILITY_PUBLIC").await;
    ctx.fed.note_posted(note, yui.id).await.unwrap();
    let (id, _, _) = ctx.pending(&yui).await.remove(0);
    assert!(matches!(ctx.fed.deliver(id).await.unwrap(), Some(tokuly_federation::delivery::Outcome::Retry(_))));
    let next: Option<chrono::DateTime<chrono::Utc>> =
        sqlx::query_scalar("SELECT next_attempt_at FROM federation_deliveries WHERE id = $1")
            .bind(id)
            .fetch_one(&ctx.app.core.db)
            .await
            .unwrap();
    assert!(next.unwrap() > chrono::Utc::now() + chrono::Duration::seconds(30));
    assert!(matches!(ctx.fed.deliver(id).await.unwrap(), Some(tokuly_federation::delivery::Outcome::Retry(_))));
    let status: String = sqlx::query_scalar("SELECT status FROM federation_deliveries WHERE id = $1")
        .bind(id)
        .fetch_one(&ctx.app.core.db)
        .await
        .unwrap();
    assert_eq!(status, "failed");
}

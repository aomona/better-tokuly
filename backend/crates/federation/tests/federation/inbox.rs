//! The inboxes: nothing is believed without a valid signature by the actor.
use serde_json::{Value, json};

use crate::common::*;

#[tokio::test]
async fn a_signed_follow_is_accepted_and_undone() {
    let ctx = start().await;
    let remote = Remote::start().await;
    let yui = ctx.federating("yui").await;
    let inbox = format!("{}/inbox", ctx.actor_path(&yui).await);
    let follow = remote.follow("alice", &ctx.actor_url(&yui).await);
    assert_eq!(ctx.send(remote.signed("alice", &inbox, &follow)).await.status, 202);
    assert_eq!(ctx.follower_count(&yui).await, 1);

    // The owner sees who it is.
    let list = ctx.rpc("ListRemoteFollowers", Some(&yui), json!({})).await.unwrap();
    let follower = &list["followers"][0];
    assert_eq!(follower["address"], format!("@alice@{}", remote.host()));
    assert_eq!(follower["displayName"], "alice (remote)");
    assert_eq!(follower["actorUrl"], remote.actor("alice"));
    // Nobody else does.
    let other = ctx.member("other").await;
    assert!(ctx.rpc("ListRemoteFollowers", Some(&other), json!({})).await.unwrap()["followers"].is_null());

    // The Accept goes to alice's own inbox, signed with yui's key.
    assert_eq!(ctx.deliver_all(&yui).await, ["accept"]);
    let received = remote.received();
    assert_eq!(received.len(), 1);
    assert_eq!(received[0].path, "/users/alice/inbox");
    let accept = received[0].activity();
    assert_eq!(accept["type"], "Accept");
    assert_eq!(accept["object"]["id"], follow["id"]);
    let pem = ctx.get(&ctx.actor_path(&yui).await).await.body["publicKey"]["publicKeyPem"].as_str().unwrap().to_owned();
    assert!(received[0].signed_by(&pem));

    // The followers count is public, the list is not.
    assert_eq!(ctx.get(&format!("{}/followers", ctx.actor_path(&yui).await)).await.body["totalItems"], 1);

    // Undo, through the shared inbox.
    let undo = json!({
        "id": format!("{}/undo/1", remote.actor("alice")),
        "type": "Undo",
        "actor": remote.actor("alice"),
        "object": follow,
    });
    assert_eq!(ctx.send(remote.signed("alice", "/ap/inbox", &undo)).await.status, 202);
    assert_eq!(ctx.follower_count(&yui).await, 0);
}

#[tokio::test]
async fn forged_signatures_change_nothing() {
    let ctx = start().await;
    let remote = Remote::start().await;
    let yui = ctx.federating("yui").await;
    let inbox = format!("{}/inbox", ctx.actor_path(&yui).await);
    let follow = remote.follow("mallory", &ctx.actor_url(&yui).await);

    // Unsigned.
    let unsigned = axum::http::Request::post(&inbox)
        .header("content-type", "application/activity+json")
        .body(axum::body::Body::from(follow.to_string()))
        .unwrap();
    assert_eq!(ctx.send(unsigned).await.status, 401);

    // Signed by mallory, claiming to be alice.
    let claimed = with(&follow, "actor", json!(remote.actor("alice")));
    assert_eq!(ctx.send(remote.signed("mallory", &inbox, &claimed)).await.status, 401);

    // The body changed after signing.
    let mut tampered = remote.signed("mallory", &inbox, &follow);
    *tampered.body_mut() = axum::body::Body::from(with(&follow, "object", json!("x")).to_string());
    assert_eq!(ctx.send(tampered).await.status, 401);

    // Signed a day ago (a recording).
    let old = remote.signed_at("mallory", &inbox, &follow, chrono::Utc::now() - chrono::Duration::days(1));
    assert_eq!(ctx.send(old).await.status, 401);

    // Signed for another inbox.
    let elsewhere = remote.signed("mallory", "/ap/inbox", &follow);
    let (mut parts, body) = elsewhere.into_parts();
    parts.uri = inbox.parse().unwrap();
    assert_eq!(ctx.send(axum::http::Request::from_parts(parts, body)).await.status, 401);

    // Signed for another server: a recording of what its inbox got, replayed here.
    let abroad = url::Url::parse(&format!("https://elsewhere.example{inbox}")).unwrap();
    let body = follow.to_string().into_bytes();
    let mut recorded = axum::http::Request::post(&inbox).header("content-type", "application/activity+json");
    for (name, value) in tokuly_federation::signatures::sign_request(
        &remote.key("mallory"),
        &remote.key_id("mallory"),
        &axum::http::Method::POST,
        &abroad,
        Some(&body),
        "application/activity+json",
        chrono::Utc::now(),
    )
    .unwrap()
    {
        recorded = recorded.header(name, value);
    }
    assert_eq!(ctx.send(recorded.body(axum::body::Body::from(body)).unwrap()).await.status, 401);

    // The actor's document shows another key than the one that signed.
    remote.impersonate("eve");
    let follow_eve = remote.follow("eve", &ctx.actor_url(&yui).await);
    assert_eq!(ctx.send(remote.signed("eve", &inbox, &follow_eve)).await.status, 401);

    assert_eq!(ctx.follower_count(&yui).await, 0);
    assert!(ctx.pending(&yui).await.is_empty());
}

/// `value` with one field replaced.
fn with(value: &Value, key: &str, new: Value) -> Value {
    let mut value = value.clone();
    value[key] = new;
    value
}

#[tokio::test]
async fn follows_of_accounts_that_do_not_federate_are_refused() {
    let ctx = start().await;
    let remote = Remote::start().await;
    // Turned off again, and an actor that never was.
    let quiet = ctx.federating("quiet").await;
    ctx.rpc("UpdateFederationSettings", Some(&quiet), json!({ "enabled": false })).await.unwrap();
    for actor in [ctx.actor_url(&quiet).await, format!("{HERE}/ap/users/{}", uuid::Uuid::now_v7())] {
        let follow = remote.follow("alice", &actor);
        assert_eq!(ctx.send(remote.signed("alice", "/ap/inbox", &follow)).await.status, 404);
    }
    assert_eq!(ctx.follower_count(&quiet).await, 0);
    // A follow of one account through another's inbox.
    let yui = ctx.federating("yui").await;
    let follow = remote.follow("alice", &ctx.actor_url(&quiet).await);
    assert_eq!(
        ctx.send(remote.signed("alice", &format!("{}/inbox", ctx.actor_path(&yui).await), &follow)).await.status,
        400
    );
}

#[tokio::test]
async fn a_removed_and_blocked_follower_cannot_come_back() {
    let ctx = start().await;
    let remote = Remote::start().await;
    let yui = ctx.federating("yui").await;
    let follow = remote.follow("alice", &ctx.actor_url(&yui).await);
    ctx.send(remote.signed("alice", "/ap/inbox", &follow)).await;
    ctx.deliver_all(&yui).await;
    let list = ctx.rpc("ListRemoteFollowers", Some(&yui), json!({})).await.unwrap();
    let id = list["followers"][0]["id"].as_str().unwrap().to_owned();

    // Not someone else's.
    let other = ctx.federating("other").await;
    assert_eq!(
        ctx.rpc("RemoveRemoteFollower", Some(&other), json!({ "followerId": id })).await.unwrap_err(),
        "FOLLOWER_NOT_FOUND"
    );
    ctx.rpc("RemoveRemoteFollower", Some(&yui), json!({ "followerId": id, "block": true })).await.unwrap();
    assert_eq!(ctx.follower_count(&yui).await, 0);
    assert_eq!(ctx.deliver_all(&yui).await, ["reject"]);
    assert_eq!(remote.activities().last().unwrap()["type"], "Reject");

    // Following again is rejected, not stored.
    let again = remote.follow("alice", &ctx.actor_url(&yui).await);
    assert_eq!(ctx.send(remote.signed("alice", "/ap/inbox", &again)).await.status, 202);
    assert_eq!(ctx.follower_count(&yui).await, 0);
    assert_eq!(ctx.deliver_all(&yui).await, ["reject"]);
}

#[tokio::test]
async fn concurrent_follows_respect_the_limit() {
    let ctx = start_with(tokuly_federation::FederationConfig { max_followers: 2, ..config() }).await;
    let remote = Remote::start().await;
    let yui = ctx.federating("yui").await;
    let inbox = format!("{}/inbox", ctx.actor_path(&yui).await);
    let actor_url = ctx.actor_url(&yui).await;
    let names: Vec<String> = (0..5).map(|n| format!("fan{n}")).collect();
    // Keys and actors first, so the follows really race.
    for name in &names {
        remote.key(name);
    }
    let requests: Vec<_> =
        names.iter().map(|name| remote.signed(name, &inbox, &remote.follow(name, &actor_url))).collect();
    let answers = futures::future::join_all(requests.into_iter().map(|request| ctx.send(request))).await;
    assert!(answers.iter().all(|answer| answer.status == 202));
    assert_eq!(ctx.follower_count(&yui).await, 2);
    let mut kinds: Vec<String> = ctx.pending(&yui).await.into_iter().map(|(_, kind, _)| kind).collect();
    kinds.sort();
    assert_eq!(kinds, ["accept", "accept", "reject", "reject", "reject"]);
}

#[tokio::test]
async fn a_deleted_remote_account_takes_its_follows_along() {
    let ctx = start().await;
    let remote = Remote::start().await;
    let yui = ctx.federating("yui").await;
    ctx.send(remote.signed("alice", "/ap/inbox", &remote.follow("alice", &ctx.actor_url(&yui).await))).await;
    assert_eq!(ctx.follower_count(&yui).await, 1);
    let delete = json!({
        "id": format!("{}#delete", remote.actor("alice")),
        "type": "Delete",
        "actor": remote.actor("alice"),
        "object": remote.actor("alice"),
    });
    assert_eq!(ctx.send(remote.signed("alice", "/ap/inbox", &delete)).await.status, 202);
    assert_eq!(ctx.follower_count(&yui).await, 0);
}

#[tokio::test]
async fn a_signed_request_is_taken_once() {
    let ctx = start().await;
    let remote = Remote::start().await;
    let yui = ctx.federating("yui").await;
    let follow = remote.follow("alice", &ctx.actor_url(&yui).await);
    let at = chrono::Utc::now();
    assert_eq!(ctx.send(remote.signed_at("alice", "/ap/inbox", &follow, at)).await.status, 202);
    let undo = json!({ "id": format!("{}/undo/2", remote.actor("alice")), "type": "Undo", "actor": remote.actor("alice"), "object": follow });
    assert_eq!(ctx.send(remote.signed("alice", "/ap/inbox", &undo)).await.status, 202);
    assert_eq!(ctx.follower_count(&yui).await, 0);
    // The recorded Follow sent again: refused, alice stays unfollowed.
    assert_eq!(ctx.send(remote.signed_at("alice", "/ap/inbox", &follow, at)).await.status, 401);
    assert_eq!(ctx.follower_count(&yui).await, 0);
    // Signed anew (another date), the same Follow is a new request.
    let later = at + chrono::Duration::seconds(1);
    assert_eq!(ctx.send(remote.signed_at("alice", "/ap/inbox", &follow, later)).await.status, 202);
    assert_eq!(ctx.follower_count(&yui).await, 1);
}

#[tokio::test]
async fn remote_names_are_stored_safe() {
    let ctx = start().await;
    let remote = Remote::start().await;
    let yui = ctx.federating("yui").await;
    remote.rename("tricky", json!("tricky"), json!("ad\u{202E}nim\u{200B}  \n\t ほげ\u{E0041}"));
    ctx.send(remote.signed("tricky", "/ap/inbox", &remote.follow("tricky", &ctx.actor_url(&yui).await))).await;
    let list = ctx.rpc("ListRemoteFollowers", Some(&yui), json!({})).await.unwrap();
    assert_eq!(list["followers"][0]["displayName"], "adnim ほげ");
    assert_eq!(list["followers"][0]["address"], format!("@tricky@{}", remote.host()));
    // A username no address can hold: the account is not taken at all.
    remote.rename("spoof", json!("admin@tokuly.example "), json!("Admin"));
    let answer =
        ctx.send(remote.signed("spoof", "/ap/inbox", &remote.follow("spoof", &ctx.actor_url(&yui).await))).await;
    assert_eq!(answer.status, 401);
    assert_eq!(ctx.follower_count(&yui).await, 1);
}

#[tokio::test]
async fn what_is_not_activitystreams_is_refused() {
    let ctx = start().await;
    let remote = Remote::start().await;
    let yui = ctx.federating("yui").await;
    // Signed and well addressed, but its object is a number (W3C `fail/number-as-object.json`).
    let mut follow = remote.follow("alice", &ctx.actor_url(&yui).await);
    follow["object"] = json!(42);
    assert_eq!(ctx.send(remote.signed("alice", "/ap/inbox", &follow)).await.status, 400);
    assert_eq!(ctx.follower_count(&yui).await, 0);
}

//! The owner's switch: the server's switch, minors, keys, followers.
use serde_json::json;

use crate::common::*;

#[tokio::test]
async fn nothing_federates_while_the_server_does_not() {
    let ctx = start_with(tokuly_federation::FederationConfig::default()).await;
    let yui = ctx.member("yui").await;
    let settings = ctx.rpc("GetFederationSettings", Some(&yui), json!({})).await.unwrap();
    assert_eq!(settings["settings"]["unavailableReason"], "FEDERATION_UNAVAILABLE_REASON_SERVER");
    assert_eq!(settings["settings"]["enabled"], serde_json::Value::Null);
    assert_eq!(
        ctx.rpc("UpdateFederationSettings", Some(&yui), json!({ "enabled": true })).await.unwrap_err(),
        "FEDERATION_UNAVAILABLE"
    );
    for path in
        ["/.well-known/webfinger?resource=acct:yui@localhost:8080", "/ap/actor", &format!("/ap/users/{}", yui.id)]
    {
        assert_eq!(ctx.get(path).await.status, 404, "{path}");
    }
    let post = axum::http::Request::post("/ap/inbox").body(axum::body::Body::from("{}")).unwrap();
    assert_eq!(ctx.send(post).await.status, 404);
}

#[tokio::test]
async fn minors_cannot_turn_it_on() {
    let ctx = start().await;
    let kid = ctx.member("kid").await;
    let born = chrono::Utc::now().date_naive() - chrono::Duration::days(365 * 15);
    sqlx::query("UPDATE users SET birthdate = $2 WHERE id = $1")
        .bind(kid.id)
        .bind(born)
        .execute(&ctx.app.core.db)
        .await
        .unwrap();
    let settings = ctx.rpc("GetFederationSettings", Some(&kid), json!({})).await.unwrap();
    assert_eq!(settings["settings"]["unavailableReason"], "FEDERATION_UNAVAILABLE_REASON_MINOR");
    assert_eq!(
        ctx.rpc("UpdateFederationSettings", Some(&kid), json!({ "enabled": true })).await.unwrap_err(),
        "MINORS_CANNOT_FEDERATE"
    );
    // No birthdate counts as under 18.
    let unknown = ctx.member("unknown").await;
    sqlx::query("UPDATE users SET birthdate = NULL WHERE id = $1")
        .bind(unknown.id)
        .execute(&ctx.app.core.db)
        .await
        .unwrap();
    assert_eq!(
        ctx.rpc("UpdateFederationSettings", Some(&unknown), json!({ "enabled": true })).await.unwrap_err(),
        "MINORS_CANNOT_FEDERATE"
    );
    // Turning it on as an adult, then the birthdate moved under 18 (an admin fix): no longer served.
    let adult = ctx.federating("adult").await;
    assert_eq!(ctx.get(&format!("/ap/users/{}", adult.id)).await.status, 200);
    sqlx::query("UPDATE users SET birthdate = $2 WHERE id = $1")
        .bind(adult.id)
        .bind(born)
        .execute(&ctx.app.core.db)
        .await
        .unwrap();
    assert_eq!(ctx.get(&format!("/ap/users/{}", adult.id)).await.status, 404);
    let settings = ctx.rpc("GetFederationSettings", Some(&adult), json!({})).await.unwrap();
    assert_eq!(settings["settings"]["enabled"], serde_json::Value::Null);
}

#[tokio::test]
async fn turning_it_on_gives_an_address_and_a_key() {
    let ctx = start().await;
    let yui = ctx.member("yui").await;
    assert_eq!(ctx.rpc("GetFederationSettings", None, json!({})).await.unwrap_err(), "SIGN_IN_REQUIRED");
    let settings =
        ctx.rpc("UpdateFederationSettings", Some(&yui), json!({ "enabled": true })).await.unwrap()["settings"].clone();
    assert_eq!(settings["enabled"], true);
    assert_eq!(settings["address"], format!("@{}@localhost:8080", yui.handle));
    assert_eq!(settings["actorUrl"], ctx.actor_url(&yui));
    assert!(settings["keyCreatedAt"].is_string());
    let first = ctx.get(&format!("/ap/users/{}", yui.id)).await.body["publicKey"]["publicKeyPem"].clone();
    assert!(first.as_str().unwrap().starts_with("-----BEGIN PUBLIC KEY-----"));
    // The private key is stored sealed, never as it is.
    let stored: Vec<u8> = sqlx::query_scalar("SELECT private_key FROM federation_accounts WHERE user_id = $1")
        .bind(yui.id)
        .fetch_one(&ctx.app.core.db)
        .await
        .unwrap();
    assert!(!String::from_utf8_lossy(&stored).contains("PRIVATE KEY") && stored.len() > 1000);

    // A new key.
    ctx.rpc("RotateFederationKey", Some(&yui), json!({})).await.unwrap();
    let second = ctx.get(&format!("/ap/users/{}", yui.id)).await.body["publicKey"]["publicKeyPem"].clone();
    assert_ne!(first, second);

    // Off and on again: the same account, no farewell left to send.
    ctx.rpc("UpdateFederationSettings", Some(&yui), json!({ "enabled": false })).await.unwrap();
    assert_eq!(ctx.get(&format!("/ap/users/{}", yui.id)).await.status, 404);
    assert_eq!(ctx.rpc("RotateFederationKey", Some(&yui), json!({})).await.unwrap_err(), "FEDERATION_OFF");
    ctx.rpc("UpdateFederationSettings", Some(&yui), json!({ "enabled": true })).await.unwrap();
    assert_eq!(ctx.get(&format!("/ap/users/{}", yui.id)).await.status, 200);
    assert!(ctx.pending(&yui).await.iter().all(|(_, kind, _)| kind != "delete_actor"));
}

#[tokio::test]
async fn two_requests_at_once_make_one_key() {
    let ctx = start().await;
    let yui = ctx.member("yui").await;
    let calls = (0..5).map(|_| ctx.rpc("UpdateFederationSettings", Some(&yui), json!({ "enabled": true })));
    for result in futures::future::join_all(calls).await {
        assert_eq!(result.unwrap()["settings"]["enabled"], true);
    }
    let keys: i64 = sqlx::query_scalar("SELECT count(*) FROM federation_accounts WHERE user_id = $1")
        .bind(yui.id)
        .fetch_one(&ctx.app.core.db)
        .await
        .unwrap();
    assert_eq!(keys, 1);
}

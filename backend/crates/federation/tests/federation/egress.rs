//! Every request to another server goes through the egress guard.
use serde_json::json;
use tokuly_federation::{FederationConfig, remote::FetchError};

use crate::common::*;

#[tokio::test]
async fn private_and_special_addresses_are_never_fetched() {
    let ctx = start().await;
    for url in [
        "http://10.0.0.1/users/x",
        "http://192.168.1.1/users/x",
        "http://169.254.169.254/latest/meta-data",
        "http://[::ffff:10.0.0.1]/users/x",
        "http://[fd00::1]/users/x",
        "file:///etc/passwd",
        "http://user:pw@127.0.0.1/users/x",
    ] {
        assert!(matches!(ctx.fed.fetch_document(url, None).await, Err(FetchError::Refused(_))), "{url}");
    }
    // This server itself.
    assert!(matches!(ctx.fed.fetch_document(&format!("{HERE}/ap/actor"), None).await, Err(FetchError::Refused(_))));
}

#[tokio::test]
async fn loopback_and_plain_http_only_in_development() {
    let remote = Remote::start().await;
    let ctx = start_with(FederationConfig { enabled: true, ..Default::default() }).await;
    assert!(matches!(ctx.fed.fetch_document(&remote.actor("alice"), None).await, Err(FetchError::Refused(_))));
    let yui = ctx.federating("yui").await;
    // A follow from there: its key is never fetched, nothing is stored.
    let follow = remote.follow("alice", &ctx.actor_url(&yui).await);
    let answer = ctx.send(remote.signed("alice", "/ap/inbox", &follow)).await;
    assert!(answer.status.is_client_error(), "{}", answer.status);
    assert_eq!(ctx.follower_count(&yui).await, 0);
    assert!(remote.received().is_empty());
}

#[tokio::test]
async fn a_key_on_a_private_address_is_not_fetched() {
    let ctx = start().await;
    let remote = Remote::start().await;
    let yui = ctx.federating("yui").await;
    // An activity whose actor and key claim a private address.
    let follow = json!({
        "id": "http://10.1.2.3/follows/1",
        "type": "Follow",
        "actor": "http://10.1.2.3/users/x",
        "object": ctx.actor_url(&yui).await,
    });
    let mut request = remote.signed("alice", "/ap/inbox", &follow);
    let signature = request.headers()["signature"]
        .to_str()
        .unwrap()
        .replace(&remote.key_id("alice"), "http://10.1.2.3/users/x#main-key");
    request.headers_mut().insert("signature", signature.parse().unwrap());
    assert!(ctx.send(request).await.status.is_client_error());
    // An actor here but a key on a private address: refused before any fetch.
    let follow = remote.follow("alice", &ctx.actor_url(&yui).await);
    let mut request = remote.signed("alice", "/ap/inbox", &follow);
    let signature = request.headers()["signature"]
        .to_str()
        .unwrap()
        .replace(&remote.key_id("alice"), "http://10.1.2.3/users/alice#main-key");
    request.headers_mut().insert("signature", signature.parse().unwrap());
    assert_eq!(ctx.send(request).await.status, 401);
    assert_eq!(ctx.follower_count(&yui).await, 0);
}

#[tokio::test]
async fn nobody_can_use_up_the_fetches_of_another_requester() {
    let ctx = start().await;
    let remote = Remote::start().await;
    // A third party makes this server ask for keys that do not exist, as often as it may.
    let mut limited = false;
    for n in 0..70 {
        let url = format!("http://{}/nothing/{n}", remote.host());
        if matches!(ctx.fed.fetch_document(&url, Some("198.51.100.7")).await, Err(FetchError::Limited)) {
            limited = true;
            break;
        }
    }
    assert!(limited, "the third party is limited");
    // The server itself (its own address) still gets its key.
    assert!(ctx.fed.fetch_document(&remote.actor("alice"), Some("198.51.100.8")).await.is_ok());
}

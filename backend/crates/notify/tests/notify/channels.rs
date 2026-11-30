//! FCM against a local stand-in: the access token exchange and the wire format.
//!
//! These prove that the requests match the documented formats; they cannot
//! prove that Google accepts them. The channel has not been run against the
//! real service.
use base64::Engine as _;
use tokuly_notify::push::{
    PushChannel as _, PushMessage, PushOutcome, PushPriority, PushTarget, collapse_id, fcm::Fcm, http_client,
};
use tokuly_proto::notify::PushChannelKind;
use uuid::Uuid;

use crate::common::*;

fn message() -> PushMessage {
    PushMessage {
        notification_id: Some(Uuid::now_v7()),
        kind: "chat.message".into(),
        category: "chat".into(),
        title: "ありす".into(),
        body: "やっほー！".into(),
        image_url: None,
        path: "/chat/42".into(),
        url: "https://tokuly.example/chat/42".into(),
        locale: "ja".into(),
        collapse_key: Some("chat:42".into()),
        badge: 2,
        data: serde_json::json!({ "conversation_id": "42" }),
        priority: PushPriority::High,
        ttl_seconds: 3600,
        sent_at: chrono::Utc::now(),
        call: None,
    }
}

/// The claims of a JWT, after checking its RS256 signature with the test key.
/// Read by hand rather than with a JWT library: `gcp_auth` pads its base64url
/// segments, which RFC 7515 leaves out and JWT libraries refuse.
fn verified_claims(jwt: &str) -> (serde_json::Value, serde_json::Value) {
    use aws_lc_rs::signature::{RSA_PKCS1_2048_8192_SHA256, UnparsedPublicKey};
    let b64 = base64::engine::GeneralPurpose::new(
        &base64::alphabet::URL_SAFE,
        base64::engine::GeneralPurposeConfig::new()
            .with_decode_padding_mode(base64::engine::DecodePaddingMode::Indifferent),
    );
    let (signed, signature) = jwt.rsplit_once('.').expect("three segments");
    let (header, claims) = signed.split_once('.').expect("three segments");
    UnparsedPublicKey::new(&RSA_PKCS1_2048_8192_SHA256, &RSA_KEY.public_key)
        .verify(signed.as_bytes(), &b64.decode(signature).unwrap())
        .expect("signed with the account's key");
    let json = |segment: &str| serde_json::from_slice(&b64.decode(segment).unwrap()).unwrap();
    (json(header), json(claims))
}

fn target(token: &str, apns_sandbox: bool) -> PushTarget {
    PushTarget { token: token.to_owned(), p256dh: None, auth: None, apns_sandbox }
}

fn form_field(body: &[u8], name: &str) -> String {
    url::form_urlencoded::parse(body)
        .find(|(key, _)| key == name)
        .map(|(_, value)| value.into_owned())
        .unwrap_or_else(|| panic!("form field {name}"))
}

// ───────────────────────────── FCM ─────────────────────────────

/// A stand-in for Google: the OAuth token endpoint and `messages:send`.
async fn google(send_response: impl Fn(&Captured) -> (u16, String) + Send + Sync + 'static) -> Stub {
    Stub::start(move |request| match request.path.as_str() {
        "/token" => (
            200,
            serde_json::json!({ "access_token": "ya29.test-token", "expires_in": 3599, "token_type": "Bearer" })
                .to_string(),
        ),
        _ => send_response(request),
    })
    .await
}

fn fcm(stub: &Stub) -> Fcm {
    Fcm::from_service_account(&fcm_service_account(&format!("{}/token", stub.url)), http_client().unwrap())
        .unwrap()
        .with_endpoint(&stub.url)
}

#[tokio::test]
async fn fcm_exchanges_a_signed_assertion_for_an_access_token_and_sends() {
    let stub = google(|_| (200, r#"{"name":"projects/tokuly-test/messages/1"}"#.into())).await;
    let fcm = fcm(&stub);
    assert_eq!(fcm.kind(), PushChannelKind::PUSH_CHANNEL_KIND_FCM);
    let message = message();

    assert_eq!(fcm.send(&target("device-token-1", false), &message).await, PushOutcome::Delivered);

    // 1. The OAuth exchange (RFC 7523): a JWT signed with the service account's key.
    let token_requests = stub.requests_to("/token");
    assert_eq!(token_requests.len(), 1);
    assert!(token_requests[0].header("content-type").starts_with("application/x-www-form-urlencoded"));
    assert_eq!(form_field(&token_requests[0].body, "grant_type"), "urn:ietf:params:oauth:grant-type:jwt-bearer");
    let (header, claims) = verified_claims(&form_field(&token_requests[0].body, "assertion"));
    assert_eq!(header["alg"], "RS256");
    assert_eq!(claims["aud"], format!("{}/token", stub.url));
    assert_eq!(claims["iss"], "push@tokuly-test.iam.gserviceaccount.com");
    assert_eq!(claims["scope"], "https://www.googleapis.com/auth/firebase.messaging");
    let lifetime = claims["exp"].as_i64().unwrap() - claims["iat"].as_i64().unwrap();
    assert!((3000..=3600).contains(&lifetime), "Google caps assertions at an hour: {lifetime}");

    // 2. The send request (HTTP v1).
    let sends = stub.requests_to("/v1/projects/tokuly-test/messages:send");
    assert_eq!(sends.len(), 1);
    assert_eq!(sends[0].header("authorization"), "Bearer ya29.test-token");
    assert_eq!(sends[0].header("content-type"), "application/json");
    let body: serde_json::Value = serde_json::from_slice(&sends[0].body).unwrap();
    let sent = &body["message"];
    assert_eq!(sent["token"], "device-token-1");
    assert_eq!(sent["notification"], serde_json::json!({ "title": "ありす", "body": "やっほー！" }));
    assert_eq!(sent["android"]["collapse_key"], collapse_id("chat:42"));
    assert_eq!(sent["android"]["priority"], "HIGH");
    assert_eq!(sent["android"]["ttl"], "3600s");
    assert_eq!(sent["android"]["notification"]["notification_count"], 2);
    assert_eq!(sent["data"]["path"], "/chat/42");
    assert_eq!(sent["data"]["notification_id"], message.notification_id.unwrap().to_string());

    assert!(sent["android"]["notification"].get("notification_priority").is_none());

    // The access token is reused for the next message: an urgent one, which
    // asks for the highest attention on Android and (through Firebase) iOS.
    let urgent = PushMessage { priority: PushPriority::Urgent, ..message };
    assert_eq!(fcm.send(&target("device-token-2", false), &urgent).await, PushOutcome::Delivered);
    assert_eq!(stub.requests_to("/token").len(), 1);
    let sends = stub.requests_to("/v1/projects/tokuly-test/messages:send");
    assert_eq!(sends.len(), 2);
    let body: serde_json::Value = serde_json::from_slice(&sends[1].body).unwrap();
    let sent = &body["message"];
    assert_eq!(sent["android"]["priority"], "HIGH");
    assert_eq!(sent["android"]["notification"]["notification_priority"], "PRIORITY_MAX");
    assert_eq!(sent["apns"]["payload"]["aps"]["interruption-level"], "time-sensitive");
    assert_eq!(sent["apns"]["headers"]["apns-priority"], "10");
    assert_eq!(sent["data"]["urgent"], "true");
}

#[tokio::test]
async fn fcm_errors_become_outcomes() {
    let error = |status: &str, code: &str| {
        serde_json::json!({ "error": { "status": status, "details": [{ "@type": "type.googleapis.com/google.firebase.fcm.v1.FcmError", "errorCode": code }] } }).to_string()
    };
    let stub = google(move |request| {
        let body: serde_json::Value = serde_json::from_slice(&request.body).unwrap_or_default();
        match body["message"]["token"].as_str().unwrap_or_default() {
            "uninstalled" => (404, error("NOT_FOUND", "UNREGISTERED")),
            "busy" => (503, error("UNAVAILABLE", "UNAVAILABLE")),
            "malformed" => (400, error("INVALID_ARGUMENT", "INVALID_ARGUMENT")),
            _ => (200, "{}".into()),
        }
    })
    .await;
    let fcm = fcm(&stub);
    let message = message();
    assert!(matches!(fcm.send(&target("uninstalled", false), &message).await, PushOutcome::Gone(_)));
    assert!(matches!(fcm.send(&target("busy", false), &message).await, PushOutcome::Retry(_)));
    assert!(matches!(fcm.send(&target("malformed", false), &message).await, PushOutcome::Rejected(_)));
    assert_eq!(fcm.send(&target("fine", false), &message).await, PushOutcome::Delivered);
}

#[tokio::test]
async fn fcm_refetches_the_access_token_after_a_401_and_retries_without_one() {
    // The send endpoint refuses the token once.
    let refused = std::sync::atomic::AtomicBool::new(false);
    let stub = google(move |_| {
        if refused.swap(true, std::sync::atomic::Ordering::SeqCst) {
            (200, "{}".into())
        } else {
            (401, r#"{"error":{"status":"UNAUTHENTICATED"}}"#.into())
        }
    })
    .await;
    let fcm = fcm(&stub);
    assert!(matches!(fcm.send(&target("t", false), &message()).await, PushOutcome::Retry(_)));
    assert_eq!(fcm.send(&target("t", false), &message()).await, PushOutcome::Delivered);
    assert_eq!(stub.requests_to("/token").len(), 2, "the refused token was thrown away");

    // Without an access token nothing is sent. `gcp_auth` does not tell refused
    // credentials from an outage, so both are tried again later.
    let denied = Stub::start(|_| (400, r#"{"error":"invalid_grant"}"#.into())).await;
    let outcome =
        Fcm::from_service_account(&fcm_service_account(&format!("{}/token", denied.url)), http_client().unwrap())
            .unwrap()
            .with_endpoint(&denied.url)
            .send(&target("t", false), &message())
            .await;
    assert!(matches!(outcome, PushOutcome::Retry(_)), "{outcome:?}");
    let down = Stub::start(|_| (503, String::new())).await;
    let outcome =
        Fcm::from_service_account(&fcm_service_account(&format!("{}/token", down.url)), http_client().unwrap())
            .unwrap()
            .with_endpoint(&down.url)
            .send(&target("t", false), &message())
            .await;
    assert!(matches!(outcome, PushOutcome::Retry(_)), "{outcome:?}");
    assert!(
        denied.requests().iter().chain(down.requests().iter()).all(|r| r.path == "/token"),
        "nothing is sent without a token"
    );
}

// APNs: `apns-h2` connects to Apple's two hosts only, so the APNs channel has
// no stand-in; its options, payload and outcomes are unit tests in `push::apns`.

#[tokio::test]
async fn a_dead_host_is_a_retry() {
    let closed = {
        let listener = tokio::net::TcpListener::bind("127.0.0.1:0").await.unwrap();
        format!("http://{}", listener.local_addr().unwrap())
    };
    let fcm = Fcm::from_service_account(&fcm_service_account(&format!("{closed}/token")), http_client().unwrap())
        .unwrap()
        .with_endpoint(&closed);
    assert!(matches!(fcm.send(&target("t", false), &message()).await, PushOutcome::Retry(_)));
}

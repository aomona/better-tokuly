//! Firebase Cloud Messaging through the HTTP v1 API (Android devices).
//!
//! Authentication is OAuth 2.0 with a service account: `gcp_auth` signs the
//! assertion with the account's RSA key, exchanges it for an access token at
//! the account's token endpoint (RFC 7523) and caches it until shortly before
//! it expires. The send itself is one `POST /v1/projects/{project}/messages:send`
//! with that token.
//!
//! Only enabled when `TOKULY_FCM_SERVICE_ACCOUNT_JSON` is set.
use std::sync::Arc;

use async_trait::async_trait;
use gcp_auth::{CustomServiceAccount, TokenProvider as _};
use parking_lot::Mutex;
use serde_json::json;
use tokuly_proto::notify::PushChannelKind;

use super::{
    PushChannel, PushMessage, PushOutcome, PushTarget, Trim, call_signal_name, collapse_id, fit_json, network_failure,
    read_response,
};

const DEFAULT_ENDPOINT: &str = "https://fcm.googleapis.com";
const SCOPE: &str = "https://www.googleapis.com/auth/firebase.messaging";
/// FCM's limit for one message.
const MAX_MESSAGE_BYTES: usize = 4096;

pub struct Fcm {
    http: reqwest::Client,
    project_id: String,
    /// The key file, to start over with a fresh token cache.
    service_account_json: String,
    /// Holds the cached access token.
    account: Mutex<Arc<CustomServiceAccount>>,
    endpoint: String,
}

impl Fcm {
    /// Builds the channel from the content of a service-account JSON file.
    pub fn from_service_account(json: &str, http: reqwest::Client) -> anyhow::Result<Self> {
        let account = service_account(json)?;
        let project_id = account.project_id().unwrap_or_default().to_owned();
        anyhow::ensure!(!project_id.is_empty(), "the FCM service account lacks project_id");
        Ok(Self {
            http,
            project_id,
            service_account_json: json.to_owned(),
            account: Mutex::new(Arc::new(account)),
            endpoint: DEFAULT_ENDPOINT.to_owned(),
        })
    }

    /// Points the channel at another FCM host (a local stand-in under test).
    pub fn with_endpoint(mut self, endpoint: &str) -> Self {
        self.endpoint = endpoint.trim_end_matches('/').to_owned();
        self
    }

    pub fn send_url(&self) -> String {
        format!("{}/v1/projects/{}/messages:send", self.endpoint, self.project_id)
    }

    /// A valid access token, fetched or refreshed when needed. An `Err` is
    /// the outcome to report for the message that needed it.
    async fn access_token(&self) -> Result<Arc<gcp_auth::Token>, PushOutcome> {
        let account = self.account.lock().clone();
        // `gcp_auth` has already retried by the time it gives up, and its
        // error does not tell refused credentials from an outage: the message
        // is retried later either way.
        account.token(&[SCOPE]).await.map_err(|e| PushOutcome::Retry(format!("FCM access token: {e}")))
    }

    /// Drops the cached access token: the next message fetches a new one.
    fn forget_access_token(&self) {
        match service_account(&self.service_account_json) {
            Ok(fresh) => *self.account.lock() = Arc::new(fresh),
            Err(e) => tracing::error!(error = %e, "FCM service account could not be reloaded"),
        }
    }
}

fn service_account(json: &str) -> anyhow::Result<CustomServiceAccount> {
    CustomServiceAccount::from_json(json)
        .map_err(|e| anyhow::anyhow!("TOKULY_FCM_SERVICE_ACCOUNT_JSON is not a usable service-account key file: {e}"))
}

#[async_trait]
impl PushChannel for Fcm {
    fn kind(&self) -> PushChannelKind {
        PushChannelKind::PUSH_CHANNEL_KIND_FCM
    }

    async fn send(&self, target: &PushTarget, message: &PushMessage) -> PushOutcome {
        let access_token = match self.access_token().await {
            Ok(token) => token,
            Err(outcome) => return outcome,
        };
        let body = fit_json(MAX_MESSAGE_BYTES, |trim| request_body(&target.token, message, trim));
        let response = self
            .http
            .post(self.send_url())
            .bearer_auth(access_token.as_str())
            .header("content-type", "application/json")
            .body(body)
            .send()
            .await;
        match response {
            Ok(response) => {
                let (status, detail) = read_response(response).await;
                if status == 401 {
                    // The token was revoked early; the retry fetches a new one.
                    self.forget_access_token();
                }
                classify(status, &detail)
            }
            Err(e) => network_failure(&e),
        }
    }
}

/// The `messages:send` request body for one device.
///
/// It is a notification message (the system tray shows it while the app is in
/// the background) with a `data` block carrying what the app needs to route a
/// tap. `data` values must be strings. A call is a data-only message instead
/// ([`call_body`]).
pub fn request_body(token: &str, message: &PushMessage, trim: Trim) -> serde_json::Value {
    if message.call.is_some() {
        return call_body(token, message, trim);
    }
    let badge = message.badge.max(0);
    let mut data = json!({
        "kind": message.kind,
        "category": message.category,
        "path": message.path,
        "url": message.url,
        "badge": badge.to_string(),
    });
    if let Some(id) = message.notification_id {
        data["notification_id"] = json!(id.to_string());
    }
    if trim.keeps_extra_data() && !message.data.is_null() {
        data["data"] = json!(message.data.to_string());
    }
    if message.priority.is_urgent() {
        data["urgent"] = json!("true");
    }
    let mut notification = json!({ "title": trim.title(&message.title), "body": trim.body(&message.body) });
    if trim.keeps_image()
        && let Some(image) = &message.image_url
    {
        notification["image"] = json!(image);
    }
    let mut android = json!({
        // HIGH is delivered at once, even to a device in Doze.
        "priority": if message.priority.is_high() { "HIGH" } else { "NORMAL" },
        "ttl": format!("{}s", message.ttl_seconds),
        // One Android notification channel per preference category.
        "notification": { "channel_id": message.category, "notification_count": badge },
    });
    // Used when the token belongs to an iOS app that registered through Firebase.
    let mut apns_headers = json!({ "apns-expiration": message.expires_at().to_string() });
    let mut aps = json!({ "badge": badge, "sound": "default" });
    if message.priority.is_urgent() {
        // Heads-up on Android; time-sensitive on iOS, which lets the
        // notification through Focus and the scheduled summary.
        android["notification"]["notification_priority"] = json!("PRIORITY_MAX");
        apns_headers["apns-priority"] = json!("10");
        aps["interruption-level"] = json!("time-sensitive");
    }
    if let Some(key) = &message.collapse_key {
        let id = collapse_id(key);
        android["collapse_key"] = json!(id);
        android["notification"]["tag"] = json!(id);
        apns_headers["apns-collapse-id"] = json!(id);
        aps["thread-id"] = json!(id);
    }
    json!({
        "message": {
            "token": token,
            "notification": notification,
            "data": data,
            "android": android,
            "apns": { "headers": apns_headers, "payload": { "aps": aps } },
        }
    })
}

/// A call ringing or ending: a data-only message, which Android hands to the
/// app's code even while the app is closed (a notification message would go
/// to the tray, and the app could not ring). The app shows the system's call
/// screen, or ends it; for a missed call it posts the notification itself,
/// from `title`, `body` and `channel_id`. A newer message of the same call
/// replaces one still waiting for an offline device: a phone that comes back
/// online after the call ended does not ring.
pub fn call_body(token: &str, message: &PushMessage, trim: Trim) -> serde_json::Value {
    let mut data = json!({
        "kind": message.kind,
        "category": message.category,
        "channel_id": message.category,
        "path": message.path,
        "url": message.url,
        "title": trim.title(&message.title),
        "body": trim.body(&message.body),
        "sent_at": message.sent_at.timestamp().to_string(),
        "urgent": "true",
    });
    if let Some(signal) = message.call {
        data["call"] = json!(call_signal_name(signal));
    }
    if let Some(id) = message.notification_id {
        data["notification_id"] = json!(id.to_string());
    }
    if trim.keeps_extra_data() && !message.data.is_null() {
        data["data"] = json!(message.data.to_string());
    }
    let mut android = json!({ "priority": "HIGH", "ttl": format!("{}s", message.ttl_seconds) });
    if let Some(key) = &message.collapse_key {
        let id = collapse_id(key);
        android["collapse_key"] = json!(id);
        data["tag"] = json!(id);
    }
    json!({ "message": { "token": token, "data": data, "android": android } })
}

/// What an FCM answer means. Errors look like
/// `{"error": {"status": "NOT_FOUND", "details": [{"errorCode": "UNREGISTERED"}]}}`.
pub fn classify(status: u16, body: &str) -> PushOutcome {
    if status == 200 {
        return PushOutcome::Delivered;
    }
    let error: serde_json::Value = serde_json::from_str(body).unwrap_or_default();
    let error_code = error
        .pointer("/error/details")
        .and_then(|d| d.as_array())
        .and_then(|details| details.iter().find_map(|d| d.get("errorCode").and_then(|c| c.as_str())))
        .or_else(|| error.pointer("/error/status").and_then(|s| s.as_str()))
        .unwrap_or_default();
    let detail = format!("FCM answered {status} {error_code}");
    match error_code {
        // The app was uninstalled, or the token expired or belongs to another sender.
        "UNREGISTERED" | "SENDER_ID_MISMATCH" => PushOutcome::Gone(detail),
        "QUOTA_EXCEEDED" | "UNAVAILABLE" | "INTERNAL" => PushOutcome::Retry(detail),
        // A malformed message or broken APNs credentials on the Firebase project.
        "INVALID_ARGUMENT" | "THIRD_PARTY_AUTH_ERROR" => PushOutcome::Rejected(detail),
        _ => match status {
            404 => PushOutcome::Gone(detail),
            // 401: our access token was not accepted; a fresh one is fetched.
            401 | 429 | 500..=599 => PushOutcome::Retry(detail),
            _ => PushOutcome::Rejected(detail),
        },
    }
}

#[cfg(test)]
mod tests {
    use tokuly_core::prelude::Uuid;

    use super::*;
    use crate::push::{PushPriority, sample_message};

    #[test]
    fn bad_credentials_are_reported_at_startup() {
        assert!(Fcm::from_service_account("not json", reqwest::Client::new()).is_err());
        let no_key = json!({
            "project_id": "p", "client_email": "e", "private_key": "nope", "token_uri": "https://oauth2.googleapis.com/token"
        })
        .to_string();
        assert!(Fcm::from_service_account(&no_key, reqwest::Client::new()).is_err());
    }

    #[test]
    fn request_body_follows_the_v1_message_format() {
        let message = sample_message();
        let body = request_body("device-token", &message, Trim::NONE);
        let m = &body["message"];
        assert_eq!(m["token"], "device-token");
        assert_eq!(
            m["notification"],
            json!({ "title": "ありす", "body": "やっほー！", "image": "https://cdn.example/a.webp" })
        );
        let collapse = collapse_id("chat:42");
        assert_eq!(m["android"]["collapse_key"], collapse);
        assert_eq!(m["android"]["priority"], "HIGH");
        assert_eq!(m["android"]["ttl"], "3600s");
        assert_eq!(
            m["android"]["notification"],
            json!({ "channel_id": "chat", "notification_count": 3, "tag": collapse })
        );
        assert_eq!(m["apns"]["headers"]["apns-collapse-id"], collapse);
        assert_eq!(m["apns"]["headers"]["apns-expiration"], "1800003600");
        assert_eq!(m["apns"]["payload"]["aps"]["badge"], 3);
        let data = m["data"].as_object().unwrap();
        assert!(data.values().all(|v| v.is_string()), "FCM data values must be strings");
        assert_eq!(data["path"], "/chat/42");
        assert_eq!(data["url"], "https://tokuly.example/chat/42");
        assert_eq!(data["badge"], "3");
        assert_eq!(data["notification_id"], Uuid::nil().to_string());
        assert_eq!(
            serde_json::from_str::<serde_json::Value>(data["data"].as_str().unwrap()).unwrap(),
            json!({ "conversation_id": "42" })
        );
    }

    #[test]
    fn request_body_without_collapse_key_or_extras() {
        let mut message = sample_message();
        message.collapse_key = None;
        message.image_url = None;
        message.data = serde_json::Value::Null;
        message.notification_id = None;
        message.priority = PushPriority::Normal;
        let body = request_body("t", &message, Trim::NONE);
        let m = &body["message"];
        assert!(m["android"].get("collapse_key").is_none());
        assert_eq!(m["android"]["priority"], "NORMAL");
        assert!(m["notification"].get("image").is_none());
        assert!(m["data"].get("data").is_none() && m["data"].get("notification_id").is_none());
    }

    #[test]
    fn urgent_messages_ask_for_the_highest_attention_on_both_platforms() {
        let mut message = sample_message();
        let high = request_body("t", &message, Trim::NONE);
        let m = &high["message"];
        assert_eq!(m["android"]["priority"], "HIGH");
        assert!(m["android"]["notification"].get("notification_priority").is_none());
        assert!(m["apns"]["payload"]["aps"].get("interruption-level").is_none());
        assert!(m["data"].get("urgent").is_none());

        message.priority = PushPriority::Urgent;
        let urgent = request_body("t", &message, Trim::NONE);
        let m = &urgent["message"];
        assert_eq!(m["android"]["priority"], "HIGH");
        assert_eq!(m["android"]["notification"]["notification_priority"], "PRIORITY_MAX");
        assert_eq!(m["apns"]["headers"]["apns-priority"], "10");
        assert_eq!(m["apns"]["payload"]["aps"]["interruption-level"], "time-sensitive");
        assert_eq!(m["data"]["urgent"], "true");
    }

    #[test]
    fn calls_are_data_only_so_the_app_can_ring() {
        use tokuly_core::outbound::CallSignal;
        let ring = PushMessage { call: Some(CallSignal::Ring), ..sample_message() };
        let body = request_body("token-1", &ring, Trim::NONE);
        let message = &body["message"];
        assert!(message.get("notification").is_none(), "a notification message would go to the tray");
        assert!(message.get("apns").is_none());
        assert_eq!(message["android"]["priority"], "HIGH");
        assert_eq!(message["android"]["collapse_key"], collapse_id("chat:42"));
        assert!(message["android"].get("notification").is_none());
        let data = &message["data"];
        assert_eq!(data["call"], "ring");
        assert_eq!((data["title"].as_str(), data["body"].as_str()), (Some("ありす"), Some("やっほー！")));
        assert_eq!(data["channel_id"], "chat");
        assert_eq!(data["tag"], collapse_id("chat:42"));
        assert_eq!(data["sent_at"], "1800000000");
        assert_eq!(data["data"], json!({ "conversation_id": "42" }).to_string());
        assert!(data.as_object().unwrap().values().all(|value| value.is_string()), "FCM data values are strings");

        let missed = PushMessage { call: Some(CallSignal::Missed), ..sample_message() };
        assert_eq!(request_body("token-1", &missed, Trim::NONE)["message"]["data"]["call"], "missed");
    }

    #[test]
    fn oversized_messages_are_trimmed_to_the_limit() {
        let mut message = sample_message();
        message.data = json!({ "blob": "x".repeat(6000) });
        let bytes = fit_json(MAX_MESSAGE_BYTES, |trim| request_body("t", &message, trim));
        assert!(bytes.len() <= MAX_MESSAGE_BYTES);
        let body: serde_json::Value = serde_json::from_slice(&bytes).unwrap();
        assert!(body["message"]["data"].get("data").is_none());
        assert_eq!(body["message"]["notification"]["body"], "やっほー！");
    }

    #[test]
    fn responses_map_to_outcomes() {
        let error = |status: &str, code: &str| {
            json!({ "error": { "code": 0, "status": status, "details": [{ "@type": "type.googleapis.com/google.firebase.fcm.v1.FcmError", "errorCode": code }] } }).to_string()
        };
        assert_eq!(classify(200, r#"{"name":"projects/p/messages/1"}"#), PushOutcome::Delivered);
        assert!(matches!(classify(404, &error("NOT_FOUND", "UNREGISTERED")), PushOutcome::Gone(_)));
        assert!(matches!(classify(403, &error("PERMISSION_DENIED", "SENDER_ID_MISMATCH")), PushOutcome::Gone(_)));
        assert!(matches!(classify(429, &error("RESOURCE_EXHAUSTED", "QUOTA_EXCEEDED")), PushOutcome::Retry(_)));
        assert!(matches!(classify(503, &error("UNAVAILABLE", "UNAVAILABLE")), PushOutcome::Retry(_)));
        assert!(matches!(classify(500, "<html>oops</html>"), PushOutcome::Retry(_)));
        assert!(
            matches!(classify(401, r#"{"error":{"status":"UNAUTHENTICATED"}}"#), PushOutcome::Retry(_)),
            "a fresh access token is fetched"
        );
        assert!(matches!(classify(400, &error("INVALID_ARGUMENT", "INVALID_ARGUMENT")), PushOutcome::Rejected(_)));
        assert!(matches!(classify(401, &error("UNAUTHENTICATED", "THIRD_PARTY_AUTH_ERROR")), PushOutcome::Rejected(_)));
        assert!(matches!(classify(403, r#"{"error":{"status":"PERMISSION_DENIED"}}"#), PushOutcome::Rejected(_)));
    }
}

//! Apple Push Notification service (iOS devices), token-based authentication.
//!
//! One HTTP/2 request per notification: `POST /3/device/{token}` with the
//! notification as JSON and its delivery options as `apns-*` headers, signed
//! with a provider token (an ES256 JWT from the team's `.p8` key). The
//! connection, the provider token and its renewal are `apns-h2`'s; what is
//! ours is the payload, the options and what an answer means.
//!
//! Only enabled when `TOKULY_APNS_KEY_P8`, `_KEY_ID`, `_TEAM_ID` and `_TOPIC`
//! are set.
use std::time::{Duration, Instant};

use apns_h2::{
    Client, ClientConfig, CollapseId, Endpoint, ErrorReason, NotificationOptions, Priority, PushType,
    request::payload::PayloadLike,
};
use async_trait::async_trait;
use parking_lot::Mutex;
use serde::Serialize;
use serde_json::json;
use tokuly_proto::notify::PushChannelKind;

use super::{PushChannel, PushMessage, PushOutcome, PushTarget, Trim, call_signal_name, collapse_id, fit_value};

/// APNs' limit for a notification payload.
const MAX_PAYLOAD_BYTES: usize = 4096;
/// Apple refuses provider tokens renewed more often than this
/// (`TooManyProviderTokenUpdates`).
const MIN_TOKEN_RENEWAL: Duration = Duration::from_secs(20 * 60);

/// What a provider token is made from. Kept so that a connection can be
/// replaced by one with a freshly signed token.
struct Credentials {
    /// PKCS#8 PEM.
    key_p8: String,
    key_id: String,
    team_id: String,
}

impl Credentials {
    fn client(&self, endpoint: Endpoint) -> anyhow::Result<Client> {
        Client::token(self.key_p8.as_bytes(), &self.key_id, &self.team_id, ClientConfig::new(endpoint))
            .map_err(|e| anyhow::anyhow!("TOKULY_APNS_KEY_P8 is not a PKCS#8 EC private key in PEM form: {e}"))
    }
}

/// A client and when its provider token was signed (when it was made).
struct Connection {
    client: Client,
    signed_at: Instant,
}

impl Connection {
    fn new(client: Client) -> Mutex<Self> {
        Mutex::new(Self { client, signed_at: Instant::now() })
    }
}

pub struct Apns {
    credentials: Credentials,
    /// The app's bundle ID; `<bundle ID>.voip` for VoIP pushes.
    topic: String,
    /// Sends VoIP pushes (PushKit) to VoIP tokens rather than alerts.
    voip: bool,
    production: Mutex<Connection>,
    /// Tokens issued to development builds only exist in the sandbox environment.
    sandbox: Mutex<Connection>,
}

impl Apns {
    /// `key_p8` is the content of the `.p8` file (PKCS#8 PEM). Environment
    /// variables often carry it on one line, so literal `\n` is accepted.
    pub fn new(key_p8: &str, key_id: &str, team_id: &str, topic: &str) -> anyhow::Result<Self> {
        Self::build(key_p8, key_id, team_id, topic.trim().to_owned(), false)
    }

    /// The VoIP channel of the same app: ringing calls to PushKit tokens.
    pub fn voip(key_p8: &str, key_id: &str, team_id: &str, topic: &str) -> anyhow::Result<Self> {
        Self::build(key_p8, key_id, team_id, format!("{}.voip", topic.trim()), true)
    }

    fn build(key_p8: &str, key_id: &str, team_id: &str, topic: String, voip: bool) -> anyhow::Result<Self> {
        let credentials = Credentials {
            key_p8: key_p8.trim().replace("\\n", "\n"),
            key_id: key_id.trim().to_owned(),
            team_id: team_id.trim().to_owned(),
        };
        Ok(Self {
            production: Connection::new(credentials.client(Endpoint::Production)?),
            sandbox: Connection::new(credentials.client(Endpoint::Sandbox)?),
            credentials,
            topic,
            voip,
        })
    }

    fn connection(&self, target: &PushTarget) -> (&Mutex<Connection>, Endpoint) {
        if target.apns_sandbox { (&self.sandbox, Endpoint::Sandbox) } else { (&self.production, Endpoint::Production) }
    }

    /// The delivery options: the `apns-*` request headers.
    pub fn options<'a>(&'a self, message: &PushMessage, collapse: Option<&'a str>) -> NotificationOptions<'a> {
        if self.voip {
            return NotificationOptions {
                apns_topic: Some(&self.topic),
                apns_push_type: Some(PushType::Voip),
                apns_priority: Some(Priority::High),
                // Now or never: a call that rings late has ended.
                apns_expiration: Some(0),
                ..Default::default()
            };
        }
        NotificationOptions {
            apns_topic: Some(&self.topic),
            apns_push_type: Some(PushType::Alert),
            // High delivers immediately; normal lets the device pick a power-friendly moment.
            apns_priority: Some(if message.priority.is_high() { Priority::High } else { Priority::Normal }),
            apns_expiration: Some(message.expires_at().max(0) as u64),
            apns_collapse_id: collapse.and_then(|id| CollapseId::new(id).ok()),
            ..Default::default()
        }
    }
}

/// One request: the device, its options and the payload.
#[derive(Debug, Serialize)]
#[serde(transparent)]
pub struct Notification<'a> {
    payload: serde_json::Value,
    #[serde(skip)]
    device_token: &'a str,
    #[serde(skip)]
    options: NotificationOptions<'a>,
}

impl PayloadLike for Notification<'_> {
    fn get_device_token(&self) -> &str {
        self.device_token
    }

    fn get_options(&self) -> &NotificationOptions<'_> {
        &self.options
    }
}

#[async_trait]
impl PushChannel for Apns {
    fn kind(&self) -> PushChannelKind {
        if self.voip { PushChannelKind::PUSH_CHANNEL_KIND_APNS_VOIP } else { PushChannelKind::PUSH_CHANNEL_KIND_APNS }
    }

    async fn send(&self, target: &PushTarget, message: &PushMessage) -> PushOutcome {
        let collapse = message.collapse_key.as_deref().map(collapse_id);
        let build = if self.voip { voip_payload } else { payload };
        let notification = Notification {
            payload: fit_value(MAX_PAYLOAD_BYTES, |trim| build(message, trim)),
            device_token: &target.token,
            options: self.options(message, collapse.as_deref()),
        };
        let (connection, endpoint) = self.connection(target);
        let client = connection.lock().client.clone();
        let result = client.send(notification).await;
        if stale_provider_token(&result) {
            // `apns-h2` renews its token on a timer; one Apple calls stale
            // (a clock that drifted, say) is replaced, so the retry goes out
            // with a freshly signed one. Once per connection and
            // [`MIN_TOKEN_RENEWAL`]: the other messages that failed alongside
            // use the replacement, and Apple refuses more frequent renewals.
            let mut current = connection.lock();
            if renewal_due(current.signed_at, Instant::now()) {
                match self.credentials.client(endpoint) {
                    Ok(fresh) => *current = Connection { client: fresh, signed_at: Instant::now() },
                    Err(e) => tracing::error!(error = %e, "APNs connection could not be renewed"),
                }
            }
        }
        outcome(&result)
    }
}

/// The notification payload: the `aps` dictionary iOS understands plus our
/// own keys for routing a tap.
pub fn payload(message: &PushMessage, trim: Trim) -> serde_json::Value {
    // Notifications of one conversation (or category) stack together.
    let thread = message.collapse_key.as_deref().map(collapse_id).unwrap_or_else(|| message.category.clone());
    let mut aps = json!({
        "alert": { "title": trim.title(&message.title), "body": trim.body(&message.body) },
        "badge": message.badge.max(0),
        "sound": "default",
        "thread-id": thread,
    });
    let mut payload = json!({
        "kind": message.kind,
        "category": message.category,
        "path": message.path,
        "url": message.url,
    });
    if let Some(id) = message.notification_id {
        payload["notification_id"] = json!(id);
    }
    if trim.keeps_image()
        && let Some(image) = &message.image_url
    {
        payload["image_url"] = json!(image);
        // Lets the app's notification service extension download and attach it.
        aps["mutable-content"] = json!(1);
    }
    if trim.keeps_extra_data() && !message.data.is_null() {
        payload["data"] = message.data.clone();
    }
    if message.priority.is_urgent() {
        // Time-sensitive notifications are shown immediately even when a
        // Focus is on or the user gets a scheduled summary.
        aps["interruption-level"] = json!("time-sensitive");
        payload["urgent"] = json!(true);
    }
    payload["aps"] = aps;
    payload
}

/// A VoIP push: no `aps` dictionary (iOS shows nothing for it), only what
/// the app reports to CallKit.
pub fn voip_payload(message: &PushMessage, trim: Trim) -> serde_json::Value {
    let mut payload = json!({
        "kind": message.kind,
        "category": message.category,
        "path": message.path,
        "url": message.url,
        "title": trim.title(&message.title),
        "body": trim.body(&message.body),
        "sent_at": message.sent_at.timestamp(),
    });
    if let Some(signal) = message.call {
        payload["call"] = json!(call_signal_name(signal));
    }
    if trim.keeps_extra_data() && !message.data.is_null() {
        payload["data"] = message.data.clone();
    }
    payload
}

/// What `apns-h2` reports for a request.
pub fn outcome(result: &Result<apns_h2::Response, apns_h2::Error>) -> PushOutcome {
    use apns_h2::Error;
    match result {
        Ok(_) => PushOutcome::Delivered,
        Err(Error::ResponseError(response)) => {
            classify(response.code, response.error.as_ref().map(|error| &error.reason))
        }
        // Deliberately not the error's text: device tokens stay out of logs.
        Err(Error::RequestTimeout(_)) => PushOutcome::Retry("network: timeout".into()),
        Err(Error::ConnectionError(_) | Error::ClientError(_)) => PushOutcome::Retry("network: request failed".into()),
        Err(e) => PushOutcome::Rejected(format!("APNs request could not be made: {e}")),
    }
}

/// Whether a connection whose token was signed at `signed_at` may be given a new one.
fn renewal_due(signed_at: Instant, now: Instant) -> bool {
    now.saturating_duration_since(signed_at) >= MIN_TOKEN_RENEWAL
}

fn stale_provider_token(result: &Result<apns_h2::Response, apns_h2::Error>) -> bool {
    matches!(
        result,
        Err(apns_h2::Error::ResponseError(apns_h2::Response {
            error: Some(apns_h2::ErrorBody { reason: ErrorReason::ExpiredProviderToken, .. }),
            ..
        }))
    )
}

/// What an APNs answer means: its status and the `reason` of its body.
pub fn classify(status: u16, reason: Option<&ErrorReason>) -> PushOutcome {
    let detail = format!("APNs answered {status} {}", reason.map(|r| format!("{r:?}")).unwrap_or_default());
    match (status, reason) {
        // The app was removed, or the token is not one of this app's
        // (wrong environment, another bundle).
        (410, _)
        | (_, Some(ErrorReason::Unregistered | ErrorReason::BadDeviceToken | ErrorReason::DeviceTokenNotForTopic)) => {
            PushOutcome::Gone(detail)
        }
        (_, Some(ErrorReason::ExpiredProviderToken)) | (429, _) | (500..=599, _) => PushOutcome::Retry(detail),
        _ => PushOutcome::Rejected(detail),
    }
}

#[cfg(test)]
mod tests {
    use tokuly_core::prelude::Uuid;

    use super::*;
    use crate::push::{PushPriority, fit_json, sample_message};

    #[test]
    fn payload_has_the_aps_dictionary_and_routing_keys() {
        let message = sample_message();
        let value = payload(&message, Trim::NONE);
        assert_eq!(value["aps"]["alert"], json!({ "title": "ありす", "body": "やっほー！" }));
        assert_eq!(value["aps"]["badge"], 3);
        assert_eq!(value["aps"]["sound"], "default");
        assert_eq!(value["aps"]["thread-id"], collapse_id("chat:42"));
        assert_eq!(value["aps"]["mutable-content"], 1);
        assert_eq!(value["image_url"], "https://cdn.example/a.webp");
        assert_eq!(value["kind"], "chat.message");
        assert_eq!(value["path"], "/chat/42");
        assert_eq!(value["url"], "https://tokuly.example/chat/42");
        assert_eq!(value["notification_id"], Uuid::nil().to_string());
        assert_eq!(value["data"], json!({ "conversation_id": "42" }));
    }

    #[test]
    fn payload_without_image_or_collapse_key() {
        let mut message = sample_message();
        message.image_url = None;
        message.collapse_key = None;
        message.badge = -4;
        let value = payload(&message, Trim::NONE);
        assert!(value["aps"].get("mutable-content").is_none());
        assert_eq!(value["aps"]["thread-id"], "chat", "falls back to the category");
        assert_eq!(value["aps"]["badge"], 0);
    }

    #[test]
    fn urgent_notifications_are_time_sensitive() {
        let mut message = sample_message();
        let value = payload(&message, Trim::NONE);
        assert!(value["aps"].get("interruption-level").is_none());
        assert!(value.get("urgent").is_none());

        message.priority = PushPriority::Urgent;
        let value = payload(&message, Trim::NONE);
        assert_eq!(value["aps"]["interruption-level"], "time-sensitive");
        assert_eq!(value["urgent"], true);
    }

    #[test]
    fn oversized_payloads_are_trimmed_to_the_limit() {
        let mut message = sample_message();
        message.data = json!({ "blob": "x".repeat(6000) });
        message.body = "あ".repeat(3000);
        let bytes = fit_json(MAX_PAYLOAD_BYTES, |trim| payload(&message, trim));
        assert!(bytes.len() <= MAX_PAYLOAD_BYTES);
        let value: serde_json::Value = serde_json::from_slice(&bytes).unwrap();
        assert!(value.get("data").is_none());
        assert_eq!(value["aps"]["alert"]["title"], "ありす");
    }

    /// What `apns-h2` hands back for an APNs answer with this status and body.
    fn answer(status: u16, body: &str) -> Result<apns_h2::Response, apns_h2::Error> {
        let response = apns_h2::Response {
            error: serde_json::from_str(body).ok(),
            apns_id: None,
            apns_unique_id: None,
            code: status,
        };
        if status == 200 { Ok(response) } else { Err(apns_h2::Error::ResponseError(response)) }
    }

    #[test]
    fn responses_map_to_outcomes() {
        let reason = |r: &str| json!({ "reason": r, "timestamp": 1_800_000_000_000_u64 }).to_string();
        let outcome_of = |status, body: &str| outcome(&answer(status, body));
        assert_eq!(outcome_of(200, ""), PushOutcome::Delivered);
        assert!(matches!(outcome_of(410, &reason("Unregistered")), PushOutcome::Gone(_)));
        assert!(matches!(outcome_of(410, &reason("ExpiredToken")), PushOutcome::Gone(_)));
        assert!(matches!(outcome_of(400, &reason("BadDeviceToken")), PushOutcome::Gone(_)));
        assert!(matches!(outcome_of(400, &reason("DeviceTokenNotForTopic")), PushOutcome::Gone(_)));
        assert!(matches!(outcome_of(403, &reason("ExpiredProviderToken")), PushOutcome::Retry(_)));
        assert!(matches!(outcome_of(429, &reason("TooManyRequests")), PushOutcome::Retry(_)));
        assert!(matches!(outcome_of(503, &reason("ServiceUnavailable")), PushOutcome::Retry(_)));
        assert!(matches!(outcome_of(500, "<html>oops</html>"), PushOutcome::Retry(_)));
        assert!(matches!(outcome_of(403, &reason("InvalidProviderToken")), PushOutcome::Rejected(_)));
        assert!(matches!(outcome_of(413, &reason("PayloadTooLarge")), PushOutcome::Rejected(_)));
        assert!(matches!(outcome_of(400, &reason("BadTopic")), PushOutcome::Rejected(_)));
        assert!(matches!(outcome_of(400, &reason("SomethingAppleAddsLater")), PushOutcome::Rejected(_)));
        assert!(matches!(outcome_of(400, "not json"), PushOutcome::Rejected(_)));
        assert!(matches!(outcome(&Err(apns_h2::Error::RequestTimeout(20))), PushOutcome::Retry(_)));
    }

    #[test]
    fn only_a_stale_provider_token_renews_the_connection() {
        let reason = |r: &str| json!({ "reason": r }).to_string();
        assert!(stale_provider_token(&answer(403, &reason("ExpiredProviderToken"))));
        assert!(!stale_provider_token(&answer(403, &reason("InvalidProviderToken"))), "a new token would not help");
        assert!(!stale_provider_token(&answer(410, &reason("Unregistered"))));
        assert!(!stale_provider_token(&answer(200, "")));
        // At most once in Apple's renewal interval, however many messages failed together.
        let signed = Instant::now();
        assert!(!renewal_due(signed, signed + Duration::from_secs(60)));
        assert!(renewal_due(signed, signed + MIN_TOKEN_RENEWAL));
    }

    #[test]
    fn options_carry_the_delivery_headers() {
        let apns = Apns::new(&test_key(), "KEYID", "TEAMID", " app.tokuly ").unwrap();
        let message = sample_message();
        let collapse = collapse_id("chat:42");
        let options = apns.options(&message, Some(&collapse));
        assert_eq!(options.apns_topic, Some("app.tokuly"));
        assert!(matches!(options.apns_push_type, Some(PushType::Alert)));
        assert!(matches!(options.apns_priority, Some(Priority::High)), "chat wakes the device");
        assert_eq!(options.apns_expiration, Some(1_800_003_600));
        assert_eq!(options.apns_collapse_id.map(|id| id.value), Some(collapse.as_str()));

        let relaxed = PushMessage { priority: PushPriority::Normal, ..sample_message() };
        let options = apns.options(&relaxed, None);
        assert!(matches!(options.apns_priority, Some(Priority::Normal)));
        assert!(options.apns_collapse_id.is_none());
    }

    #[test]
    fn voip_pushes_ring_now_or_never_without_an_alert() {
        use tokuly_core::outbound::CallSignal;
        let voip = Apns::voip(&test_key(), "KEYID", "TEAMID", " app.tokuly ").unwrap();
        assert_eq!(voip.kind(), PushChannelKind::PUSH_CHANNEL_KIND_APNS_VOIP);
        let ring = PushMessage { call: Some(CallSignal::Ring), ..sample_message() };
        let options = voip.options(&ring, None);
        assert_eq!(options.apns_topic, Some("app.tokuly.voip"));
        assert!(matches!(options.apns_push_type, Some(PushType::Voip)));
        assert!(matches!(options.apns_priority, Some(Priority::High)));
        assert_eq!(options.apns_expiration, Some(0));

        let payload = voip_payload(&ring, Trim::NONE);
        assert!(payload.get("aps").is_none(), "iOS shows nothing for a VoIP push; CallKit does");
        assert_eq!(payload["call"], "ring");
        assert_eq!(payload["title"], "ありす");
        assert_eq!(payload["data"], json!({ "conversation_id": "42" }));
        assert_eq!(payload["sent_at"], 1_800_000_000);
    }

    #[test]
    fn the_request_body_is_the_fitted_payload() {
        let mut message = sample_message();
        message.data = json!({ "blob": "x".repeat(6000) });
        let notification = Notification {
            payload: fit_value(MAX_PAYLOAD_BYTES, |trim| payload(&message, trim)),
            device_token: "ab",
            options: NotificationOptions::default(),
        };
        let body = notification.to_json_string().unwrap();
        assert!(body.len() <= MAX_PAYLOAD_BYTES);
        let value: serde_json::Value = serde_json::from_str(&body).unwrap();
        assert_eq!(value["aps"]["alert"]["title"], "ありす");
        assert!(value.get("data").is_none(), "the extra data went first");
    }

    #[test]
    fn a_key_that_is_not_pem_is_reported_at_startup() {
        assert!(Apns::new("garbage", "KEYID", "TEAMID", "app.tokuly").is_err());
        // As it would sit in an env file: on one line.
        assert!(Apns::new(&test_key().replace('\n', "\\n"), "KEYID", "TEAMID", "app.tokuly").is_ok());
    }

    /// A throwaway `.p8` key.
    fn test_key() -> String {
        use aws_lc_rs::{
            rand::SystemRandom,
            signature::{ECDSA_P256_SHA256_FIXED_SIGNING, EcdsaKeyPair},
        };
        let pkcs8 = EcdsaKeyPair::generate_pkcs8(&ECDSA_P256_SHA256_FIXED_SIGNING, &SystemRandom::new()).unwrap();
        let body = base64::Engine::encode(&base64::engine::general_purpose::STANDARD, pkcs8.as_ref());
        let lines: Vec<&str> = body.as_bytes().chunks(64).map(|line| std::str::from_utf8(line).unwrap()).collect();
        format!("-----BEGIN PRIVATE KEY-----\n{}\n-----END PRIVATE KEY-----\n", lines.join("\n"))
    }
}

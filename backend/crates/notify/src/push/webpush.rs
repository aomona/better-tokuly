//! Web Push (RFC 8030): notifications for browsers.
//!
//! A browser subscription is an endpoint URL at the browser vendor's push
//! service plus two keys. `sad-web-push` encrypts the message for those keys
//! (RFC 8291) and builds the request with a VAPID token ([`super::vapid`]);
//! what is ours is the payload, which endpoints are acceptable, sending it
//! through the guarded client and what the answer means.
//!
//! The endpoint comes from the client, and this server makes requests to it,
//! so [`EndpointPolicy`] decides which URLs are acceptable — when a device is
//! registered and again every time one is used.
use std::sync::Arc;

use async_trait::async_trait;
use sad_web_push::{
    ContentEncoding, SubscriptionInfo, Urgency, VapidSignature, WebPushError, WebPushMessageBuilder, request_builder,
};
use serde_json::json;
use tokuly_core::{egress, keys::b64url};
use tokuly_proto::notify::PushChannelKind;

use super::{
    PushChannel, PushMessage, PushOutcome, PushTarget, Trim, collapse_id, fit_json, network_failure, read_response,
    truncate_chars, vapid::Vapid,
};
use crate::config::NotifyConfig;

const MAX_ENDPOINT_LEN: usize = 2048;

/// Largest plaintext that fits the 4096-byte body push services accept.
pub const MAX_PLAINTEXT_LEN: usize = ContentEncoding::Aes128Gcm.max_payload_size();

/// The subscription's `auth` secret is 16 bytes (RFC 8291 section 3.2).
pub const AUTH_SECRET_LEN: usize = 16;

/// The subscription as `sad-web-push` takes it.
fn subscription(endpoint: &str, p256dh: &[u8], auth: &[u8]) -> SubscriptionInfo {
    SubscriptionInfo::new(endpoint.to_owned(), b64url(p256dh), b64url(auth))
}

/// Whether a message can be encrypted for these keys: `p256dh` a P-256
/// point, `auth` 16 bytes.
pub fn keys_usable(p256dh: &[u8], auth: &[u8]) -> bool {
    let subscription = subscription("https://push.example/", p256dh, auth);
    let mut builder = WebPushMessageBuilder::new(&subscription);
    builder.set_payload(ContentEncoding::Aes128Gcm, b"{}");
    builder.build().is_ok()
}

#[derive(Debug, Clone, Copy, PartialEq, Eq)]
pub enum EndpointError {
    /// Not a URL we could ever send to.
    Invalid,
    /// A well-formed URL that does not belong to an allowed push service.
    NotAllowed,
}

/// Which Web Push endpoints the server is willing to send requests to.
#[derive(Debug, Clone)]
pub struct EndpointPolicy {
    /// Development and tests: `http://` and any host are fine.
    allow_insecure: bool,
    /// `*` was configured: any public-looking https host.
    allow_any_host: bool,
    /// Lowercase host names; subdomains match too.
    allowed_hosts: Vec<String>,
}

impl EndpointPolicy {
    pub fn from_config(cfg: &NotifyConfig) -> Self {
        let hosts: Vec<String> = cfg
            .webpush_allowed_hosts
            .split(',')
            .map(|h| h.trim().trim_start_matches("*.").trim_matches('.').to_ascii_lowercase())
            .filter(|h| !h.is_empty())
            .collect();
        Self {
            allow_insecure: cfg.webpush_allow_insecure,
            allow_any_host: hosts.iter().any(|h| h == "*"),
            allowed_hosts: hosts.into_iter().filter(|h| h != "*").collect(),
        }
    }

    /// Parses and vets a subscription endpoint.
    pub fn check(&self, endpoint: &str) -> Result<url::Url, EndpointError> {
        if endpoint.len() > MAX_ENDPOINT_LEN {
            return Err(EndpointError::Invalid);
        }
        let url = url::Url::parse(endpoint).map_err(|_| EndpointError::Invalid)?;
        let has_credentials = !url.username().is_empty() || url.password().is_some();
        if has_credentials || url.host().is_none() {
            return Err(EndpointError::Invalid);
        }
        match url.scheme() {
            "https" => {}
            "http" if self.allow_insecure => {}
            "http" => return Err(EndpointError::NotAllowed),
            _ => return Err(EndpointError::Invalid),
        }
        if self.allow_insecure {
            return Ok(url);
        }
        // Push services live on the default port of a named host. IP literals
        // and single-label names are how requests get aimed at internal services.
        let Some(url::Host::Domain(host)) = url.host() else {
            return Err(EndpointError::NotAllowed);
        };
        let host = host.trim_end_matches('.').to_ascii_lowercase();
        if url.port().is_some() {
            return Err(EndpointError::NotAllowed);
        }
        let allowed = if self.allow_any_host {
            looks_public(&host)
        } else {
            self.allowed_hosts.iter().any(|allowed| host == *allowed || host.ends_with(&format!(".{allowed}")))
        };
        if allowed { Ok(url) } else { Err(EndpointError::NotAllowed) }
    }
}

/// A multi-label name outside the special-use zones that only resolve inside
/// a network.
fn looks_public(host: &str) -> bool {
    const INTERNAL_SUFFIXES: &[&str] =
        &["localhost", "local", "internal", "lan", "home", "corp", "intranet", "test", "invalid", "example"];
    match host.rsplit_once('.') {
        Some((_, tld)) => !INTERNAL_SUFFIXES.contains(&tld),
        None => false,
    }
}

pub struct WebPush {
    http: reqwest::Client,
    vapid: Arc<Vapid>,
    policy: EndpointPolicy,
}

impl WebPush {
    pub fn new(http: reqwest::Client, vapid: Arc<Vapid>, policy: EndpointPolicy) -> Self {
        Self { http, vapid, policy }
    }
}

#[async_trait]
impl PushChannel for WebPush {
    fn kind(&self) -> PushChannelKind {
        PushChannelKind::PUSH_CHANNEL_KIND_WEB_PUSH
    }

    async fn send(&self, target: &PushTarget, message: &PushMessage) -> PushOutcome {
        // The policy may have been tightened since the device registered.
        let Ok(endpoint) = self.policy.check(&target.token) else {
            return PushOutcome::Gone("endpoint is no longer allowed".into());
        };
        let (Some(p256dh), Some(auth)) = (&target.p256dh, &target.auth) else {
            return PushOutcome::Gone("subscription keys are missing".into());
        };
        let subscription = subscription(&target.token, p256dh, auth);
        let signature = match self.vapid.signature(&subscription, &endpoint) {
            Ok(signature) => signature,
            Err(e) => return PushOutcome::Rejected(format!("{e}")),
        };
        let request =
            match push_request::<reqwest::Body>(&subscription, message, Some(signature), self.policy.allow_insecure) {
                Ok(request) => request,
                Err(WebPushError::InvalidCryptoKeys) => {
                    return PushOutcome::Gone("subscription keys are unusable".into());
                }
                Err(e) => return PushOutcome::Rejected(format!("push message could not be built: {e}")),
            };
        let request = match reqwest::Request::try_from(request) {
            Ok(request) => request,
            Err(e) => return PushOutcome::Rejected(format!("push request could not be built: {e}")),
        };
        match self.http.execute(request).await {
            Ok(response) => {
                // Belt and braces behind the guarded resolver.
                if !self.policy.allow_insecure && egress::check_peer(&response, egress::Policy::default()).is_err() {
                    return PushOutcome::Retry("network: address not allowed".into());
                }
                let (status, detail) = read_response(response).await;
                classify(status, &detail)
            }
            Err(e) => network_failure(&e),
        }
    }
}

/// The request that delivers `message` to `subscription`: the payload
/// encrypted for its keys, RFC 8030 delivery options and the VAPID header.
pub fn push_request<T: From<Vec<u8>> + From<&'static str>>(
    subscription: &SubscriptionInfo,
    message: &PushMessage,
    vapid: Option<VapidSignature>,
    allow_insecure: bool,
) -> Result<http::Request<T>, WebPushError> {
    let payload = payload(message);
    let mut builder = WebPushMessageBuilder::new(subscription);
    builder.allow_insecure_endpoint(allow_insecure);
    builder.set_ttl(message.ttl_seconds);
    // RFC 8030 section 5.3: "high" may wake a sleeping device.
    builder.set_urgency(if message.priority.is_high() { Urgency::High } else { Urgency::Normal });
    if let Some(key) = &message.collapse_key {
        builder.set_topic(collapse_id(key));
    }
    builder.set_payload(ContentEncoding::Aes128Gcm, &payload);
    if let Some(signature) = vapid {
        builder.set_vapid_signature(signature);
    }
    request_builder::try_build_request(builder.build()?)
}

/// What a push service's answer means (RFC 8030 section 5 and vendor docs).
pub fn classify(status: u16, detail: &str) -> PushOutcome {
    let describe = || format!("push service answered {status}: {}", truncate_chars(detail.trim(), 200));
    match status {
        200..=299 => PushOutcome::Delivered,
        // The subscription expired or the user unsubscribed.
        404 | 410 => PushOutcome::Gone(describe()),
        429 | 500..=599 => PushOutcome::Retry(describe()),
        _ => PushOutcome::Rejected(describe()),
    }
}

/// The plaintext a browser receives: a declarative push message (Push API,
/// "declarative push message"). Browsers that support it show the
/// notification without running any script; everywhere else the service
/// worker's `push` handler reads the same JSON.
pub fn payload(message: &PushMessage) -> Vec<u8> {
    fit_json(MAX_PLAINTEXT_LEN, |trim| payload_json(message, trim))
}

fn payload_json(message: &PushMessage, trim: Trim) -> serde_json::Value {
    let mut data = json!({
        "kind": message.kind,
        "category": message.category,
        "path": message.path,
    });
    if let Some(id) = message.notification_id {
        data["id"] = json!(id);
    }
    if trim.keeps_extra_data() && !message.data.is_null() {
        data["extra"] = message.data.clone();
    }
    if message.priority.is_urgent() {
        data["urgent"] = json!(true);
    }
    let mut notification = json!({
        "title": trim.title(&message.title),
        "body": trim.body(&message.body),
        "navigate": message.url,
        "lang": message.locale,
        "timestamp": message.sent_at.timestamp_millis(),
        "data": data,
    });
    // Same tag = the newer notification replaces the older one on screen.
    let tag = message.collapse_key.clone().or_else(|| message.notification_id.map(|id| id.to_string()));
    if let Some(tag) = tag {
        notification["tag"] = json!(tag);
    }
    if message.priority.is_urgent() {
        // An incoming call or an SOS stays on screen until the user reacts.
        notification["requireInteraction"] = json!(true);
    }
    if trim.keeps_image()
        && let Some(image) = &message.image_url
    {
        notification["image"] = json!(image);
    }
    json!({
        "web_push": 8030,
        "notification": notification,
        // Unread count for the app icon (Badging API; set by the service worker).
        "app_badge": message.badge.max(0),
    })
}

#[cfg(test)]
mod tests {
    use super::*;
    use crate::push::{PushPriority, sample_message};

    fn policy(hosts: &str, insecure: bool) -> EndpointPolicy {
        EndpointPolicy::from_config(&NotifyConfig {
            webpush_allowed_hosts: hosts.into(),
            webpush_allow_insecure: insecure,
            ..Default::default()
        })
    }

    #[test]
    fn default_policy_accepts_the_browser_push_services() {
        let policy = EndpointPolicy::from_config(&NotifyConfig::default());
        for endpoint in [
            "https://fcm.googleapis.com/fcm/send/abc:def",
            "https://updates.push.services.mozilla.com/wpush/v2/gAAAA",
            "https://wns2-par02p.notify.windows.com/w/?token=abc",
            "https://web.push.apple.com/QGuOvVmF",
        ] {
            assert!(policy.check(endpoint).is_ok(), "{endpoint}");
        }
    }

    #[test]
    fn default_policy_refuses_everything_else() {
        let policy = EndpointPolicy::from_config(&NotifyConfig::default());
        let cases = [
            ("http://fcm.googleapis.com/fcm/send/abc", EndpointError::NotAllowed), // not https
            ("https://evil.example/fcm.googleapis.com", EndpointError::NotAllowed),
            ("https://fcm.googleapis.com.evil.example/x", EndpointError::NotAllowed),
            ("https://notfcm.googleapis.com/x", EndpointError::NotAllowed), // suffix must be a whole label
            ("https://169.254.169.254/latest/meta-data", EndpointError::NotAllowed),
            ("https://[::1]/x", EndpointError::NotAllowed),
            ("https://localhost/x", EndpointError::NotAllowed),
            ("https://fcm.googleapis.com:8443/x", EndpointError::NotAllowed),
            ("https://user:pw@fcm.googleapis.com/x", EndpointError::Invalid),
            ("ftp://fcm.googleapis.com/x", EndpointError::Invalid),
            ("not a url", EndpointError::Invalid),
            ("", EndpointError::Invalid),
        ];
        for (endpoint, expected) in cases {
            assert_eq!(policy.check(endpoint).unwrap_err(), expected, "{endpoint}");
        }
        let long = format!("https://fcm.googleapis.com/{}", "a".repeat(MAX_ENDPOINT_LEN));
        assert_eq!(policy.check(&long).unwrap_err(), EndpointError::Invalid);
    }

    #[test]
    fn wildcard_allows_public_hosts_only() {
        let policy = policy("*", false);
        assert!(policy.check("https://push.vendor.example.org/s/1").is_ok());
        for endpoint in [
            "https://intranet/x",
            "https://db.internal/x",
            "https://printer.local/x",
            "https://10.0.0.5/x",
            "http://push.vendor.example.org/x",
        ] {
            assert_eq!(policy.check(endpoint).unwrap_err(), EndpointError::NotAllowed, "{endpoint}");
        }
    }

    #[test]
    fn insecure_mode_accepts_a_local_stand_in() {
        let policy = policy("fcm.googleapis.com", true);
        assert!(policy.check("http://127.0.0.1:4010/push/abc").is_ok());
        assert_eq!(policy.check("file:///etc/passwd").unwrap_err(), EndpointError::Invalid);
    }

    #[test]
    fn responses_map_to_outcomes() {
        assert_eq!(classify(201, ""), PushOutcome::Delivered);
        assert!(matches!(classify(410, "gone"), PushOutcome::Gone(_)));
        assert!(matches!(classify(404, ""), PushOutcome::Gone(_)));
        assert!(matches!(classify(429, ""), PushOutcome::Retry(_)));
        assert!(matches!(classify(503, ""), PushOutcome::Retry(_)));
        assert!(matches!(classify(403, "bad vapid"), PushOutcome::Rejected(_)));
        assert!(matches!(classify(413, ""), PushOutcome::Rejected(_)));
        assert!(matches!(classify(301, ""), PushOutcome::Rejected(_)), "redirects are not followed");
    }

    // RFC 8291 section 5 and appendix A, decrypted by Mozilla's implementation
    // of the receiving side (what a browser does).
    mod rfc_8291_example {
        use tokuly_core::keys::b64url_decode;

        use super::*;

        const PLAINTEXT: &[u8] = b"When I grow up, I want to be a watermelon";
        const UA_PRIVATE: &str = "q1dXpw3UpT5VOmu_cf_v6ih07Aems3njxI-JWgLcM94";
        const UA_PUBLIC: &str =
            "BCVxsr7N_eNgVRqvHtD0zTZsEc6-VV-JvLexhqUzORcxaOzi6-AYWXvTBHm4bjyPjs7Vd8pZGH6SRpkNtoIAiw4";
        const AUTH_SECRET: &str = "BTBZMqHH6r4Tts7J_aSIgg";
        const BODY: &str = "DGv6ra1nlYgDCS1FRnbzlwAAEABBBP4z9KsN6nGRTbVYI_c7VJSPQTBtkgcy27mlmlMoZIIgDll6e3vCYLocInmYWAmS6TlzAC8wEqKK6PBru3jl7A_yl95bQpu6cVPTpK4Mqgkf1CXztLVBSt2Ks3oZwbuwXPXLWyouBWLVWGNWQexSgSxsj_Qulcy4a-fN";

        fn bytes(b64: &str) -> Vec<u8> {
            b64url_decode(b64).expect("test vector is base64url")
        }

        fn decrypt(body: &[u8], auth: &[u8]) -> ece::Result<Vec<u8>> {
            ece::decrypt(&ece::EcKeyComponents::new(bytes(UA_PRIVATE), bytes(UA_PUBLIC)), auth, body)
        }

        /// The body we send to the example subscription for a message whose payload is `plaintext`.
        fn sent_body(message: &PushMessage) -> Vec<u8> {
            let subscription = subscription("https://push.example/x", &bytes(UA_PUBLIC), &bytes(AUTH_SECRET));
            push_request::<Vec<u8>>(&subscription, message, None, false).unwrap().into_body()
        }

        #[test]
        fn the_receiver_reads_the_example_message() {
            assert_eq!(decrypt(&bytes(BODY), &bytes(AUTH_SECRET)).unwrap(), PLAINTEXT);
        }

        #[test]
        fn what_we_send_to_the_example_subscription_decrypts_with_its_key() {
            let message = sample_message();
            let first = sent_body(&message);
            assert_ne!(first, sent_body(&message), "salt and sender key are fresh per message");
            assert_eq!(decrypt(&first, &bytes(AUTH_SECRET)).unwrap(), payload(&message));
            assert!(decrypt(&first, &[2u8; AUTH_SECRET_LEN]).is_err(), "the auth secret is bound in");
            let mut tampered = first;
            *tampered.last_mut().unwrap() ^= 1;
            assert!(decrypt(&tampered, &bytes(AUTH_SECRET)).is_err());
        }

        #[test]
        fn the_largest_message_fills_exactly_one_push_body() {
            // Extra data grows the payload a byte per character, up to exactly what one record allows.
            let mut message = sample_message();
            let mut blob = String::new();
            while payload(&message).len() < MAX_PLAINTEXT_LEN {
                blob.push('x');
                message.data = json!({ "blob": blob });
            }
            assert_eq!(payload(&message).len(), MAX_PLAINTEXT_LEN);
            let body = sent_body(&message);
            assert_eq!(body.len(), 4096);
            assert_eq!(decrypt(&body, &bytes(AUTH_SECRET)).unwrap(), payload(&message));
        }
    }

    #[test]
    fn unusable_subscription_keys_are_refused() {
        let auth = [0u8; AUTH_SECRET_LEN];
        assert!(!keys_usable(&[4u8; 65], &auth), "not on the curve");
        assert!(!keys_usable(&[0u8; 10], &auth));
        let point = tokuly_core::keys::b64url_decode(
            "BCVxsr7N_eNgVRqvHtD0zTZsEc6-VV-JvLexhqUzORcxaOzi6-AYWXvTBHm4bjyPjs7Vd8pZGH6SRpkNtoIAiw4",
        )
        .unwrap();
        assert!(!keys_usable(&point, &[0u8; 8]), "auth must be 16 bytes");
        assert!(keys_usable(&point, &auth));
    }

    #[test]
    fn payload_is_a_declarative_push_message() {
        let message = sample_message();
        let value: serde_json::Value = serde_json::from_slice(&payload(&message)).unwrap();
        assert_eq!(value["web_push"], 8030);
        assert_eq!(value["app_badge"], 3);
        let notification = &value["notification"];
        assert_eq!(notification["title"], "ありす");
        assert_eq!(notification["body"], "やっほー！");
        assert_eq!(notification["navigate"], "https://tokuly.example/chat/42");
        assert_eq!(notification["lang"], "ja");
        assert_eq!(notification["tag"], "chat:42");
        assert_eq!(notification["image"], "https://cdn.example/a.webp");
        assert_eq!(notification["data"]["kind"], "chat.message");
        assert_eq!(notification["data"]["path"], "/chat/42");
        assert_eq!(notification["data"]["extra"]["conversation_id"], "42");
    }

    #[test]
    fn only_urgent_notifications_insist_on_being_seen() {
        let mut message = sample_message();
        let value: serde_json::Value = serde_json::from_slice(&payload(&message)).unwrap();
        assert!(value["notification"].get("requireInteraction").is_none());
        assert!(value["notification"]["data"].get("urgent").is_none());

        message.priority = PushPriority::Urgent;
        let value: serde_json::Value = serde_json::from_slice(&payload(&message)).unwrap();
        assert_eq!(value["notification"]["requireInteraction"], true);
        assert_eq!(value["notification"]["data"]["urgent"], true);
    }

    #[test]
    fn oversized_payloads_shed_data_before_text() {
        let mut message = sample_message();
        message.data = json!({ "blob": "x".repeat(5000) });
        message.body = "あ".repeat(400);
        let bytes = payload(&message);
        assert!(bytes.len() <= MAX_PLAINTEXT_LEN);
        let value: serde_json::Value = serde_json::from_slice(&bytes).unwrap();
        assert!(value["notification"]["data"].get("extra").is_none(), "extra data went first");
        assert_eq!(value["notification"]["body"].as_str().unwrap().chars().count(), 400, "the text survived");

        // Japanese text is three bytes per character: a long body alone can overflow.
        message.data = serde_json::Value::Null;
        message.body = "あ".repeat(5000);
        message.title = "い".repeat(500);
        let bytes = payload(&message);
        assert!(bytes.len() <= MAX_PLAINTEXT_LEN);
        let value: serde_json::Value = serde_json::from_slice(&bytes).unwrap();
        assert!(value["notification"]["body"].as_str().unwrap().ends_with('…'));
    }
}

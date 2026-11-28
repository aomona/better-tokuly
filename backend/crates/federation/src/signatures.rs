//! HTTP Signatures, as ActivityPub servers use them
//! (draft-cavage-http-signatures-12 with RSA-SHA256, the dialect of Mastodon
//! and Misskey).
//!
//! Every request this server sends to another one is signed: deliveries
//! with the key of the account they come from, fetches with the server's
//! own key (servers in "secure mode" answer nothing unsigned). Every
//! activity posted to an inbox here must be signed, and the signature must
//! cover the request line, the host, the date and the body's digest; the
//! date must be within [`MAX_SKEW`] of now. Who signed is the key's owner,
//! which the inbox then holds against the activity's actor.
use std::fmt::Write as _;

use axum::http::{HeaderMap, Method};
use base64::{Engine as _, engine::general_purpose::STANDARD};
use chrono::{DateTime, Utc};
use sha2::{Digest as _, Sha256};

use crate::keys::{self, SigningKey};

/// How far a signed request's `Date` may be from now, either way.
pub const MAX_SKEW: chrono::Duration = chrono::Duration::hours(1);

/// The headers every outgoing signature covers, and the ones an incoming
/// one must cover (`digest` for requests with a body).
const SIGNED_WITH_BODY: &[&str] = &["(request-target)", "host", "date", "digest", "content-type"];
const SIGNED_WITHOUT_BODY: &[&str] = &["(request-target)", "host", "date", "accept"];
const REQUIRED: &[&str] = &["(request-target)", "host", "date"];

/// Why an incoming request's signature was not accepted.
#[derive(Debug, Clone, PartialEq, Eq)]
pub enum Rejection {
    /// No `Signature` header.
    Unsigned,
    /// The header cannot be read.
    Malformed,
    /// Not RSA-SHA256.
    Algorithm,
    /// The signature leaves out a header it must cover, or a covered header is absent.
    Uncovered(String),
    /// `Date` is missing, unreadable, or more than [`MAX_SKEW`] away.
    Stale,
    /// `Digest` does not match the body (or has no SHA-256).
    Digest,
    /// The signature does not verify with the key.
    Signature,
}

impl std::fmt::Display for Rejection {
    fn fmt(&self, f: &mut std::fmt::Formatter<'_>) -> std::fmt::Result {
        match self {
            Self::Unsigned => write!(f, "the request is not signed"),
            Self::Malformed => write!(f, "the Signature header cannot be read"),
            Self::Algorithm => write!(f, "only rsa-sha256 signatures are accepted"),
            Self::Uncovered(name) => write!(f, "the signature must cover {name}"),
            Self::Stale => write!(f, "the Date header is missing or too far from now"),
            Self::Digest => write!(f, "the Digest header does not match the body"),
            Self::Signature => write!(f, "the signature does not verify"),
        }
    }
}

/// `SHA-256=<base64>` of a body, the `Digest` header's value.
pub fn digest(body: &[u8]) -> String {
    format!("SHA-256={}", STANDARD.encode(Sha256::digest(body)))
}

/// A date as HTTP writes it (`Sun, 29 Nov 2026 10:00:00 GMT`).
pub fn http_date(time: DateTime<Utc>) -> String {
    time.format("%a, %d %b %Y %H:%M:%S GMT").to_string()
}

fn parse_http_date(text: &str) -> Option<DateTime<Utc>> {
    DateTime::parse_from_rfc2822(text.trim()).ok().map(|date| date.with_timezone(&Utc))
}

/// The string a signature is made over: one `name: value` line per covered
/// header, in the order given, `(request-target)` being `<method> <path>`.
fn signing_string(
    names: &[String],
    method: &Method,
    path_and_query: &str,
    header: impl Fn(&str) -> Option<String>,
) -> Result<String, Rejection> {
    let mut lines = String::new();
    for (i, name) in names.iter().enumerate() {
        if i > 0 {
            lines.push('\n');
        }
        let value = if name == "(request-target)" {
            format!("{} {path_and_query}", method.as_str().to_ascii_lowercase())
        } else {
            header(name).ok_or_else(|| Rejection::Uncovered(name.clone()))?
        };
        let _ = write!(lines, "{name}: {value}");
    }
    Ok(lines)
}

/// The values of a header as one line, the way signatures cover them.
fn header_line(headers: &HeaderMap, name: &str) -> Option<String> {
    let values: Vec<&str> = headers.get_all(name).iter().filter_map(|v| v.to_str().ok()).map(str::trim).collect();
    (!values.is_empty()).then(|| values.join(", "))
}

/// The headers to send with a signed request: `host`, `date`, `digest`
/// (when there is a body) and `signature`, as `(name, value)` pairs. The
/// caller sends `content-type` (with a body) or `accept` (without) with
/// exactly the value given here.
pub fn sign_request(
    key: &SigningKey,
    key_id: &str,
    method: &Method,
    url: &url::Url,
    body: Option<&[u8]>,
    media_type: &str,
    now: DateTime<Utc>,
) -> anyhow::Result<Vec<(&'static str, String)>> {
    let host = match url.port() {
        Some(port) => format!("{}:{port}", url.host_str().unwrap_or_default()),
        None => url.host_str().unwrap_or_default().to_owned(),
    };
    let mut path = url.path().to_owned();
    if let Some(query) = url.query() {
        path.push('?');
        path.push_str(query);
    }
    let mut headers = vec![("host", host), ("date", http_date(now))];
    let names: &[&str] = match body {
        Some(body) => {
            headers.push(("digest", digest(body)));
            headers.push(("content-type", media_type.to_owned()));
            SIGNED_WITH_BODY
        }
        None => {
            headers.push(("accept", media_type.to_owned()));
            SIGNED_WITHOUT_BODY
        }
    };
    let names: Vec<String> = names.iter().map(|n| (*n).to_owned()).collect();
    let lookup = |name: &str| headers.iter().find(|(n, _)| *n == name).map(|(_, v)| v.clone());
    let text = signing_string(&names, method, &path, lookup).map_err(|e| anyhow::anyhow!("{e}"))?;
    let signature = key.sign(text.as_bytes())?;
    let value =
        format!(r#"keyId="{key_id}",algorithm="rsa-sha256",headers="{}",signature="{signature}""#, names.join(" "));
    headers.retain(|(name, _)| !matches!(*name, "content-type" | "accept"));
    headers.push(("signature", value));
    Ok(headers)
}

/// An incoming request whose signature is well formed, covers what it must,
/// is fresh and matches the body: what is left is checking it against the
/// key [`Self::key_id`] names ([`Self::verify`]).
#[derive(Debug, Clone)]
pub struct SignedRequest {
    pub key_id: String,
    signing_string: String,
    signature: String,
}

impl SignedRequest {
    /// Reads and checks the signature of a request. `host` is the host the
    /// request was made to (the `Host` header, or the authority of an
    /// HTTP/2 request). `body` is `None` for a request without one (GET).
    pub fn read(
        method: &Method,
        path_and_query: &str,
        host: Option<&str>,
        headers: &HeaderMap,
        body: Option<&[u8]>,
        now: DateTime<Utc>,
    ) -> Result<Self, Rejection> {
        let value = headers.get("signature").ok_or(Rejection::Unsigned)?.to_str().map_err(|_| Rejection::Malformed)?;
        let params = parse_params(value).ok_or(Rejection::Malformed)?;
        let get = |name: &str| params.iter().find(|(k, _)| k == name).map(|(_, v)| v.as_str());
        let key_id = get("keyId").filter(|k| !k.is_empty()).ok_or(Rejection::Malformed)?.to_owned();
        let signature = get("signature").filter(|s| !s.is_empty()).ok_or(Rejection::Malformed)?.to_owned();
        // hs2019 names no algorithm: with an RSA key it is RSA-SHA256.
        if !matches!(get("algorithm").map(str::to_ascii_lowercase).as_deref(), None | Some("rsa-sha256" | "hs2019")) {
            return Err(Rejection::Algorithm);
        }
        // Without the parameter only `date` would be covered: not enough.
        let names: Vec<String> =
            get("headers").unwrap_or("date").split_ascii_whitespace().map(str::to_ascii_lowercase).collect();
        let required = REQUIRED.iter().copied().chain(body.is_some().then_some("digest"));
        if let Some(missing) = required.into_iter().find(|name| !names.iter().any(|n| n == name)) {
            return Err(Rejection::Uncovered(missing.to_owned()));
        }
        let date = header_line(headers, "date").and_then(|d| parse_http_date(&d)).ok_or(Rejection::Stale)?;
        if (now - date).abs() > MAX_SKEW {
            return Err(Rejection::Stale);
        }
        if let Some(body) = body {
            let digests = header_line(headers, "digest").ok_or(Rejection::Digest)?;
            let expected = digest(body);
            let (_, expected) = expected.split_once('=').expect("SHA-256=…");
            let matches = digests.split(',').any(|entry| {
                entry.trim().split_once('=').is_some_and(|(algorithm, value)| {
                    algorithm.eq_ignore_ascii_case("sha-256") && value.trim() == expected
                })
            });
            if !matches {
                return Err(Rejection::Digest);
            }
        }
        let lookup = |name: &str| match name {
            "host" => header_line(headers, "host").or_else(|| host.map(str::to_owned)),
            _ => header_line(headers, name),
        };
        let signing_string = signing_string(&names, method, path_and_query, lookup)?;
        Ok(Self { key_id, signing_string, signature })
    }

    /// What tells this request apart from every other one its key signs: a
    /// hash of the key and of everything the signature covers (the inbox it
    /// was posted to, the date, the body's digest). The same value twice
    /// within [`MAX_SKEW`] either way is a replay; the same activity posted
    /// to two inboxes in one second is not.
    pub fn replay_key(&self) -> String {
        let mut hash = Sha256::new();
        hash.update(self.key_id.as_bytes());
        hash.update([0]);
        hash.update(self.signing_string.as_bytes());
        STANDARD.encode(hash.finalize())
    }

    /// Whether the signature verifies with the key in `public_key_pem`.
    pub fn verify(&self, public_key_pem: &str) -> bool {
        keys::verify(public_key_pem, self.signing_string.as_bytes(), &self.signature)
    }
}

/// `k1="v1",k2="v2"` (values may also be bare); `None` when malformed.
fn parse_params(value: &str) -> Option<Vec<(String, String)>> {
    let mut params = Vec::new();
    let mut rest = value.trim();
    while !rest.is_empty() {
        let (key, after) = rest.split_once('=')?;
        let key = key.trim().to_owned();
        let after = after.trim_start();
        let (val, after) = if let Some(quoted) = after.strip_prefix('"') {
            let end = quoted.find('"')?;
            (quoted[..end].to_owned(), &quoted[end + 1..])
        } else {
            let end = after.find(',').unwrap_or(after.len());
            (after[..end].trim().to_owned(), &after[end..])
        };
        params.push((key, val));
        rest = after.trim_start();
        rest = match rest.strip_prefix(',') {
            Some(next) => next.trim_start(),
            None if rest.is_empty() => rest,
            None => return None,
        };
    }
    Some(params)
}

#[cfg(test)]
mod tests {
    use axum::http::HeaderValue;

    use super::*;
    use crate::keys::tests::{OPENSSL_PUBLIC_KEY, openssl_key};

    const FOLLOW: &str = include_str!("../tests/fixtures/follow.json");
    const PATH: &str = "/ap/users/0190a8f2-0000-7000-8000-000000000001/inbox";

    fn at(text: &str) -> DateTime<Utc> {
        parse_http_date(text).unwrap()
    }

    /// The request in `tests/fixtures/follow.*`, signed by OpenSSL.
    fn openssl_request() -> HeaderMap {
        let mut headers = HeaderMap::new();
        headers.insert("host", HeaderValue::from_static("tokuly.example"));
        headers.insert("date", HeaderValue::from_static("Sun, 29 Nov 2026 10:00:00 GMT"));
        headers.insert("digest", include_str!("../tests/fixtures/follow.digest").trim().parse().unwrap());
        headers.insert("content-type", HeaderValue::from_static("application/activity+json"));
        let signature = include_str!("../tests/fixtures/follow.signature.b64").trim();
        headers.insert(
            "signature",
            format!(
                r#"keyId="https://remote.example/users/alice#main-key",algorithm="rsa-sha256",headers="(request-target) host date digest content-type",signature="{signature}""#
            )
            .parse()
            .unwrap(),
        );
        headers
    }

    #[test]
    fn digests_are_sha256_in_base64() {
        // openssl dgst -sha256 -binary follow.json | base64
        assert_eq!(digest(FOLLOW.as_bytes()), include_str!("../tests/fixtures/follow.digest").trim());
        assert_eq!(digest(b""), "SHA-256=47DEQpj8HBSa+/TImW+5JCeuQeRkm5NMpJWZG3hSuFU=");
    }

    #[test]
    fn a_request_signed_by_openssl_verifies() {
        let now = at("Sun, 29 Nov 2026 10:20:00 GMT");
        let request = SignedRequest::read(&Method::POST, PATH, None, &openssl_request(), Some(FOLLOW.as_bytes()), now)
            .expect("well formed");
        assert_eq!(request.key_id, "https://remote.example/users/alice#main-key");
        assert_eq!(request.signing_string, include_str!("../tests/fixtures/follow.signing-string"));
        assert!(request.verify(OPENSSL_PUBLIC_KEY));
        // Another key does not.
        assert!(!request.verify(&SigningKey::generate().unwrap().public_key_pem().unwrap()));
    }

    #[test]
    fn tampering_is_caught() {
        let now = at("Sun, 29 Nov 2026 10:20:00 GMT");
        let read = |headers: &HeaderMap, path: &str, body: &[u8], now| {
            SignedRequest::read(&Method::POST, path, None, headers, Some(body), now)
        };
        // Another body: the digest no longer matches.
        let other = FOLLOW.replace("alice", "mallory");
        assert_eq!(read(&openssl_request(), PATH, other.as_bytes(), now).unwrap_err(), Rejection::Digest);
        // Another inbox, or another host: the signature no longer verifies.
        let moved = read(&openssl_request(), "/ap/inbox", FOLLOW.as_bytes(), now).unwrap();
        assert!(!moved.verify(OPENSSL_PUBLIC_KEY));
        let mut headers = openssl_request();
        headers.insert("host", HeaderValue::from_static("elsewhere.example"));
        assert!(!read(&headers, PATH, FOLLOW.as_bytes(), now).unwrap().verify(OPENSSL_PUBLIC_KEY));
        // A day later the recording is worthless; a forged fresh date breaks the signature.
        let tomorrow = at("Mon, 30 Nov 2026 10:00:00 GMT");
        assert_eq!(read(&openssl_request(), PATH, FOLLOW.as_bytes(), tomorrow).unwrap_err(), Rejection::Stale);
        let mut headers = openssl_request();
        headers.insert("date", HeaderValue::from_static("Mon, 30 Nov 2026 10:00:00 GMT"));
        assert!(!read(&headers, PATH, FOLLOW.as_bytes(), tomorrow).unwrap().verify(OPENSSL_PUBLIC_KEY));
    }

    #[test]
    fn a_signature_must_cover_the_request_and_the_body() {
        let now = at("Sun, 29 Nov 2026 10:00:00 GMT");
        let with = |signature: &str| {
            let mut headers = openssl_request();
            headers.insert("signature", signature.parse().unwrap());
            SignedRequest::read(&Method::POST, PATH, None, &headers, Some(FOLLOW.as_bytes()), now)
        };
        assert_eq!(
            with(r#"keyId="k",algorithm="rsa-sha256",headers="host date digest",signature="AAAA""#).unwrap_err(),
            Rejection::Uncovered("(request-target)".into())
        );
        assert_eq!(
            with(r#"keyId="k",headers="(request-target) host date",signature="AAAA""#).unwrap_err(),
            Rejection::Uncovered("digest".into())
        );
        assert_eq!(with(r#"keyId="k",signature="AAAA""#).unwrap_err(), Rejection::Uncovered("(request-target)".into()));
        assert_eq!(
            with(r#"keyId="k",algorithm="hmac-sha256",headers="(request-target) host date digest",signature="AAAA""#)
                .unwrap_err(),
            Rejection::Algorithm
        );
        assert_eq!(with(r#"keyId="k",headers="(request-target)"#).unwrap_err(), Rejection::Malformed);
        assert_eq!(with("garbage").unwrap_err(), Rejection::Malformed);
        let mut headers = openssl_request();
        headers.remove("signature");
        assert_eq!(
            SignedRequest::read(&Method::POST, PATH, None, &headers, Some(FOLLOW.as_bytes()), now).unwrap_err(),
            Rejection::Unsigned
        );
    }

    #[test]
    fn a_replay_key_names_the_key_and_what_it_signed() {
        let now = at("Sun, 29 Nov 2026 10:20:00 GMT");
        let read = |path: &str, headers: &HeaderMap| {
            SignedRequest::read(&Method::POST, path, None, headers, Some(FOLLOW.as_bytes()), now).unwrap().replay_key()
        };
        let original = read(PATH, &openssl_request());
        assert_eq!(original, read(PATH, &openssl_request()), "the same request twice");
        let mut later = openssl_request();
        later.insert("date", HeaderValue::from_static("Sun, 29 Nov 2026 10:00:01 GMT"));
        assert_ne!(original, read(PATH, &later), "signed again a second later");
        assert_ne!(original, read("/inbox", &openssl_request()), "posted to another inbox");
    }

    #[test]
    fn what_we_sign_we_verify() {
        let key = openssl_key();
        let url = url::Url::parse("https://remote.example/inbox?x=1").unwrap();
        let now = Utc::now();
        let body = br#"{"type":"Create"}"#;
        let sent = sign_request(
            &key,
            "https://tokuly.example/ap/users/u#main-key",
            &Method::POST,
            &url,
            Some(body),
            "application/activity+json",
            now,
        )
        .unwrap();
        let mut headers = HeaderMap::new();
        for (name, value) in &sent {
            headers.insert(*name, value.parse().unwrap());
        }
        headers.insert("content-type", HeaderValue::from_static("application/activity+json"));
        let request = SignedRequest::read(&Method::POST, "/inbox?x=1", None, &headers, Some(body), now).unwrap();
        assert_eq!(request.key_id, "https://tokuly.example/ap/users/u#main-key");
        assert!(request.verify(OPENSSL_PUBLIC_KEY));

        // A GET: covers the accept header instead of a body.
        let sent = sign_request(&key, "k", &Method::GET, &url, None, "application/activity+json", now).unwrap();
        let mut headers = HeaderMap::new();
        for (name, value) in &sent {
            headers.insert(*name, value.parse().unwrap());
        }
        headers.insert("accept", HeaderValue::from_static("application/activity+json"));
        let request = SignedRequest::read(&Method::GET, "/inbox?x=1", None, &headers, None, now).unwrap();
        assert!(request.verify(OPENSSL_PUBLIC_KEY));
    }

    #[test]
    fn the_host_of_an_http2_request_comes_from_its_authority() {
        let key = openssl_key();
        let url = url::Url::parse("https://tokuly.example/ap/inbox").unwrap();
        let now = Utc::now();
        let sent = sign_request(&key, "k", &Method::POST, &url, Some(b"{}"), "application/activity+json", now).unwrap();
        let mut headers = HeaderMap::new();
        for (name, value) in sent.iter().filter(|(name, _)| *name != "host") {
            headers.insert(*name, value.parse().unwrap());
        }
        headers.insert("content-type", HeaderValue::from_static("application/activity+json"));
        let read = SignedRequest::read(&Method::POST, "/ap/inbox", Some("tokuly.example"), &headers, Some(b"{}"), now);
        assert!(read.unwrap().verify(OPENSSL_PUBLIC_KEY));
    }
}

//! HTTP Signatures, as ActivityPub servers use them, through
//! `actpub-httpsig`: draft-cavage-http-signatures-12 with RSA-SHA256 and the
//! `Digest` header (the dialect of Mastodon and Misskey) both ways, and
//! RFC 9421 HTTP Message Signatures with `Content-Digest` coming in
//! (Mastodon 4.5 sends them).
//!
//! Every request this server sends to another one is signed (cavage, what
//! every server checks): deliveries with the key of the account they come
//! from, fetches with the server's own key (servers in "secure mode" answer
//! nothing unsigned). Every activity posted to an inbox here must be
//! signed, and the signature must cover the request line, the host (for
//! RFC 9421 the target URI, made from this server's own address), the date
//! and the body's digest; the signed time must be within [`MAX_SKEW`] of
//! now. Who signed is the key's owner, which the inbox then holds against
//! the activity's actor.
//!
//! What is ours on top of the library: which headers must be covered, that
//! the time checked is a signed one (a cavage `created` parameter is not
//! signed unless `(created)` is listed, so the covered `Date` is checked;
//! RFC 9421 must carry `created`, which its signature covers), and the
//! replay record ([`Verified::replay_key`]).
use actpub_httpsig::{
    self as httpsig, Algorithm, CavageHeaderParams, CavageSigner, DigestAlgorithm, Error, SIGNATURE_INPUT_HEADER,
    VerifyPolicy,
};
use axum::http::{self, HeaderMap, HeaderValue, Method};
use base64::{Engine as _, engine::general_purpose::STANDARD};
use chrono::{DateTime, Utc};
use sha2::{Digest as _, Sha256};

use crate::keys::{self, SigningKey};

/// How far a signed request's time may be from now, either way.
pub const MAX_SKEW: chrono::Duration = chrono::Duration::hours(1);

/// The headers every outgoing signature covers.
const SIGNED_WITH_BODY: &[&str] = &["(request-target)", "host", "date", "digest", "content-type"];
const SIGNED_WITHOUT_BODY: &[&str] = &["(request-target)", "host", "date", "accept"];
/// What an incoming signature must cover, with a body and without.
const COVERED_WITH_BODY: &[&str] = &["(request-target)", "host", "date", "digest"];
const COVERED_WITHOUT_BODY: &[&str] = &["(request-target)", "host", "date"];
const COMPONENTS_WITH_BODY: &[&str] = &["@method", "@target-uri", "content-digest"];
const COMPONENTS_WITHOUT_BODY: &[&str] = &["@method", "@target-uri"];
/// The `Content-Digest` algorithms taken (RFC 9530).
const CONTENT_DIGESTS: &[DigestAlgorithm] = &[DigestAlgorithm::Sha256, DigestAlgorithm::Sha512];

/// Why an incoming request's signature was not accepted.
#[derive(Debug, Clone, PartialEq, Eq)]
pub enum Rejection {
    /// No `Signature` header.
    Unsigned,
    /// The header cannot be read.
    Malformed,
    /// Not an algorithm taken here.
    Algorithm,
    /// The signature leaves out a header it must cover, or a covered header is absent.
    Uncovered(String),
    /// The signed time is missing, unreadable, or more than [`MAX_SKEW`] away.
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
            Self::Stale => write!(f, "the signed time is missing or too far from now"),
            Self::Digest => write!(f, "the digest does not match the body"),
            Self::Signature => write!(f, "the signature does not verify"),
        }
    }
}

impl From<Error> for Rejection {
    fn from(error: Error) -> Self {
        match error {
            Error::MissingHeader(_) => Self::Unsigned,
            Error::RequiredHeaderAbsent(name) => Self::Uncovered(name),
            Error::TimestampMissing
            | Error::TimestampTooOld { .. }
            | Error::TimestampInFuture { .. }
            | Error::TimestampExpired { .. } => Self::Stale,
            Error::DigestMismatch | Error::UnsupportedDigestAlgorithm(_) => Self::Digest,
            Error::UnsupportedAlgorithm(_) => Self::Algorithm,
            Error::VerificationFailed => Self::Signature,
            _ => Self::Malformed,
        }
    }
}

/// `SHA-256=<base64>` of a body, the `Digest` header's value.
pub fn digest(body: &[u8]) -> String {
    httpsig::sha256_digest_header(body)
}

/// A date as HTTP writes it (`Sun, 29 Nov 2026 10:00:00 GMT`).
pub fn http_date(time: DateTime<Utc>) -> String {
    httpdate::fmt_http_date(time.into())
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
    let mut headers = vec![("host", host), ("date", http_date(now))];
    let names = match body {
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
    let mut request = http::Request::builder().method(method.clone()).uri(url.as_str());
    for (name, value) in &headers {
        request = request.header(*name, value);
    }
    let mut request = request.body(())?;
    CavageSigner::new(key.signer(), key_id).with_headers(names.iter().copied()).sign(&mut request)?;
    let signature = request.headers()["signature"].to_str()?.to_owned();
    headers.retain(|(name, _)| !matches!(*name, "content-type" | "accept"));
    headers.push(("signature", signature));
    Ok(headers)
}

/// An incoming request whose signature is well formed, covers what it must,
/// is fresh and matches the body: what is left is checking it against the
/// key [`Self::key_id`] names ([`Self::verify`]).
#[derive(Debug)]
pub struct SignedRequest {
    pub key_id: String,
    request: http::Request<()>,
    policy: VerifyPolicy,
    now: DateTime<Utc>,
}

/// A request whose signature verified.
#[derive(Debug, Clone)]
pub struct Verified {
    key_id: String,
    signature_base: String,
}

impl Verified {
    /// What tells this request apart from every other one its key signs: a
    /// hash of the key and of everything the signature covers (the inbox it
    /// was posted to, the date, the body's digest). The same value twice
    /// within [`MAX_SKEW`] either way is a replay; the same activity posted
    /// to two inboxes in one second is not.
    pub fn replay_key(&self) -> String {
        let mut hash = Sha256::new();
        hash.update(self.key_id.as_bytes());
        hash.update([0]);
        hash.update(self.signature_base.as_bytes());
        STANDARD.encode(hash.finalize())
    }
}

impl SignedRequest {
    /// Reads and checks the signature of a request. `origin` is this
    /// server's own address (`https://host`), `host` the host the request
    /// was made to (the `Host` header, or the authority of an HTTP/2
    /// request). `body` is `None` for a request without one (GET).
    pub fn read(
        method: &Method,
        origin: &str,
        path_and_query: &str,
        host: Option<&str>,
        headers: &HeaderMap,
        body: Option<&[u8]>,
        now: DateTime<Utc>,
    ) -> Result<Self, Rejection> {
        let mut request = http::Request::builder()
            .method(method.clone())
            .uri(format!("{}{path_and_query}", origin.trim_end_matches('/')))
            .body(())
            .map_err(|_| Rejection::Malformed)?;
        *request.headers_mut() = headers.clone();
        if let Some(host) = host.filter(|_| !headers.contains_key("host")) {
            request.headers_mut().insert("host", HeaderValue::from_str(host).map_err(|_| Rejection::Malformed)?);
        }
        let rfc9421 = headers.contains_key(SIGNATURE_INPUT_HEADER);
        let mut policy = VerifyPolicy::strict();
        policy.max_age = Some(MAX_SKEW);
        policy.max_clock_skew_future = Some(MAX_SKEW);
        policy.require_timestamp = true;
        (policy.cavage_required_headers, policy.rfc9421_required_components) = match body {
            Some(_) => (COVERED_WITH_BODY, COMPONENTS_WITH_BODY),
            None => (COVERED_WITHOUT_BODY, COMPONENTS_WITHOUT_BODY),
        };
        // Everything the library checks before it asks for the key: the
        // header, what it covers, the time. The key it asks for is the one
        // to fetch.
        let mut key_id = None;
        let checked = httpsig::verify_with_policy(&request, &policy, now, |id| {
            key_id = Some(id.to_owned());
            Err(Error::KeyResolution(String::new()))
        });
        let key_id = match checked {
            Err(Error::KeyResolution(_)) => key_id.filter(|id| !id.is_empty()).ok_or(Rejection::Malformed)?,
            Err(error) => return Err(error.into()),
            Ok(_) => return Err(Rejection::Malformed),
        };
        // The time checked must be a signed one (see the module
        // documentation); the algorithm one taken here.
        if rfc9421 {
            let inputs = header(headers, SIGNATURE_INPUT_HEADER).ok_or(Rejection::Malformed)?;
            for (_, input) in httpsig::parse_signature_input_dict(&inputs)? {
                input.created.ok_or(Rejection::Stale)?;
                input.algorithm.as_deref().map(Algorithm::parse).transpose()?;
            }
        } else {
            let params = CavageHeaderParams::parse(&header(headers, "signature").ok_or(Rejection::Unsigned)?)?;
            params.algorithm.as_deref().map(Algorithm::parse).transpose()?;
            policy.check(None, None, header(headers, "date").as_deref(), now)?;
        }
        if let Some(body) = body {
            if rfc9421 {
                let digests = header(headers, "content-digest").ok_or(Rejection::Digest)?;
                httpsig::verify_any_content_digest_header(&digests, body, CONTENT_DIGESTS)?;
            } else {
                // One of the digests listed is the body's SHA-256.
                let digests = header(headers, "digest").ok_or(Rejection::Digest)?;
                if !digests.split(',').any(|entry| httpsig::verify_digest_header(entry.trim(), body).is_ok()) {
                    return Err(Rejection::Digest);
                }
            }
        }
        Ok(Self { key_id, request, policy, now })
    }

    /// The request, verified with the key in `public_key_pem`; `None` when
    /// the signature is not that key's.
    pub fn verify(&self, public_key_pem: &str) -> Option<Verified> {
        let key = keys::verifying_key(public_key_pem)?;
        let verified = httpsig::verify_with_policy(&self.request, &self.policy, self.now, |id| {
            if id == self.key_id { Ok(key.clone()) } else { Err(Error::KeyResolution(id.to_owned())) }
        })
        .ok()?;
        Some(Verified { key_id: self.key_id.clone(), signature_base: verified.signature_base().to_owned() })
    }
}

/// The values of a header as one line.
fn header(headers: &HeaderMap, name: &str) -> Option<String> {
    let values: Vec<&str> = headers.get_all(name).iter().filter_map(|v| v.to_str().ok()).map(str::trim).collect();
    (!values.is_empty()).then(|| values.join(", "))
}

#[cfg(test)]
mod tests {
    use actpub_httpsig::{Rfc9421Signer, content_digest_header};
    use aws_lc_rs::signature::{RSA_PKCS1_1024_8192_SHA256_FOR_LEGACY_USE_ONLY, UnparsedPublicKey};

    use super::*;
    use crate::keys::tests::{OPENSSL_PUBLIC_KEY, openssl_key};

    const FOLLOW: &str = include_str!("../tests/fixtures/follow.json");
    const PATH: &str = "/ap/users/0190a8f2-0000-7000-8000-000000000001/inbox";
    const ORIGIN: &str = "https://tokuly.example";

    fn at(text: &str) -> DateTime<Utc> {
        DateTime::from(httpdate::parse_http_date(text).unwrap())
    }

    fn read(path: &str, headers: &HeaderMap, body: &[u8], now: DateTime<Utc>) -> Result<SignedRequest, Rejection> {
        SignedRequest::read(&Method::POST, ORIGIN, path, None, headers, Some(body), now)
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
        let request = read(PATH, &openssl_request(), FOLLOW.as_bytes(), now).expect("well formed");
        assert_eq!(request.key_id, "https://remote.example/users/alice#main-key");
        let verified = request.verify(OPENSSL_PUBLIC_KEY).expect("OpenSSL's signature");
        assert_eq!(verified.signature_base, include_str!("../tests/fixtures/follow.signing-string"));
        // Another key does not.
        assert!(request.verify(&SigningKey::generate().unwrap().public_key_pem().unwrap()).is_none());
    }

    #[test]
    fn tampering_is_caught() {
        let now = at("Sun, 29 Nov 2026 10:20:00 GMT");
        // Another body: the digest no longer matches.
        let other = FOLLOW.replace("alice", "mallory");
        assert_eq!(read(PATH, &openssl_request(), other.as_bytes(), now).unwrap_err(), Rejection::Digest);
        // Another inbox, or another host: the signature no longer verifies.
        let moved = read("/ap/inbox", &openssl_request(), FOLLOW.as_bytes(), now).unwrap();
        assert!(moved.verify(OPENSSL_PUBLIC_KEY).is_none());
        let mut headers = openssl_request();
        headers.insert("host", HeaderValue::from_static("elsewhere.example"));
        assert!(read(PATH, &headers, FOLLOW.as_bytes(), now).unwrap().verify(OPENSSL_PUBLIC_KEY).is_none());
        // A day later the recording is worthless; a forged fresh date breaks the signature.
        let tomorrow = at("Mon, 30 Nov 2026 10:00:00 GMT");
        assert_eq!(read(PATH, &openssl_request(), FOLLOW.as_bytes(), tomorrow).unwrap_err(), Rejection::Stale);
        let mut headers = openssl_request();
        headers.insert("date", HeaderValue::from_static("Mon, 30 Nov 2026 10:00:00 GMT"));
        assert!(read(PATH, &headers, FOLLOW.as_bytes(), tomorrow).unwrap().verify(OPENSSL_PUBLIC_KEY).is_none());
    }

    #[test]
    fn an_unsigned_created_does_not_make_a_recording_fresh() {
        // `created` is a parameter of the header, signed only when
        // `(created)` is listed: the covered Date is what counts.
        let tomorrow = at("Mon, 30 Nov 2026 10:00:00 GMT");
        let mut headers = openssl_request();
        let signature = headers["signature"].to_str().unwrap().to_owned();
        let created = tomorrow.timestamp();
        headers.insert("signature", format!("{signature},created={created}").parse().unwrap());
        assert_eq!(read(PATH, &headers, FOLLOW.as_bytes(), tomorrow).unwrap_err(), Rejection::Stale);
    }

    #[test]
    fn a_signature_must_cover_the_request_and_the_body() {
        let now = at("Sun, 29 Nov 2026 10:00:00 GMT");
        let with = |signature: &str| {
            let mut headers = openssl_request();
            headers.insert("signature", signature.parse().unwrap());
            read(PATH, &headers, FOLLOW.as_bytes(), now)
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
        assert_eq!(read(PATH, &headers, FOLLOW.as_bytes(), now).unwrap_err(), Rejection::Unsigned);
    }

    #[test]
    fn a_replay_key_names_the_key_and_what_it_signed() {
        let now = at("Sun, 29 Nov 2026 10:20:00 GMT");
        let key = SigningKey::generate().unwrap();
        let public = key.public_key_pem().unwrap();
        let replay_key = |path: &str, date: DateTime<Utc>| {
            let url = url::Url::parse(&format!("{ORIGIN}{path}")).unwrap();
            let sent = sign_request(
                &key,
                "k",
                &Method::POST,
                &url,
                Some(FOLLOW.as_bytes()),
                "application/activity+json",
                date,
            )
            .unwrap();
            let mut headers = HeaderMap::new();
            for (name, value) in sent {
                headers.insert(name, value.parse().unwrap());
            }
            headers.insert("content-type", HeaderValue::from_static("application/activity+json"));
            read(path, &headers, FOLLOW.as_bytes(), now).unwrap().verify(&public).unwrap().replay_key()
        };
        let original = replay_key(PATH, now);
        assert_eq!(original, replay_key(PATH, now), "the same request twice");
        assert_ne!(original, replay_key(PATH, now + chrono::Duration::seconds(1)), "signed again a second later");
        assert_ne!(original, replay_key("/ap/inbox", now), "posted to another inbox");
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
        let request =
            SignedRequest::read(&Method::POST, "https://remote.example", "/inbox?x=1", None, &headers, Some(body), now)
                .unwrap();
        assert_eq!(request.key_id, "https://tokuly.example/ap/users/u#main-key");
        assert!(request.verify(OPENSSL_PUBLIC_KEY).is_some());

        // A GET: covers the accept header instead of a body.
        let sent = sign_request(&key, "k", &Method::GET, &url, None, "application/activity+json", now).unwrap();
        let mut headers = HeaderMap::new();
        for (name, value) in &sent {
            headers.insert(*name, value.parse().unwrap());
        }
        headers.insert("accept", HeaderValue::from_static("application/activity+json"));
        let request =
            SignedRequest::read(&Method::GET, "https://remote.example", "/inbox?x=1", None, &headers, None, now)
                .unwrap();
        assert!(request.verify(OPENSSL_PUBLIC_KEY).is_some());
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
        let read =
            SignedRequest::read(&Method::POST, ORIGIN, "/ap/inbox", Some("tokuly.example"), &headers, Some(b"{}"), now);
        assert!(read.unwrap().verify(OPENSSL_PUBLIC_KEY).is_some());
    }

    /// A request signed with RFC 9421 (as Mastodon 4.5 sends them) with our test key.
    fn rfc9421_request(target: &str, components: &[&str], created: Option<i64>, body: &[u8]) -> HeaderMap {
        let key = openssl_key();
        let mut request = http::Request::post(target)
            .header("host", url::Url::parse(target).unwrap().host_str().unwrap())
            .header("date", http_date(Utc::now()))
            .header("content-type", "application/activity+json")
            .header("content-digest", content_digest_header(body))
            .body(())
            .unwrap();
        let components = components.iter().map(|c| httpsig::Component::parse(c).unwrap()).collect();
        let mut signer =
            Rfc9421Signer::new(key.signer(), "https://remote.example/users/alice#main-key").with_components(components);
        if let Some(created) = created {
            signer = signer.with_created(created);
        }
        signer.sign(&mut request).unwrap();
        request.headers().clone()
    }

    #[test]
    fn rfc9421_signatures_are_taken_with_the_same_guarantees() {
        let now = Utc::now();
        let body = FOLLOW.as_bytes();
        let target = format!("{ORIGIN}{PATH}");
        let covered = ["@method", "@target-uri", "content-digest"];
        let headers = rfc9421_request(&target, &covered, Some(now.timestamp()), body);
        let request = read(PATH, &headers, body, now).unwrap();
        assert_eq!(request.key_id, "https://remote.example/users/alice#main-key");
        let verified = request.verify(OPENSSL_PUBLIC_KEY).expect("verifies");
        assert!(verified.signature_base.contains(&format!(r#""@target-uri": {target}"#)));
        // Signed for another server: its target URI is not ours.
        let abroad =
            rfc9421_request(&format!("https://elsewhere.example{PATH}"), &covered, Some(now.timestamp()), body);
        assert!(read(PATH, &abroad, body, now).unwrap().verify(OPENSSL_PUBLIC_KEY).is_none());
        // Another body.
        assert_eq!(read(PATH, &headers, b"{}", now).unwrap_err(), Rejection::Digest);
        // Not covering the body, or no signed time, or an old one.
        let uncovered = rfc9421_request(&target, &["@method", "@target-uri"], Some(now.timestamp()), body);
        assert_eq!(read(PATH, &uncovered, body, now).unwrap_err(), Rejection::Uncovered("content-digest".into()));
        let timeless = rfc9421_request(&target, &covered, None, body);
        assert_eq!(read(PATH, &timeless, body, now).unwrap_err(), Rejection::Stale);
        let old = rfc9421_request(&target, &covered, Some((now - chrono::Duration::hours(2)).timestamp()), body);
        assert_eq!(read(PATH, &old, body, now).unwrap_err(), Rejection::Stale);
    }

    /// The official test values: draft-cavage-http-signatures-12, Appendix C.
    mod cavage_12_appendix_c {
        use super::*;

        /// Appendix C's `keyId=Test` public key. It is 1024 bits, which
        /// neither the library nor this server takes from anyone (2048 at
        /// least), so its signatures are checked with aws-lc's legacy verifier.
        const TEST_KEY: &str = include_str!("../tests/fixtures/cavage-12-test-key.pub.pem");
        const DATE: &str = "Sun, 05 Jan 2014 21:31:40 GMT";
        const BODY: &[u8] = br#"{"hello": "world"}"#;

        /// "All examples use this request".
        fn request() -> http::Request<()> {
            http::Request::post("https://example.com/foo?param=value&pet=dog")
                .header("host", "example.com")
                .header("date", DATE)
                .header("content-type", "application/json")
                .header("digest", "SHA-256=X48E9qOokqqrvdts8nOJRJN3OWDUoyWxBf7kbu9DBPE=")
                .header("content-length", "18")
                .body(())
                .unwrap()
        }

        fn legacy_verify(signing_string: &str, signature: &str) -> bool {
            let der = pem::parse(TEST_KEY).unwrap().into_contents();
            let signature = STANDARD.decode(signature).unwrap();
            UnparsedPublicKey::new(&RSA_PKCS1_1024_8192_SHA256_FOR_LEGACY_USE_ONLY, der)
                .verify(signing_string.as_bytes(), &signature)
                .is_ok()
        }

        /// The library builds `signing_string` from the appendix's request
        /// and `headers`: what it signs with another key verifies against
        /// the appendix's string.
        fn library_signs(headers: &[&str], signing_string: &str) {
            let key = openssl_key();
            let mut request = request();
            CavageSigner::new(key.signer(), "Test").with_headers(headers.iter().copied()).sign(&mut request).unwrap();
            let params = CavageHeaderParams::parse(request.headers()["signature"].to_str().unwrap()).unwrap();
            assert_eq!(params.key_id, "Test");
            assert_eq!(params.algorithm.as_deref(), Some("rsa-sha256"));
            assert_eq!(params.headers.join_spaces(), headers.join(" "));
            assert!(keys::verify(OPENSSL_PUBLIC_KEY, signing_string.as_bytes(), &params.signature));
        }

        #[test]
        fn the_body_digest() {
            assert_eq!(digest(BODY), request().headers()["digest"]);
        }

        #[test]
        fn c1_default_test() {
            let signing_string = format!("date: {DATE}");
            let signature = "SjWJWbWN7i0wzBvtPl8rbASWz5xQW6mcJmn+ibttBqtifLN7Sazz6m79cNfwwb8DMJ5cou1s7uEGKKCs+FLEEaDV5lp7q25WqS+lavg7T8hc0GppauB6hbgEKTwblDHYGEtbGmtdHgVCk9SuS13F0hZ8FD0k/5OxEPXe5WozsbM=";
            assert!(legacy_verify(&signing_string, signature));
            library_signs(&["date"], &signing_string);
            // The header as the appendix writes it: no `headers`, so only the date is covered.
            let header = format!(r#"keyId="Test",algorithm="rsa-sha256",signature="{signature}""#);
            let params = CavageHeaderParams::parse(&header).unwrap();
            assert_eq!(params.headers.join_spaces(), "date");
            // Not enough here: a request must name its target and host.
            let mut headers = request().headers().clone();
            headers.insert("signature", header.parse().unwrap());
            let read = SignedRequest::read(
                &Method::POST,
                "https://example.com",
                "/foo?param=value&pet=dog",
                None,
                &headers,
                Some(BODY),
                at(DATE),
            );
            assert_eq!(read.unwrap_err(), Rejection::Uncovered("(request-target)".into()));
        }

        #[test]
        fn c2_basic_test() {
            let signing_string =
                format!("(request-target): post /foo?param=value&pet=dog\nhost: example.com\ndate: {DATE}");
            let signature = "qdx+H7PHHDZgy4y/Ahn9Tny9V3GP6YgBPyUXMmoxWtLbHpUnXS2mg2+SbrQDMCJypxBLSPQR2aAjn7ndmw2iicw3HMbe8VfEdKFYRqzic+efkb3nndiv/x1xSHDJWeSWkx3ButlYSuBskLu6kd9Fswtemr3lgdDEmn04swr2Os0=";
            assert!(legacy_verify(&signing_string, signature));
            library_signs(&["(request-target)", "host", "date"], &signing_string);
            let header = format!(
                r#"keyId="Test",algorithm="rsa-sha256",headers="(request-target) host date",signature="{signature}""#
            );
            let params = CavageHeaderParams::parse(&header).unwrap();
            assert_eq!((params.key_id.as_str(), params.signature.as_str()), ("Test", signature));
        }

        #[test]
        fn c3_all_headers_test() {
            // The appendix lists `(created) (expires)` in `headers` but leaves
            // them out of its string to sign, and its signature is over that
            // string as printed: the draft warns its values are "old and
            // possibly wrong". Checked as printed, without the two.
            let signing_string = format!(
                "(request-target): post /foo?param=value&pet=dog\nhost: example.com\ndate: {DATE}\ncontent-type: application/json\ndigest: SHA-256=X48E9qOokqqrvdts8nOJRJN3OWDUoyWxBf7kbu9DBPE=\ncontent-length: 18"
            );
            let signature = "vSdrb+dS3EceC9bcwHSo4MlyKS59iFIrhgYkz8+oVLEEzmYZZvRs8rgOp+63LEM3v+MFHB32NfpB2bEKBIvB1q52LaEUHFv120V01IL+TAD48XaERZFukWgHoBTLMhYS2Gb51gWxpeIq8knRmPnYePbF5MOkR0Zkly4zKH7s1dE=";
            assert!(legacy_verify(&signing_string, signature));
            library_signs(
                &["(request-target)", "host", "date", "content-type", "digest", "content-length"],
                &signing_string,
            );
            let header = format!(
                r#"keyId="Test",algorithm="rsa-sha256",created=1402170695, expires=1402170699,headers="(request-target) (created) (expires) host date content-type digest content-length",signature="{signature}""#
            );
            let params = CavageHeaderParams::parse(&header).unwrap();
            assert_eq!((params.created, params.expires), (Some(1_402_170_695), Some(1_402_170_699)));
            assert_eq!(params.headers.len(), 8);
        }
    }

    /// The official test values: RFC 9421, Appendix B (the cases of the
    /// algorithms the library speaks: Ed25519; RSA-PSS and HMAC are not
    /// used by ActivityPub servers).
    mod rfc_9421_appendix_b {
        use super::*;

        /// B.1.4 `test-key-ed25519`.
        const TEST_KEY_ED25519: &str = "-----BEGIN PUBLIC KEY-----\nMCowBQYDK2VwAyEAJrQLj5P/89iXES9+vFgrIy29clF9CC/oPPsw3c5D0bs=\n-----END PUBLIC KEY-----\n";
        const BODY: &[u8] = br#"{"hello": "world"}"#;

        /// B.2 `test-request`, with the B.2.6 signature.
        fn test_request() -> http::Request<()> {
            http::Request::post("https://example.com/foo?param=Value&Pet=dog")
                .header("host", "example.com")
                .header("date", "Tue, 20 Apr 2021 02:07:55 GMT")
                .header("content-type", "application/json")
                .header("content-digest", "sha-512=:WZDPaVn/7XgHaAy8pmojAkGWoRx2UFChF41A2svX+TaPm+AbwAgBWnrIiYllu7BNNyealdVLvRwEmTHWXvJwew==:")
                .header("content-length", "18")
                .header(
                    "signature-input",
                    r#"sig-b26=("date" "@method" "@path" "@authority" "content-type" "content-length");created=1618884473;keyid="test-key-ed25519""#,
                )
                .header("signature", "sig-b26=:wqcAqbmYJ2ji2glfAMaRy4gruYYnx2nEFN2HN6jrnDnQCK1u02Gb04v9EDgwUPiu4A0w6vuQv5lIp5WPpBKRCw==:")
                .body(())
                .unwrap()
        }

        #[test]
        fn the_test_request_content_digest() {
            let header = test_request().headers()["content-digest"].to_str().unwrap().to_owned();
            assert_eq!(
                httpsig::verify_any_content_digest_header(&header, BODY, CONTENT_DIGESTS).unwrap(),
                DigestAlgorithm::Sha512
            );
        }

        #[test]
        fn b26_signing_a_request_using_ed25519() {
            let key = httpsig::VerifyingKey::from_pem(TEST_KEY_ED25519).unwrap();
            let mut policy = VerifyPolicy::no_freshness_check();
            policy.rfc9421_required_components = &[];
            let verified = httpsig::verify_with_policy(&test_request(), &policy, Utc::now(), |id| {
                assert_eq!(id, "test-key-ed25519");
                Ok(key.clone())
            })
            .expect("the appendix's signature");
            assert_eq!(
                verified.signature_base(),
                concat!(
                    "\"date\": Tue, 20 Apr 2021 02:07:55 GMT\n",
                    "\"@method\": POST\n",
                    "\"@path\": /foo\n",
                    "\"@authority\": example.com\n",
                    "\"content-type\": application/json\n",
                    "\"content-length\": 18\n",
                    "\"@signature-params\": (\"date\" \"@method\" \"@path\" \"@authority\" \"content-type\" \"content-length\");created=1618884473;keyid=\"test-key-ed25519\"",
                )
            );
            // Not enough for an inbox here: it covers neither the target URI nor the body.
            let read = SignedRequest::read(
                &Method::POST,
                "https://example.com",
                "/foo?param=Value&Pet=dog",
                None,
                test_request().headers(),
                Some(BODY),
                at("Tue, 20 Apr 2021 02:07:55 GMT"),
            );
            assert_eq!(read.unwrap_err(), Rejection::Uncovered("@target-uri".into()));
        }
    }
}

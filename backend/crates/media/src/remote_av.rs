//! Videos and recordings that live on other servers (posts from elsewhere
//! in the fediverse), streamed by this instance.
//!
//! Like the pictures of link previews ([`crate::link_preview::image_proxy`]),
//! they never reach a viewer's app from the other server: clients get a URL
//! of this instance,
//!
//! ```text
//! {public_url}{api_path_prefix}/media/remote-av/{kind}/{signature}/{target}
//! ```
//!
//! `kind` is `video` or `audio`, `target` the original URL in base64url and
//! `signature` a MAC of both under the instance secret, so the route serves
//! only what this instance named. It is not copied or transcoded (as the
//! fediverse's own servers do: Misskey proxies remote files, Mastodon keeps
//! the originals): it is streamed, with the viewer's byte range passed on,
//! so a long video costs neither storage nor transcoding, and nobody
//! elsewhere can make this instance transcode by posting.
//!
//! What may pass: a file whose first bytes are a video or audio container
//! the `infer` crate recognises, of the kind the URL names (remembered a day
//! per URL), at most [`MAX_BYTES`] long, fetched through the egress guard.
//! It is served under the sniffed type (never the other server's), with
//! `nosniff` and a sandboxing CSP, so nothing else can be made of it. The
//! viewer's cookies and headers are not passed on; only a single
//! `bytes=start-[end]` range is.
use std::{
    collections::HashMap,
    ops::Bound,
    sync::{Arc, Mutex},
    time::Duration,
};

use axum::{
    Extension, Router,
    body::Body,
    extract::{Path, State},
    http::{HeaderMap, HeaderValue, StatusCode, header},
    response::{IntoResponse, Response},
    routing::get,
};
use futures::StreamExt as _;
use headers::{ContentRange, HeaderMapExt as _, Range};
use sha2::{Digest as _, Sha256};
use tokuly_core::{
    auth::ClientMeta,
    egress::{self, Policy},
    keys,
    prelude::*,
};
use url::Url;

use crate::{
    Media,
    link_preview::image_proxy::{Origin, client_key, origin_of},
};

/// Where the route is mounted, below the API's own root.
pub const ROUTE: &str = "/media/remote-av";

/// The longest file streamed (its full length, whatever range is asked for).
pub const MAX_BYTES: u64 = 256 * 1024 * 1024;
/// How much of the file is read to tell what it is.
const SNIFF_BYTES: u64 = 4096;
/// How long what a URL turned out to be is remembered, by us and by caches.
const KNOWN_SECONDS: u64 = 24 * 3600;
/// One request to the other server, whole stream included.
const STREAM_TIMEOUT: Duration = Duration::from_secs(15 * 60);
/// Requests one address may make per minute (players ask for many ranges
/// while seeking).
const REQUESTS_PER_MINUTE_PER_CLIENT: u32 = 600;
/// Requests towards one site per minute, across all viewers.
const HOST_REQUESTS_PER_MINUTE: u32 = 1200;
/// Streams open at once in one API process; beyond them, `503`.
pub(crate) const STREAM_SLOTS: usize = 64;
/// Streams one address (per /64) may hold open at once in one process: a
/// player needs one or two while seeking. Without it a single viewer reading
/// slowly could hold every slot for [`STREAM_TIMEOUT`].
const STREAMS_PER_CLIENT: usize = 4;
/// Streams towards one site at once in one process: a site that answers a
/// byte at a time keeps its own share busy, not everyone's.
const STREAMS_PER_HOST: usize = 16;
/// A stream whose server sends nothing for this long is given up.
const READ_TIMEOUT: Duration = Duration::from_secs(30);

const ACCEPT: &str = "video/*,audio/*;q=0.9,*/*;q=0.1";

/// Which a URL is: a video or a recording.
#[derive(Debug, Clone, Copy, PartialEq, Eq)]
pub enum Kind {
    Video,
    Audio,
}

impl Kind {
    fn segment(self) -> &'static str {
        match self {
            Self::Video => "video",
            Self::Audio => "audio",
        }
    }

    fn parse(segment: &str) -> Option<Self> {
        match segment {
            "video" => Some(Self::Video),
            "audio" => Some(Self::Audio),
            _ => None,
        }
    }

    /// The type a file of this kind is served under: sniffed from its first
    /// bytes; `None` when it is not one (an audio container passes as a
    /// video too: a video URL may hold only sound).
    fn admits(self, prefix: &[u8]) -> Option<&'static str> {
        let found = infer::get(prefix)?;
        match (self, found.matcher_type()) {
            (Self::Video, infer::MatcherType::Video) => Some(found.mime_type()),
            (_, infer::MatcherType::Audio) if found.mime_type() != "audio/midi" => Some(found.mime_type()),
            _ => None,
        }
    }
}

const SIGNATURE_LABEL: &str = "media/remote-av";

fn signed_text(kind: Kind, target: &str) -> String {
    format!("{}\n{target}", kind.segment())
}

fn signature(core: &Core, kind: Kind, target: &str) -> String {
    keys::b64url(&core.keys.mac(SIGNATURE_LABEL, signed_text(kind, target).as_bytes())[..18])
}

fn signature_matches(core: &Core, kind: Kind, target: &str, signed: &str) -> bool {
    keys::b64url_decode(signed).is_some_and(|tag| {
        tag.len() == 18 && core.keys.verify_mac(SIGNATURE_LABEL, signed_text(kind, target).as_bytes(), &tag)
    })
}

/// The URL clients get for the video or recording at `target`: a URL of
/// this instance that streams it, the URL itself when it is this
/// instance's own public media, empty for anything else.
pub fn proxy_url(core: &Core, kind: Kind, target: &str) -> String {
    let Some(url) = Url::parse(target).ok().filter(|url| matches!(url.scheme(), "http" | "https")) else {
        return String::new();
    };
    match origin_of(core, &url) {
        Origin::OwnMedia => return target.to_owned(),
        Origin::Own => return String::new(),
        Origin::Elsewhere => {}
    }
    format!(
        "{}{}{ROUTE}/{}/{}/{}",
        core.cfg.public_url(),
        core.cfg.api_path_prefix(),
        kind.segment(),
        signature(core, kind, target),
        keys::b64url(target.as_bytes()),
    )
}

/// The streams of one API process: a guarded client, the open slots, and
/// how many of them each client and each site holds.
pub(crate) struct Streams {
    client: reqwest::Client,
    policy: Policy,
    slots: Arc<tokio::sync::Semaphore>,
    held: Arc<Mutex<HashMap<String, usize>>>,
}

impl Streams {
    pub(crate) fn new(policy: Policy) -> anyhow::Result<Self> {
        let client = egress::client_builder(Some(policy), STREAM_TIMEOUT)
            .read_timeout(READ_TIMEOUT)
            .user_agent(concat!("Tokuly/", env!("CARGO_PKG_VERSION"), " (media)"))
            .build()?;
        Ok(Self {
            client,
            policy,
            slots: Arc::new(tokio::sync::Semaphore::new(STREAM_SLOTS)),
            held: Arc::new(Mutex::new(HashMap::new())),
        })
    }

    /// One more stream held under `key` (a client or a site), unless it
    /// already holds `most`; given back when the hold is dropped.
    fn hold(&self, key: String, most: usize) -> Option<Hold> {
        let mut held = self.held.lock().unwrap_or_else(|poisoned| poisoned.into_inner());
        let count = held.entry(key.clone()).or_insert(0);
        if *count >= most {
            return None;
        }
        *count += 1;
        Some(Hold { held: self.held.clone(), key })
    }
}

/// A stream counted against a client or a site while it is open.
struct Hold {
    held: Arc<Mutex<HashMap<String, usize>>>,
    key: String,
}

impl Drop for Hold {
    fn drop(&mut self) {
        let mut held = self.held.lock().unwrap_or_else(|poisoned| poisoned.into_inner());
        if let Some(count) = held.get_mut(&self.key) {
            *count -= 1;
            if *count == 0 {
                held.remove(&self.key);
            }
        }
    }
}

/// The route; mount it on the API's HTTP router.
pub fn routes(media: Media) -> Router {
    Router::new().route(&format!("{ROUTE}/{{kind}}/{{signature}}/{{target}}"), get(serve)).with_state(media)
}

/// Why there is nothing to stream.
#[derive(Debug, PartialEq, Eq)]
enum Refused {
    /// Not a URL we signed.
    Unknown,
    /// Not a video or recording of that kind, too long, or unreachable.
    Nothing,
    /// Too many requests (this client, that site, or open streams).
    Busy,
}

impl IntoResponse for Refused {
    fn into_response(self) -> Response {
        let (status, cache) = match self {
            Self::Unknown => (StatusCode::NOT_FOUND, "public, max-age=86400"),
            Self::Nothing => (StatusCode::NOT_FOUND, "public, max-age=1800"),
            Self::Busy => (StatusCode::SERVICE_UNAVAILABLE, "no-store"),
        };
        let mut response = status.into_response();
        let headers = response.headers_mut();
        headers.insert(header::CACHE_CONTROL, HeaderValue::from_static(cache));
        if self == Self::Busy {
            headers.insert(header::RETRY_AFTER, HeaderValue::from_static("30"));
        }
        response
    }
}

async fn serve(
    State(media): State<Media>,
    Path((kind, signed, target)): Path<(String, String, String)>,
    client: Option<Extension<ClientMeta>>,
    request: HeaderMap,
) -> Response {
    let client_ip = client.map(|Extension(meta)| meta.ip).unwrap_or_default();
    match media.stream(&kind, &signed, &target, &client_ip, &request).await {
        Ok(response) => response,
        Err(refused) => refused.into_response(),
    }
}

/// The one range a viewer asked for, as passed on: `bytes=start-` or
/// `bytes=start-end`; anything else (several ranges, a suffix) is not
/// passed on, and the whole file is served (as HTTP allows).
fn single_range(request: &HeaderMap) -> Option<Range> {
    // A suffix (`bytes=-500`) needs the length to mean anything: not passed on.
    let raw = request.get(header::RANGE)?.to_str().ok()?;
    if raw.split_once('=').is_none_or(|(_, specs)| specs.trim_start().starts_with('-')) {
        return None;
    }
    let range = request.typed_get::<Range>()?;
    let mut ranges = range.satisfiable_ranges(u64::MAX);
    let first = ranges.next()?;
    if ranges.next().is_some() {
        return None;
    }
    match first {
        (Bound::Included(start), Bound::Unbounded) => Range::bytes(start..).ok(),
        (Bound::Included(start), Bound::Included(end)) if start <= end => Range::bytes(start..=end).ok(),
        _ => None,
    }
}

impl Media {
    async fn stream(
        &self,
        kind: &str,
        signed: &str,
        target: &str,
        client_ip: &str,
        request: &HeaderMap,
    ) -> Result<Response, Refused> {
        let core = &self.core;
        let kind = Kind::parse(kind).ok_or(Refused::Unknown)?;
        let target =
            keys::b64url_decode(target).and_then(|bytes| String::from_utf8(bytes).ok()).ok_or(Refused::Unknown)?;
        if !signature_matches(core, kind, &target, signed) {
            return Err(Refused::Unknown);
        }
        let url = Url::parse(&target).map_err(|_| Refused::Unknown)?;
        if !matches!(origin_of(core, &url), Origin::Elsewhere) {
            return Err(Refused::Unknown);
        }
        let limited = |key: String, per_minute: u32| async move {
            core.cache.rate_limit(&key, per_minute, Duration::from_secs(60)).await.is_err()
        };
        let client = client_key(client_ip);
        if let Some(client) = &client
            && limited(format!("media:remote-av-client:{client}"), REQUESTS_PER_MINUTE_PER_CLIENT).await
        {
            return Err(Refused::Busy);
        }
        let server = format!("{}:{}", url.host_str().unwrap_or_default(), url.port_or_known_default().unwrap_or(0));
        if limited(format!("media:remote-av-host:{server}"), HOST_REQUESTS_PER_MINUTE).await {
            return Err(Refused::Busy);
        }
        // Held while the body streams, given back when it ends or the viewer goes.
        let held_by_client = match client {
            Some(client) => {
                Some(self.streams.hold(format!("client:{client}"), STREAMS_PER_CLIENT).ok_or(Refused::Busy)?)
            }
            None => None,
        };
        let held_by_host = self.streams.hold(format!("host:{server}"), STREAMS_PER_HOST).ok_or(Refused::Busy)?;
        let slot = self.streams.slots.clone().try_acquire_owned().map_err(|_| Refused::Busy)?;

        let content_type = self.content_type(kind, &url).await?;
        let mut outgoing = self.streams.client.get(url.clone()).header(header::ACCEPT, ACCEPT);
        if let Some(range) = single_range(request) {
            let mut headers = HeaderMap::new();
            headers.typed_insert(range);
            outgoing = outgoing.headers(headers);
        }
        let remote = self.fetch(outgoing, &url).await?;
        let status = remote.status();
        // The whole file's length, from either answer: it must be known and small enough.
        let total = match status {
            StatusCode::OK => remote.content_length(),
            StatusCode::PARTIAL_CONTENT => {
                remote.headers().typed_get::<ContentRange>().and_then(|range| range.bytes_len())
            }
            _ => None,
        };
        let Some(total) = total.filter(|total| *total <= MAX_BYTES) else {
            tracing::debug!(
                host = url.host_str().unwrap_or_default(),
                status = status.as_u16(),
                "remote media refused"
            );
            return Err(Refused::Nothing);
        };

        let mut response = Response::builder().status(status);
        let headers = response.headers_mut().expect("a fresh builder");
        headers.insert(header::CONTENT_TYPE, HeaderValue::from_str(&content_type).map_err(|_| Refused::Nothing)?);
        headers.insert(header::ACCEPT_RANGES, HeaderValue::from_static("bytes"));
        if let Some(length) = remote.content_length() {
            headers.insert(header::CONTENT_LENGTH, HeaderValue::from(length));
        }
        if status == StatusCode::PARTIAL_CONTENT
            && let Some(range) = remote.headers().typed_get::<ContentRange>()
        {
            headers.typed_insert(range);
        }
        headers.insert(
            header::CACHE_CONTROL,
            HeaderValue::from_str(&format!("public, max-age={KNOWN_SECONDS}")).expect("ASCII"),
        );
        headers.insert(header::X_CONTENT_TYPE_OPTIONS, HeaderValue::from_static("nosniff"));
        headers.insert(header::CONTENT_SECURITY_POLICY, HeaderValue::from_static("default-src 'none'; sandbox"));
        // The slot is held while the body streams; never more than the file's length.
        let body = remote.bytes_stream().scan(0u64, move |sent, chunk| {
            let _held = (&slot, &held_by_client, &held_by_host);
            let chunk = match chunk {
                Ok(chunk) => chunk,
                Err(error) => return std::future::ready(Some(Err(error))),
            };
            *sent += chunk.len() as u64;
            std::future::ready((*sent <= total).then_some(Ok(chunk)))
        });
        response.body(Body::from_stream(body)).map_err(|_| Refused::Nothing)
    }

    /// Sends a request of ours, through the guard, and checks who answered.
    async fn fetch(&self, request: reqwest::RequestBuilder, url: &Url) -> Result<reqwest::Response, Refused> {
        egress::check_url(url, self.streams.policy).map_err(|_| Refused::Nothing)?;
        let response = request.send().await.map_err(|error| {
            tracing::debug!(host = url.host_str().unwrap_or_default(), error = %error, "remote media unreachable");
            Refused::Nothing
        })?;
        egress::check_peer(&response, self.streams.policy).map_err(|_| Refused::Nothing)?;
        Ok(response)
    }

    /// What the file at `url` is, as served here: sniffed from its first
    /// bytes once, then remembered (a refusal too).
    async fn content_type(&self, kind: Kind, url: &Url) -> Result<String, Refused> {
        let key = format!("media:remote-av-type:{}:{}", kind.segment(), hex::encode(Sha256::digest(url.as_str())));
        if let Ok(Some(known)) = self.core.cache.get_string(&key).await {
            return if known == "-" { Err(Refused::Nothing) } else { Ok(known) };
        }
        let mut head = HeaderMap::new();
        head.typed_insert(Range::bytes(0..SNIFF_BYTES).expect("a valid range"));
        let request = self.streams.client.get(url.clone()).header(header::ACCEPT, ACCEPT).headers(head);
        let found = match self.fetch(request, url).await {
            Ok(mut response) if response.status().is_success() => {
                let prefix = egress::read_capped(&mut response, SNIFF_BYTES as usize).await.unwrap_or_default();
                kind.admits(&prefix)
            }
            _ => None,
        };
        let _ = self.core.cache.set_string(&key, found.unwrap_or("-"), Some(Duration::from_secs(KNOWN_SECONDS))).await;
        found.map(str::to_owned).ok_or(Refused::Nothing)
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    fn range(text: &str) -> Option<String> {
        let mut headers = HeaderMap::new();
        headers.insert(header::RANGE, HeaderValue::from_str(text).unwrap());
        single_range(&headers).map(|range| {
            let mut out = HeaderMap::new();
            out.typed_insert(range);
            out[header::RANGE].to_str().unwrap().to_owned()
        })
    }

    #[test]
    fn a_client_or_a_site_holds_only_its_share_of_the_streams() {
        let streams = Streams::new(Policy::default()).unwrap();
        let held: Vec<Hold> =
            (0..STREAMS_PER_CLIENT).map(|_| streams.hold("client:a".into(), STREAMS_PER_CLIENT).unwrap()).collect();
        assert!(streams.hold("client:a".into(), STREAMS_PER_CLIENT).is_none(), "its share is used up");
        assert!(streams.hold("client:b".into(), STREAMS_PER_CLIENT).is_some(), "not another's");
        drop(held);
        assert!(streams.hold("client:a".into(), STREAMS_PER_CLIENT).is_some(), "given back when they end");
        assert!(streams.held.lock().unwrap().get("client:b").is_none(), "nothing is left counted");
    }

    #[test]
    fn one_plain_range_is_passed_on() {
        assert_eq!(range("bytes=0-").as_deref(), Some("bytes=0-"));
        assert_eq!(range("bytes=100-199").as_deref(), Some("bytes=100-199"));
        // Several ranges, a suffix, nonsense: the whole file instead.
        for other in ["bytes=0-1,5-9", "bytes=-500", "bytes=9-1", "items=0-1", "bytes=x-y"] {
            assert_eq!(range(other), None, "{other}");
        }
    }

    #[test]
    fn only_video_or_audio_of_the_named_kind_passes() {
        // Made with ffmpeg (`tests/fixtures/remote-av`), and two things that are neither.
        let mp4 = include_bytes!("../tests/fixtures/remote-av/tiny.mp4");
        let webm = include_bytes!("../tests/fixtures/remote-av/tiny.webm");
        let mp3 = include_bytes!("../tests/fixtures/remote-av/tiny.mp3");
        let ogg = include_bytes!("../tests/fixtures/remote-av/tiny.ogg");
        let png = b"\x89PNG\r\n\x1a\n\0\0\0\rIHDR";
        let html = b"<!doctype html><script>alert(1)</script>";
        assert_eq!(Kind::Video.admits(mp4), Some("video/mp4"));
        assert_eq!(Kind::Video.admits(webm), Some("video/webm"));
        assert_eq!(Kind::Audio.admits(mp3), Some("audio/mpeg"));
        assert!(Kind::Audio.admits(ogg).is_some_and(|found| found.starts_with("audio/")));
        assert_eq!(Kind::Video.admits(mp3), Some("audio/mpeg"), "a video URL may hold only sound");
        assert_eq!(Kind::Audio.admits(mp4), None, "a recording URL does not serve video");
        for other in [&png[..], &html[..], b""] {
            assert_eq!(Kind::Video.admits(other), None);
            assert_eq!(Kind::Audio.admits(other), None);
        }
    }
}

//! Videos and recordings of other servers, streamed by this instance,
//! against a local server (reached through the test-only loopback switch).
mod support;

use axum::{
    Router,
    extract::Path,
    http::{HeaderMap, HeaderValue, StatusCode, header},
    response::{IntoResponse, Response},
    routing::get,
};
use headers::{ContentRange, HeaderMapExt as _, Range};
use support::*;
use tokio::net::TcpListener;
use tokuly_media::{
    MediaConfig,
    remote_av::{Kind, proxy_url},
};

const MP4: &[u8] = include_bytes!("fixtures/remote-av/tiny.mp4");
const MP3: &[u8] = include_bytes!("fixtures/remote-av/tiny.mp3");

/// Another server: files under a wrong type (we sniff, never believe it),
/// honouring one byte range, and one that claims to be far too long.
async fn other_server() -> String {
    async fn file(Path(name): Path<String>, request: HeaderMap) -> Response {
        let (body, claimed): (&[u8], Option<u64>) = match name.as_str() {
            "clip.mp4" => (MP4, None),
            "song.mp3" => (MP3, None),
            "huge.mp4" => (MP4, Some(10 * 1024 * 1024 * 1024)),
            "page.html" => (b"<!doctype html><script>alert(1)</script>", None),
            _ => return StatusCode::NOT_FOUND.into_response(),
        };
        let total = claimed.unwrap_or(body.len() as u64);
        let mut headers = HeaderMap::new();
        headers.insert(header::CONTENT_TYPE, HeaderValue::from_static("text/html"));
        let Some((start, end)) = request
            .typed_get::<Range>()
            .and_then(|range| range.satisfiable_ranges(body.len() as u64).next())
            .map(|(start, end)| {
                let start = match start {
                    std::ops::Bound::Included(start) => start,
                    _ => 0,
                };
                let end = match end {
                    std::ops::Bound::Included(end) => end.min(body.len() as u64 - 1),
                    _ => body.len() as u64 - 1,
                };
                (start, end)
            })
        else {
            return (headers, body.to_vec()).into_response();
        };
        headers.typed_insert(ContentRange::bytes(start..=end, total).unwrap());
        (StatusCode::PARTIAL_CONTENT, headers, body[start as usize..=end as usize].to_vec()).into_response()
    }
    let listener = TcpListener::bind("127.0.0.1:0").await.expect("bind");
    let origin = format!("http://127.0.0.1:{}", listener.local_addr().unwrap().port());
    tokio::spawn(async move { axum::serve(listener, Router::new().route("/{name}", get(file))).await });
    origin
}

/// This instance's routes on a local port, and a proxy URL pointed there.
async fn this_instance(h: &Harness) -> impl Fn(&str) -> String {
    let listener = TcpListener::bind("127.0.0.1:0").await.expect("bind");
    let origin = format!("http://127.0.0.1:{}", listener.local_addr().unwrap().port());
    let router = h.media.http_routes();
    tokio::spawn(async move { axum::serve(listener, router).await });
    move |proxied: &str| {
        let at = proxied.find("/media/remote-av/").expect("a proxy URL");
        format!("{origin}{}", &proxied[at..])
    }
}

#[tokio::test]
async fn videos_and_recordings_elsewhere_are_streamed_by_this_instance() {
    let h = start_with(MediaConfig { link_preview_allow_loopback: true, ..Default::default() }).await;
    let core = &h.app.core;
    let site = other_server().await;
    let local = this_instance(&h).await;

    let video = proxy_url(core, Kind::Video, &format!("{site}/clip.mp4"));
    assert!(video.starts_with("http://localhost:8080/api/media/remote-av/video/"), "{video}");
    assert!(!video.contains(&site));
    let whole = h.http.get(local(&video)).send().await.unwrap();
    assert_eq!(whole.status(), 200);
    let headers = whole.headers().clone();
    assert_eq!(headers["content-type"], "video/mp4", "sniffed, not the other server's text/html");
    assert_eq!(headers["x-content-type-options"], "nosniff");
    assert_eq!(headers["content-security-policy"], "default-src 'none'; sandbox");
    assert_eq!(headers["accept-ranges"], "bytes");
    assert_eq!(whole.bytes().await.unwrap(), MP4);

    // A player's range is passed on, and answered as a range.
    let part = h.http.get(local(&video)).header("range", "bytes=100-199").send().await.unwrap();
    assert_eq!(part.status(), 206);
    assert_eq!(part.headers()["content-range"], format!("bytes 100-199/{}", MP4.len()));
    assert_eq!(part.bytes().await.unwrap(), &MP4[100..200]);

    let song = proxy_url(core, Kind::Audio, &format!("{site}/song.mp3"));
    let answer = h.http.get(local(&song)).send().await.unwrap();
    assert_eq!(
        (answer.status().as_u16(), answer.headers()["content-type"].clone()),
        (200, HeaderValue::from_static("audio/mpeg"))
    );
}

#[tokio::test]
async fn nothing_else_is_streamed() {
    let h = start_with(MediaConfig { link_preview_allow_loopback: true, ..Default::default() }).await;
    let core = &h.app.core;
    let site = other_server().await;
    let local = this_instance(&h).await;
    let status = |url: String| {
        let http = h.http.clone();
        async move { http.get(url).send().await.unwrap().status().as_u16() }
    };
    // Not a video, a video at a recording's URL, a file too long to stream.
    assert_eq!(status(local(&proxy_url(core, Kind::Video, &format!("{site}/page.html")))).await, 404);
    assert_eq!(status(local(&proxy_url(core, Kind::Audio, &format!("{site}/clip.mp4")))).await, 404);
    let huge = local(&proxy_url(core, Kind::Video, &format!("{site}/huge.mp4")));
    let answer = h.http.get(huge).header("range", "bytes=0-").send().await.unwrap();
    assert_eq!(answer.status(), 404, "its whole length is far beyond what is streamed");
    // Only what this instance signed: another target, another kind, nonsense.
    let signed = local(&proxy_url(core, Kind::Video, &format!("{site}/clip.mp4")));
    let (head, target) = signed.rsplit_once('/').unwrap();
    let elsewhere = tokuly_core::keys::b64url(format!("{site}/song.mp3").as_bytes());
    assert_eq!(status(format!("{head}/{elsewhere}")).await, 404);
    assert_eq!(status(signed.replace("/remote-av/video/", "/remote-av/audio/")).await, 404);
    assert_eq!(status(format!("{head}/{target}x")).await, 404);
    // This instance's own addresses are never streamed; its public media passes as it is.
    assert_eq!(proxy_url(core, Kind::Video, "http://localhost:8080/api/whatever"), "");
    assert_eq!(proxy_url(core, Kind::Video, "javascript:alert(1)"), "");

    // Without the loopback switch, the same file is refused.
    let guarded = start().await;
    let local = this_instance(&guarded).await;
    let url = proxy_url(&guarded.app.core, Kind::Video, &format!("{site}/clip.mp4"));
    assert_eq!(status(local(&url)).await, 404);
}

//! Pulling preview metadata out of an HTML page.
//!
//! The page is tokenized as browsers tokenize it (lol_html, through
//! [`tokuly_core::html`]), whole and in linear time, so unquoted attributes,
//! stray `<` characters, scripts, templates and named entities come out as a
//! browser would show them. Only `<meta>`, `<link>` and `<title>` are read.
//! Mislabelled encodings are common: a preview that is slightly wrong beats
//! none.
use std::ops::ControlFlow;

use encoding_rs::{Encoding, UTF_8};

/// Longest title / description kept (characters).
const MAX_TITLE: usize = 300;
const MAX_DESCRIPTION: usize = 500;

/// Metadata found in a page, before URLs are resolved.
#[derive(Debug, Default, Clone, PartialEq, Eq)]
pub struct PageMeta {
    pub title: String,
    pub description: String,
    pub site_name: String,
    /// As written in the page; may be relative.
    pub image: String,
    pub image_width: i32,
    pub image_height: i32,
    /// As written in the page; may be relative.
    pub favicon: String,
}

/// Decodes a page to text. The charset comes from the `Content-Type` header,
/// else from a `<meta>` declaration near the top, else UTF-8 is assumed
/// (Japanese pages in Shift_JIS or EUC-JP are still common).
pub fn decode(body: &[u8], content_type: &str) -> String {
    let declared = charset_of(content_type).or_else(|| {
        // Declarations are ASCII and must appear early in the document.
        let head = String::from_utf8_lossy(&body[..body.len().min(4096)]).to_ascii_lowercase();
        head.find("charset=").and_then(|at| charset_of(&head[at..]))
    });
    let encoding = declared.and_then(|label| Encoding::for_label(label.as_bytes())).unwrap_or(UTF_8);
    encoding.decode(body).0.into_owned()
}

/// The value after `charset=` in a header value or meta attribute.
fn charset_of(text: &str) -> Option<String> {
    let lower = text.to_ascii_lowercase();
    let after = &lower[lower.find("charset=")? + "charset=".len()..];
    let label: String = after
        .trim_start_matches(['"', '\'', ' '])
        .chars()
        .take_while(|c| c.is_ascii_alphanumeric() || matches!(c, '-' | '_'))
        .collect();
    (!label.is_empty()).then_some(label)
}

/// Collapses whitespace and limits the length (in characters).
fn tidy(text: &str, max_chars: usize) -> String {
    let collapsed = text.split_whitespace().collect::<Vec<_>>().join(" ");
    if collapsed.chars().count() <= max_chars {
        return collapsed;
    }
    let mut cut: String = collapsed.chars().take(max_chars.saturating_sub(1)).collect();
    cut.push('…');
    cut
}

/// How good a `<link rel>` is as a favicon; higher wins.
fn favicon_rank(rel: &str) -> u8 {
    let rel = rel.to_ascii_lowercase();
    if rel.split_whitespace().any(|token| token == "icon") {
        2 // "icon" and "shortcut icon"
    } else if rel.contains("apple-touch-icon") {
        1
    } else {
        0
    }
}

fn set_if_empty(slot: &mut String, value: Option<String>) {
    if slot.is_empty()
        && let Some(value) = value.filter(|v| !v.trim().is_empty())
    {
        *slot = value.trim().to_owned();
    }
}

/// Extracts preview metadata from HTML text. Open Graph wins over Twitter
/// cards, which win over plain `<title>` / `<meta name="description">`.
pub fn extract(html: &str) -> PageMeta {
    let (mut og, mut twitter, mut plain) = (PageMeta::default(), PageMeta::default(), PageMeta::default());
    let mut favicon_best = 0u8;
    let title = tokuly_core::html::scan(html, "meta, link", Some("title"), |tag| {
        let attribute = |name: &str| tag.attr(name).map(str::to_owned);
        match tag.name.as_str() {
            "meta" => {
                let key = tag.attr("property").or_else(|| tag.attr("name")).unwrap_or_default().to_ascii_lowercase();
                let content = attribute("content");
                let number = |value: &Option<String>| {
                    value.as_deref().and_then(|v| v.trim().parse::<i32>().ok()).filter(|n| *n > 0).unwrap_or(0)
                };
                match key.as_str() {
                    "og:title" => set_if_empty(&mut og.title, content),
                    "og:description" => set_if_empty(&mut og.description, content),
                    "og:site_name" => set_if_empty(&mut og.site_name, content),
                    "og:image" | "og:image:url" | "og:image:secure_url" => set_if_empty(&mut og.image, content),
                    "og:image:width" if og.image_width == 0 => og.image_width = number(&content),
                    "og:image:height" if og.image_height == 0 => og.image_height = number(&content),
                    "twitter:title" => set_if_empty(&mut twitter.title, content),
                    "twitter:description" => set_if_empty(&mut twitter.description, content),
                    "twitter:image" | "twitter:image:src" => set_if_empty(&mut twitter.image, content),
                    "description" => set_if_empty(&mut plain.description, content),
                    "application-name" => set_if_empty(&mut plain.site_name, content),
                    _ => {}
                }
            }
            "link" => {
                let rank = tag.attr("rel").map(favicon_rank).unwrap_or(0);
                if rank > favicon_best
                    && let Some(href) = tag.attr("href").filter(|href| !href.trim().is_empty())
                {
                    plain.favicon = href.trim().to_owned();
                    favicon_best = rank;
                }
            }
            _ => {}
        }
        ControlFlow::Continue(())
    });
    plain.title = title.unwrap_or_default();

    let pick = |values: [&String; 3]| values.into_iter().find(|v| !v.is_empty()).cloned().unwrap_or_default();
    let image = pick([&og.image, &twitter.image, &plain.image]);
    // Dimensions only describe the Open Graph image.
    let (image_width, image_height) = if !og.image.is_empty() { (og.image_width, og.image_height) } else { (0, 0) };
    PageMeta {
        title: tidy(&pick([&og.title, &twitter.title, &plain.title]), MAX_TITLE),
        description: tidy(&pick([&og.description, &twitter.description, &plain.description]), MAX_DESCRIPTION),
        site_name: tidy(&pick([&og.site_name, &twitter.site_name, &plain.site_name]), MAX_TITLE),
        image,
        image_width,
        image_height,
        favicon: plain.favicon,
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn open_graph_wins_over_twitter_and_plain_tags() {
        let meta = extract(
            r#"<!DOCTYPE html><html><head>
            <title>Plain &amp; simple</title>
            <meta name="description" content="plain description">
            <meta name="twitter:title" content="Twitter title">
            <meta name="twitter:image" content="/tw.png">
            <meta property="og:title" content="OG &quot;title&quot;">
            <meta property="og:description" content="  spread
                over lines  ">
            <meta property="og:site_name" content="Example">
            <meta property="og:image" content="https://cdn.example.com/a.jpg">
            <meta property="og:image:width" content="1200"><meta property="og:image:height" content="630">
            <link rel="stylesheet" href="/style.css">
            <link rel="apple-touch-icon" href="/touch.png">
            <link rel="shortcut icon" href="/favicon.png">
            </head><body><p>hello</p></body></html>"#,
        );
        assert_eq!(
            meta,
            PageMeta {
                title: "OG \"title\"".into(),
                description: "spread over lines".into(),
                site_name: "Example".into(),
                image: "https://cdn.example.com/a.jpg".into(),
                image_width: 1200,
                image_height: 630,
                favicon: "/favicon.png".into(),
            }
        );
    }

    #[test]
    fn falls_back_to_twitter_then_plain() {
        let meta = extract(
            "<title>\n  Just a title </title><META NAME=twitter:image CONTENT='/tw.png'><meta content=\"desc\" name=description>",
        );
        assert_eq!(
            (meta.title.as_str(), meta.image.as_str(), meta.description.as_str()),
            ("Just a title", "/tw.png", "desc")
        );
        assert_eq!((meta.image_width, meta.image_height), (0, 0));
        assert_eq!(extract("<p>no metadata at all</p>"), PageMeta::default());
    }

    #[test]
    fn scripts_and_broken_markup_do_not_confuse_the_scanner() {
        let meta = extract(
            r#"<script>if (a < b) { document.write('<meta property="og:title" content="injected">'); }</script>
            <style>a > b { content: "<title>nope</title>"; }</style>
            <meta property="og:title" content="a > b">
            <title>Real</title> 1 < 2 <meta name="description" content=unquoted>
            <meta property="og:image" content="unterminated"#,
        );
        assert_eq!(meta.title, "a > b");
        assert_eq!(meta.description, "unquoted");
        assert_eq!(meta.image, "", "an unterminated tag is ignored");
    }

    #[test]
    fn entities_are_decoded() {
        let meta = extract("<title>Tom &amp; Jerry &lt;3 &#12354;&#x3044; &hellip; &mdash; &unknown; &</title>");
        assert_eq!(meta.title, "Tom & Jerry <3 あい … — &unknown; &");
        let meta = extract("<meta property=og:title content='&copy; 2026 &quot;Tokuly&quot;'>");
        assert_eq!(meta.title, "© 2026 \"Tokuly\"");
    }

    #[test]
    fn hostile_markup_is_read_as_a_browser_reads_it() {
        // Comments, templates and attribute tricks do not yield metadata.
        let meta = extract(
            r#"<!-- <meta property="og:title" content="in a comment"> -->
            <textarea><meta property="og:description" content="in a textarea"></textarea>
            <meta property="og:title" content="real" content="second">
            <meta name=description content="x" / >"#,
        );
        assert_eq!(meta.title, "real");
        assert_eq!(meta.description, "x");
        // Inert template contents are not metadata.
        let meta =
            extract("<template><meta property=og:title content=inert></template><meta property=og:title content=real>");
        assert_eq!(meta.title, "real");
        // The whole page is read, in linear time.
        for unit in ["<div>", "<b><i></b></i>", "<table><tr><td>", "<!--", "<a x=\"", "&amp"] {
            let html = unit.repeat(1024 * 1024 / unit.len());
            let started = std::time::Instant::now();
            assert_eq!(extract(&html), PageMeta::default(), "{unit}");
            assert!(started.elapsed() < std::time::Duration::from_secs(5), "{unit}: {:?}", started.elapsed());
        }
        let late = format!("{}<meta property=og:title content=late>", "<div>".repeat(100_000));
        assert_eq!(extract(&late).title, "late");
    }

    #[test]
    fn long_text_is_truncated_on_character_boundaries() {
        let meta = extract(&format!("<title>{}</title>", "あ".repeat(400)));
        assert_eq!(meta.title.chars().count(), 300);
        assert!(meta.title.ends_with('…'));
    }

    #[test]
    fn charset_comes_from_header_or_meta() {
        let (sjis, _, _) = encoding_rs::SHIFT_JIS.encode("<title>日本語のページ</title>");
        assert_eq!(extract(&decode(&sjis, "text/html; charset=Shift_JIS")).title, "日本語のページ");

        let mut page = b"<meta charset=\"euc-jp\">".to_vec();
        page.extend_from_slice(&encoding_rs::EUC_JP.encode("<title>こんにちは</title>").0);
        assert_eq!(extract(&decode(&page, "text/html")).title, "こんにちは");

        assert_eq!(extract(&decode("<title>既定はUTF-8</title>".as_bytes(), "text/html")).title, "既定はUTF-8");
        assert_eq!(charset_of("text/html; charset=\"utf-8\""), Some("utf-8".into()));
        assert_eq!(charset_of("text/html"), None);
    }
}

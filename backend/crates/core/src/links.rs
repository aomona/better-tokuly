//! Links in plain text (chat messages, notes, captions, comments), found by
//! linkify.
//!
//! A link ends at the first character that is not ASCII: Japanese is written
//! without spaces around links, so in 「https://example.com/aを見てw」 the link
//! is `https://example.com/a`. Within that, linkify's rules apply: sentence
//! punctuation after a link (`.`, `,`, `!`, `?`, `:`, `;`) and a closing
//! bracket that was not opened inside it are not part of it. A link glued to
//! a word before it (`xhttps://…`) is not one.
//!
//! The apps find links with linkifyjs (`@tokuly/core/links`), which stops at
//! the same characters (anything not printable ASCII, and `< > " ` |`) and
//! agrees on Japanese text, sentence punctuation and brackets around a link.
//! Both are tested with the same texts, `packages/core/src/links/cases.json`;
//! the cases where the two libraries' rules differ (a trailing `*` or `%`, a
//! `)` or `'` inside a path, hosts no browser opens, IPv6 literals) say so there.

use std::ops::Range;

use linkify::{LinkFinder, LinkKind};

/// The `http(s)` links in `text`, as byte ranges, in order.
pub fn http_links(text: &str) -> impl Iterator<Item = Range<usize>> + '_ {
    links(text, true).filter(|range| has_http_scheme(&text[range.clone()]))
}

/// The links in `text` with any scheme (`ftp://…`) or none (`example.com/a`,
/// `www.example.jp`), as byte ranges, in order. Without a scheme linkify takes
/// anything shaped like a domain (`next.js`); callers judge the host.
pub fn links_and_domains(text: &str) -> impl Iterator<Item = Range<usize>> + '_ {
    links(text, false)
}

/// If an `http(s)` link starts at the beginning of `chars`, how many
/// characters it has. For scanners that walk a text character by character;
/// the caller checks that the character before is not part of a word.
pub fn http_link_at(chars: &[char]) -> Option<usize> {
    // A link is ASCII without spaces, so it lies within this prefix.
    let candidate: String = chars.iter().take_while(|c| c.is_ascii_graphic()).collect();
    if !has_http_scheme(&candidate) {
        return None;
    }
    http_links(&candidate).next().filter(|link| link.start == 0).map(|link| link.end)
}

fn has_http_scheme(text: &str) -> bool {
    let starts = |scheme: &str| text.get(..scheme.len()).is_some_and(|start| start.eq_ignore_ascii_case(scheme));
    (starts("https://") || starts("http://")) && text.len() > "http://".len()
}

fn links(text: &str, must_have_scheme: bool) -> impl Iterator<Item = Range<usize>> + '_ {
    let mut finder = LinkFinder::new();
    finder.kinds(&[LinkKind::Url]).url_must_have_scheme(must_have_scheme).url_can_be_iri(false);
    ascii_runs(text).flat_map(move |run| {
        let links: Vec<Range<usize>> = finder
            .links(&text[run.clone()])
            .map(|link| run.start + link.start()..run.start + link.end())
            .filter(|link| !text[..link.start].ends_with(|c: char| c.is_ascii_alphanumeric()))
            .collect();
        links
    })
}

/// The maximal runs of ASCII characters in `text`, as byte ranges.
fn ascii_runs(text: &str) -> impl Iterator<Item = Range<usize>> + '_ {
    text.split(|c: char| !c.is_ascii()).filter(|run| !run.is_empty()).map(move |run| {
        let start = run.as_ptr() as usize - text.as_ptr() as usize;
        start..start + run.len()
    })
}

#[cfg(test)]
mod tests {
    use super::*;

    fn http(text: &str) -> Vec<&str> {
        http_links(text).map(|range| &text[range]).collect()
    }

    /// The texts both finders are tested with: this one and the apps'
    /// (`packages/core/src/links`). Where the libraries differ the case gives
    /// `server` and `apps` apart.
    #[test]
    fn the_shared_cases() {
        let shared: serde_json::Value =
            serde_json::from_str(include_str!("../../../../packages/core/src/links/cases.json")).unwrap();
        let cases = shared["cases"].as_array().unwrap();
        assert!(cases.len() > 30);
        for case in cases {
            let text = case["text"].as_str().unwrap();
            let expected: Vec<&str> = case
                .get("server")
                .or_else(|| case.get("links"))
                .and_then(serde_json::Value::as_array)
                .unwrap_or_else(|| panic!("{text:?} has no expected links"))
                .iter()
                .map(|link| link.as_str().unwrap())
                .collect();
            assert_eq!(http(text), expected, "{text:?}");
        }
    }

    #[test]
    fn links_end_where_japanese_text_starts() {
        assert_eq!(http("見て https://example.com/a?b=1。すごい"), ["https://example.com/a?b=1"]);
        assert_eq!(http("これhttps://youtu.be/dQw4w9WgXcQ見て！"), ["https://youtu.be/dQw4w9WgXcQ"]);
        assert_eq!(
            http("「https://example.com/a」、https://example.com/b。"),
            ["https://example.com/a", "https://example.com/b"]
        );
        assert_eq!(http("https://example.com/aを見てw"), ["https://example.com/a"]);
        assert_eq!(http("（https://example.com/x）"), ["https://example.com/x"]);
    }

    #[test]
    fn punctuation_and_brackets_follow_the_text() {
        assert_eq!(http("(see http://Example.com/x)."), ["http://Example.com/x"]);
        assert_eq!(
            http("wiki: https://en.wikipedia.org/wiki/Rust_(programming_language)!"),
            ["https://en.wikipedia.org/wiki/Rust_(programming_language)"]
        );
        assert_eq!(http("HTTPS://Example.com/x, next"), ["HTTPS://Example.com/x"]);
        assert_eq!(
            http("<https://example.com/a>\"https://example.com/b\""),
            ["https://example.com/a", "https://example.com/b"]
        );
    }

    #[test]
    fn only_http_links_standing_on_their_own() {
        assert!(http("xhttps://example.com https:// http:// ftp://example.com example.com").is_empty());
        assert!(http("no link here").is_empty());
        let found: Vec<&str> = links_and_domains("ftp://a.example 見てねexample.com/x。")
            .map(|r| &"ftp://a.example 見てねexample.com/x。"[r])
            .collect();
        assert_eq!(found, ["ftp://a.example", "example.com/x"]);
    }

    #[test]
    fn a_link_at_the_start_of_characters() {
        let chars = |text: &str| text.chars().collect::<Vec<_>>();
        assert_eq!(http_link_at(&chars("https://example.com/a。次")), Some(21));
        assert_eq!(http_link_at(&chars("https://example.com/a, next")), Some(21));
        assert_eq!(http_link_at(&chars("[x](https://e.example/b)")), None);
        assert_eq!(http_link_at(&chars("https://e.example/b)")), Some(19));
        assert_eq!(http_link_at(&chars("http://")), None);
    }

    #[test]
    fn scanning_stays_linear() {
        let garbage = "http://a(".repeat(20_000) + &"https://".repeat(20_000) + &"a.".repeat(50_000);
        let started = std::time::Instant::now();
        let _ = http_links(&garbage).count();
        let _ = links_and_domains(&garbage).count();
        assert!(started.elapsed() < std::time::Duration::from_secs(2));
    }
}

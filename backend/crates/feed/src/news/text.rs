//! Turning feed markup into plain text.
//!
//! Titles and summaries in feeds are HTML more often than not, sometimes
//! escaped twice. Clients show them as text, and the search index stores
//! them, so what leaves this module must be text and nothing else:
//!
//! - the markup is parsed as browsers parse it (html5ever, through
//!   `scraper`), character references included; tags and comments are gone,
//!   and whatever is inside `<script>`, `<style>` and similar elements is
//!   dropped entirely;
//! - references are decoded once, by the parser, so `&lt;b&gt;` comes out as
//!   the four characters `<b>` and not as a tag;
//! - control characters are removed and white space collapsed.
//!
//! Anything still inside a tag when the input ends is dropped by the parser
//! rather than leaked as text.

use std::ops::ControlFlow;

use ego_tree::iter::Edge;
use scraper::{Html, Node};

/// The most of a piece of markup that is parsed; the rest is not read. Titles
/// and summaries are cut far shorter anyway, and the parsing algorithm takes
/// time that grows with the square of the nesting depth (html5ever does not
/// cap it as browsers do): the cap keeps every input cheap.
pub const MAX_MARKUP_BYTES: usize = 32 * 1024;

/// The first [`MAX_MARKUP_BYTES`] of `input`, parsed as a fragment.
fn parse(input: &str) -> Html {
    Html::parse_fragment(&input[..input.floor_char_boundary(MAX_MARKUP_BYTES)])
}

/// Elements whose content is not text for readers.
const DROPPED_ELEMENTS: &[&str] =
    &["script", "style", "noscript", "template", "iframe", "object", "svg", "math", "head", "title"];
/// Elements that end a line or a block: they become a space.
const BREAKING_ELEMENTS: &[&str] = &[
    "br",
    "p",
    "div",
    "li",
    "ul",
    "ol",
    "tr",
    "td",
    "th",
    "table",
    "h1",
    "h2",
    "h3",
    "h4",
    "h5",
    "h6",
    "blockquote",
    "pre",
    "hr",
    "section",
    "article",
    "header",
    "footer",
    "figure",
    "figcaption",
    "dd",
    "dt",
    "dl",
    "img",
];

/// The text of a fragment of markup: text nodes outside the dropped
/// elements, with a space for every breaking element. The tree is walked
/// without recursion, so deep nesting costs no stack.
fn markup_text(fragment: &Html) -> String {
    let mut text = String::new();
    let mut dropped = 0usize;
    for edge in fragment.tree.root().traverse() {
        let (node, opening) = match edge {
            Edge::Open(node) => (node, true),
            Edge::Close(node) => (node, false),
        };
        match node.value() {
            Node::Element(element) if DROPPED_ELEMENTS.contains(&element.name()) => {
                if opening {
                    dropped += 1;
                } else {
                    dropped -= 1;
                    text.push(' ');
                }
            }
            Node::Element(element) if dropped == 0 && BREAKING_ELEMENTS.contains(&element.name()) => text.push(' '),
            Node::Text(chunk) if dropped == 0 && opening => text.push_str(chunk),
            _ => {}
        }
    }
    text
}

/// Single spaces, no control characters, no leading or trailing space.
pub fn collapse(input: &str) -> String {
    let cleaned: String =
        input.chars().map(|c| if c.is_control() || c == '\u{a0}' || c == '\u{3000}' { ' ' } else { c }).collect();
    cleaned.split_whitespace().collect::<Vec<_>>().join(" ")
}

/// The plain text of a piece of feed markup.
pub fn html_to_text(input: &str) -> String {
    let once = markup_text(&parse(input));
    // Feeds that escape their HTML twice leave tags behind after one round
    // (even `<html>`, which a fragment parser drops: the tokenizer sees it).
    let text = if tokuly_core::html::has_markup(&once) { markup_text(&parse(&once)) } else { once };
    collapse(&text)
}

/// At most `max` characters, cut at a character boundary with an ellipsis.
pub fn truncate(text: &str, max: usize) -> String {
    match text.char_indices().nth(max) {
        Some((cut, _)) => format!("{}…", text[..cut].trim_end()),
        None => text.to_owned(),
    }
}

/// The first `<img src>` of a piece of markup, as written. The whole body is
/// read (a tokenizer, no tree: linear whatever the nesting), template
/// contents left out.
pub fn first_image(html: &str) -> Option<String> {
    let mut src = None;
    tokuly_core::html::scan(html, "img[src]", None, |img| {
        src = img.attr("src").map(str::trim).filter(|src| !src.is_empty()).map(str::to_owned);
        if src.is_some() { ControlFlow::Break(()) } else { ControlFlow::Continue(()) }
    });
    src
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn tags_are_removed_and_blocks_become_spaces() {
        assert_eq!(html_to_text("<p>Hello <b>world</b></p><p>Second&nbsp;line</p>"), "Hello world Second line");
        assert_eq!(html_to_text("一行目<br/>二行目<br>三行目"), "一行目 二行目 三行目");
        assert_eq!(html_to_text("<a href=\"https://example.com/?a=1&amp;b=2\">link</a> text"), "link text");
        assert_eq!(html_to_text("no markup at all"), "no markup at all");
        assert_eq!(html_to_text(""), "");
    }

    #[test]
    fn scripts_styles_and_comments_leave_nothing_behind() {
        assert_eq!(html_to_text("before<script>alert('x < y')</script>after"), "before after");
        assert_eq!(html_to_text("a<STYLE type=\"text/css\">p { color: red }</STYLE>b"), "a b");
        assert_eq!(html_to_text("a<!-- <b>hidden</b> -->b"), "ab");
        assert_eq!(html_to_text("a<iframe src=\"https://evil.example\">fallback</iframe>b"), "a b");
        // `</scripty>` is not the end of the script.
        assert_eq!(html_to_text("a<script>1</scripty>2</script>b"), "a b");
    }

    #[test]
    fn broken_markup_never_leaks_as_text() {
        // Unterminated tags, scripts and comments swallow the rest.
        assert_eq!(html_to_text("safe <img src=\"x\" onerror=\"alert(1)"), "safe");
        assert_eq!(html_to_text("safe <script>alert(1)"), "safe");
        assert_eq!(html_to_text("safe <!-- never closed"), "safe");
        // A `>` inside a quoted attribute does not end the tag.
        assert_eq!(html_to_text("<a title=\"a > b\" href=\"#\">x</a>y"), "xy");
        assert_eq!(html_to_text("<img alt='1 > 0'>ok"), "ok");
    }

    #[test]
    fn stray_angle_brackets_are_text() {
        assert_eq!(html_to_text("1 < 2 and 3 > 2"), "1 < 2 and 3 > 2");
        assert_eq!(html_to_text("a <- b"), "a <- b");
        assert_eq!(html_to_text("x<3"), "x<3");
    }

    #[test]
    fn references_are_decoded_once_after_the_markup_is_gone() {
        assert_eq!(html_to_text("Tom &amp; Jerry &lt;3"), "Tom & Jerry <3");
        assert_eq!(html_to_text("&#12354;&#x3044;&#X3046;"), "あいう");
        assert_eq!(
            html_to_text("&quot;quoted&quot; &hellip; &unknown; &; & alone"),
            "\"quoted\" … &unknown; &; & alone"
        );
        // An escaped ampersand followed by `lt;` is text, not a second reference.
        assert_eq!(html_to_text("&amp;lt;"), "&lt;");
        // References to nothing are replaced, as browsers do.
        assert_eq!(html_to_text("&#0;&#xD800;&#99999999;"), "\u{FFFD}\u{FFFD}\u{FFFD}");
        // Every named reference is known, not only a list of common ones.
        assert_eq!(html_to_text("&frac12; &hearts; &Aring;"), "½ ♥ Å");
    }

    #[test]
    fn hostile_markup_leaves_text_only() {
        assert_eq!(html_to_text("a<svg><script>alert(1)</script><title>t</title></svg>b"), "a b");
        assert_eq!(html_to_text("a<!--> b"), "a b");
        assert_eq!(html_to_text("a<noscript><p>x</p></noscript><template><b>y</b></template>b"), "a b");
        assert_eq!(html_to_text("<p onclick=\"x\">ok</p></p></div></body>"), "ok");
        // Deep nesting costs no stack; the parser's worst cases stay cheap
        // because only the first part is read.
        let deep = "<div><span>".repeat(2_000) + "deep" + &"</span></div>".repeat(2_000);
        assert_eq!(html_to_text(&deep), "deep");
        for unit in ["<div>", "<b><i></b></i>", "<table><tr><td>", "<!--", "<<a href='>", "&amp;&#x;"] {
            let html = unit.repeat(1024 * 1024 / unit.len());
            let started = std::time::Instant::now();
            let _ = html_to_text(&html);
            let _ = first_image(&html);
            assert!(started.elapsed() < std::time::Duration::from_secs(3), "{unit}: {:?}", started.elapsed());
        }
        assert_eq!(html_to_text(&format!("{}<b>late</b>", " ".repeat(MAX_MARKUP_BYTES))), "");
        // An image is found anywhere in a body, outside templates.
        let body =
            format!("<template><img src=inert.png></template>{}<img src=late.png>", "<p>text</p>".repeat(10_000));
        assert_eq!(first_image(&body).as_deref(), Some("late.png"));
    }

    #[test]
    fn double_escaped_html_is_cleaned_too() {
        // What is left after one round still forms markup: the feed escaped
        // its HTML twice, so a second round strips it.
        assert_eq!(html_to_text("&lt;p&gt;Hello&lt;/p&gt;"), "Hello");
        assert_eq!(html_to_text("&lt;html&gt;hello&lt;/html&gt;"), "hello");
        assert_eq!(html_to_text("&lt;script&gt;alert(1)&lt;/script&gt;after"), "after");
        assert_eq!(html_to_text("&lt;p&gt;Tom &amp;amp; Jerry&lt;/p&gt;"), "Tom & Jerry");
        // No markup after one round: references are not decoded again.
        assert_eq!(html_to_text("&amp;lt;b&amp;gt;bold&amp;lt;/b&amp;gt;"), "&lt;b&gt;bold&lt;/b&gt;");
    }

    #[test]
    fn white_space_and_control_characters_are_normalized() {
        assert_eq!(html_to_text("  a\n\n b\t\tc\u{0007}d\u{3000}e\u{a0}f "), "a b c d e f");
        assert_eq!(collapse("\u{0000}x\r\ny"), "x y");
    }

    #[test]
    fn truncation_respects_characters() {
        assert_eq!(truncate("こんにちは世界", 5), "こんにちは…");
        assert_eq!(truncate("short", 10), "short");
        assert_eq!(truncate("word then cut", 5), "word…");
        assert_eq!(truncate("", 3), "");
    }

    #[test]
    fn the_first_image_of_a_body_is_found() {
        assert_eq!(
            first_image("<p>text</p><img class=\"a\" src=\"https://cdn.example/a.jpg?x=1&amp;y=2\"><img src='b.png'>")
                .as_deref(),
            Some("https://cdn.example/a.jpg?x=1&y=2")
        );
        assert_eq!(first_image("<IMG SRC='/relative/pic.png' alt=x>").as_deref(), Some("/relative/pic.png"));
        assert_eq!(first_image("<img src=unquoted.gif>").as_deref(), Some("unquoted.gif"));
        assert_eq!(first_image("<img data-src=\"lazy.jpg\" alt=\"no src\">"), None);
        assert_eq!(first_image("<p>no images</p> 1 < 2"), None);
        assert_eq!(first_image("<img src=\"\">"), None);
    }
}

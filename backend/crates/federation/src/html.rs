//! Another server's HTML (a post's `content`, an actor's `summary`) as
//! plain text and links. Pure functions, no I/O.
//!
//! Nothing of the markup survives: tags are dropped and only their meaning
//! for reading is kept — paragraphs (`<p>`, `<div>`, headings, list items,
//! quotes), line breaks (`<br>`) and links (`<a href>` with an `http(s)`
//! URL; the label is its text). What a browser would never show is dropped
//! with everything inside it (`<script>`, `<style>`, `<template>`, `<head>`
//! …), and so is every attribute but a link's `href` — event handlers,
//! styles and classes mean nothing here. Entities are decoded once; the
//! result is text the clients render as text, never as HTML.
use url::Url;

/// One piece of a paragraph.
#[derive(Debug, Clone, PartialEq, Eq)]
pub enum Inline {
    /// Plain text; `\n` is a line break.
    Text(String),
    Link {
        url: String,
        label: String,
    },
}

/// A text read out of HTML: its paragraphs, and the same as plain text.
#[derive(Debug, Clone, Default, PartialEq, Eq)]
pub struct Text {
    pub paragraphs: Vec<Vec<Inline>>,
    pub plain: String,
}

/// The longest text kept of a post (characters; the rest is cut with `…`).
pub const MAX_TEXT_CHARS: usize = 5000;
/// The longest link kept as a link (longer ones stay text).
const MAX_LINK_BYTES: usize = 2048;

/// Elements whose content is never text to read.
const HIDDEN: &[&str] = &[
    "script",
    "style",
    "template",
    "head",
    "title",
    "noscript",
    "iframe",
    "object",
    "embed",
    "svg",
    "math",
    "textarea",
    "select",
    "button",
    "video",
    "audio",
    "canvas",
    "picture",
    "map",
    "frame",
    "frameset",
    "noembed",
    "noframes",
    "xmp",
    "plaintext",
];
/// Elements that start and end a paragraph.
const BLOCKS: &[&str] = &[
    "p",
    "div",
    "h1",
    "h2",
    "h3",
    "h4",
    "h5",
    "h6",
    "li",
    "ul",
    "ol",
    "blockquote",
    "pre",
    "section",
    "article",
    "header",
    "footer",
    "aside",
    "table",
    "tr",
    "hr",
    "dl",
    "dt",
    "dd",
    "figure",
    "figcaption",
];

/// A tag as the tokenizer read it.
struct Tag {
    name: String,
    closing: bool,
    href: Option<String>,
}

/// Reads the tag starting after `<` at `rest`; `None` when it is not one
/// (a stray `<` is text). Returns the tag and what follows it.
fn read_tag(rest: &str) -> Option<(Tag, &str)> {
    let (closing, body) = match rest.strip_prefix('/') {
        Some(body) => (true, body),
        None => (false, rest),
    };
    let name_len = body.find(|c: char| !c.is_ascii_alphanumeric()).unwrap_or(body.len());
    if name_len == 0 || !body.as_bytes()[0].is_ascii_alphabetic() {
        return None;
    }
    let name = body[..name_len].to_ascii_lowercase();
    let mut attrs = &body[name_len..];
    let mut href = None;
    // Attributes, quoted values may hold `>`.
    loop {
        attrs = attrs.trim_start_matches(|c: char| c.is_whitespace() || c == '/');
        if attrs.is_empty() {
            return None;
        }
        if let Some(after) = attrs.strip_prefix('>') {
            return Some((Tag { name, closing, href }, after));
        }
        let key_len = attrs.find(|c: char| c.is_whitespace() || matches!(c, '=' | '>' | '/')).unwrap_or(attrs.len());
        let key = attrs[..key_len].to_ascii_lowercase();
        attrs = attrs[key_len..].trim_start();
        let mut value = None;
        if let Some(after) = attrs.strip_prefix('=') {
            let after = after.trim_start();
            let (text, remaining) = match after.chars().next() {
                Some(quote @ ('"' | '\'')) => {
                    let inner = &after[1..];
                    let end = inner.find(quote)?;
                    (&inner[..end], &inner[end + 1..])
                }
                _ => {
                    let end = after.find(|c: char| c.is_whitespace() || c == '>').unwrap_or(after.len());
                    (&after[..end], &after[end..])
                }
            };
            value = Some(text);
            attrs = remaining;
        }
        if key == "href" && href.is_none() {
            href = value.map(decode_entities);
        }
        if key_len == 0 && value.is_none() {
            // Something that is no attribute: skip a character.
            let mut chars = attrs.chars();
            chars.next();
            attrs = chars.as_str();
        }
    }
}

/// Decodes the entities of a text once (`&amp;lt;` is `&lt;`).
fn decode_entities(text: &str) -> String {
    let mut out = String::with_capacity(text.len());
    let mut rest = text;
    while let Some(start) = rest.find('&') {
        out.push_str(&rest[..start]);
        rest = &rest[start..];
        let end = rest[1..].find(|c: char| !c.is_ascii_alphanumeric() && c != '#').map(|i| i + 1);
        let decoded = end.filter(|end| rest[*end..].starts_with(';')).and_then(|end| {
            let entity = &rest[1..end];
            let c = match entity {
                "amp" => Some('&'),
                "lt" => Some('<'),
                "gt" => Some('>'),
                "quot" => Some('"'),
                "apos" => Some('\''),
                "nbsp" => Some(' '),
                _ => {
                    let number = entity.strip_prefix('#')?;
                    let code = match number.strip_prefix(['x', 'X']) {
                        Some(hex) => u32::from_str_radix(hex, 16).ok()?,
                        None => number.parse().ok()?,
                    };
                    char::from_u32(code).filter(|c| *c != '\0')
                }
            }?;
            Some((c, end + 1))
        });
        match decoded {
            Some((c, len)) => {
                out.push(c);
                rest = &rest[len..];
            }
            None => {
                out.push('&');
                rest = &rest[1..];
            }
        }
    }
    out.push_str(rest);
    out
}

/// Characters never kept from another server's text: controls (but the
/// line break) and the direction overrides and isolates that make text
/// read as something else.
fn is_unwanted(c: char) -> bool {
    (c.is_control() && c != '\n') || matches!(c, '\u{202A}'..='\u{202E}' | '\u{2066}'..='\u{2069}')
}

/// An `http(s)` URL with a host, as a link may point to.
fn link_url(href: &str) -> Option<String> {
    if href.len() > MAX_LINK_BYTES {
        return None;
    }
    let url = Url::parse(href.trim()).ok()?;
    (matches!(url.scheme(), "http" | "https")
        && url.host_str().is_some()
        && url.username().is_empty()
        && url.password().is_none())
    .then(|| url.to_string())
}

/// Builds the paragraphs while the HTML is read.
#[derive(Default)]
struct Builder {
    paragraphs: Vec<Vec<Inline>>,
    current: Vec<Inline>,
    /// Whitespace was seen since the last character.
    space: bool,
    /// The link being read: its URL and label so far.
    link: Option<(String, String)>,
}

impl Builder {
    fn push_text(&mut self, text: &str) {
        for c in text.chars() {
            if c.is_whitespace() {
                self.space = true;
                continue;
            }
            if is_unwanted(c) {
                continue;
            }
            let pending_space = std::mem::take(&mut self.space) && !self.at_line_start();
            let target = match &mut self.link {
                Some((_, label)) => label,
                None => {
                    if !matches!(self.current.last(), Some(Inline::Text(_))) {
                        self.current.push(Inline::Text(String::new()));
                    }
                    let Some(Inline::Text(text)) = self.current.last_mut() else { unreachable!() };
                    text
                }
            };
            if pending_space {
                target.push(' ');
            }
            target.push(c);
        }
    }

    fn at_line_start(&self) -> bool {
        match (&self.link, self.current.last()) {
            (Some((_, label)), _) => label.is_empty() && self.current.is_empty(),
            (None, None) => true,
            (None, Some(Inline::Text(text))) => text.is_empty() || text.ends_with('\n'),
            (None, Some(Inline::Link { .. })) => false,
        }
    }

    fn line_break(&mut self) {
        self.end_link();
        self.space = false;
        match self.current.last_mut() {
            Some(Inline::Text(text)) => text.push('\n'),
            _ => self.current.push(Inline::Text("\n".into())),
        }
    }

    fn start_link(&mut self, href: Option<String>) {
        self.end_link();
        if let Some(url) = href.as_deref().and_then(link_url) {
            // The space before the link belongs to the text before it.
            if std::mem::take(&mut self.space) && !self.at_line_start() {
                match self.current.last_mut() {
                    Some(Inline::Text(text)) => text.push(' '),
                    _ => self.current.push(Inline::Text(" ".into())),
                }
            }
            self.link = Some((url, String::new()));
        }
    }

    fn end_link(&mut self) {
        if let Some((url, label)) = self.link.take() {
            let label = if label.is_empty() { url.clone() } else { label };
            self.current.push(Inline::Link { url, label });
        }
    }

    fn end_paragraph(&mut self) {
        self.end_link();
        self.space = false;
        // A paragraph does not end in line breaks, and an empty one is none.
        while let Some(Inline::Text(text)) = self.current.last_mut() {
            let trimmed = text.trim_end_matches('\n').len();
            text.truncate(trimmed);
            if !text.is_empty() {
                break;
            }
            self.current.pop();
        }
        if !self.current.is_empty() {
            self.paragraphs.push(std::mem::take(&mut self.current));
        }
    }

    fn finish(mut self) -> Text {
        self.end_paragraph();
        cap(self.paragraphs)
    }
}

/// Cuts the paragraphs to [`MAX_TEXT_CHARS`] and writes the plain text.
fn cap(paragraphs: Vec<Vec<Inline>>) -> Text {
    let mut left = MAX_TEXT_CHARS;
    let mut kept = Vec::new();
    'paragraphs: for paragraph in paragraphs {
        let mut pieces = Vec::new();
        for piece in paragraph {
            let len = match &piece {
                Inline::Text(text) => text.chars().count(),
                Inline::Link { label, .. } => label.chars().count(),
            };
            if len > left {
                if let Inline::Text(text) = piece {
                    pieces.push(Inline::Text(text.chars().take(left).collect::<String>() + "…"));
                } else {
                    pieces.push(Inline::Text("…".into()));
                }
                kept.push(pieces);
                break 'paragraphs;
            }
            left -= len;
            pieces.push(piece);
        }
        kept.push(pieces);
    }
    let plain = kept
        .iter()
        .map(|paragraph| {
            paragraph
                .iter()
                .map(|piece| match piece {
                    Inline::Text(text) => text.as_str(),
                    Inline::Link { label, .. } => label.as_str(),
                })
                .collect::<String>()
        })
        .collect::<Vec<_>>()
        .join("\n\n");
    Text { paragraphs: kept, plain }
}

/// Reads another server's HTML.
pub fn read(html: &str) -> Text {
    let mut out = Builder::default();
    let mut rest = html;
    // Inside a hidden element: its name, and how deeply it nests in itself.
    let mut hidden: Option<(String, usize)> = None;
    while !rest.is_empty() {
        let Some(start) = rest.find('<') else {
            if hidden.is_none() {
                out.push_text(&decode_entities(rest));
            }
            break;
        };
        if hidden.is_none() {
            out.push_text(&decode_entities(&rest[..start]));
        }
        let after = &rest[start + 1..];
        // Comments and declarations (`<!-- -->`, `<!DOCTYPE>`, `<?xml?>`) say nothing.
        if let Some(comment) = after.strip_prefix("!--") {
            rest = comment.find("-->").map_or("", |end| &comment[end + 3..]);
            continue;
        }
        if after.starts_with(['!', '?']) {
            rest = after.find('>').map_or("", |end| &after[end + 1..]);
            continue;
        }
        let Some((tag, remaining)) = read_tag(after) else {
            // A tag that never ends (no `>`, or a quote never closed) runs to
            // the end of the input, as a browser reads it: nothing after it is
            // text. Read on from the next `<` instead, every one would be
            // looked for to the end again: a time that grows with the square
            // of the input's length.
            if after.strip_prefix('/').unwrap_or(after).starts_with(|c: char| c.is_ascii_alphabetic()) {
                break;
            }
            if hidden.is_none() {
                out.push_text("<");
            }
            rest = after;
            continue;
        };
        rest = remaining;
        if let Some((name, depth)) = &mut hidden {
            if *name == tag.name {
                if tag.closing {
                    *depth -= 1;
                    if *depth == 0 {
                        hidden = None;
                    }
                } else {
                    *depth += 1;
                }
            }
            continue;
        }
        let name = tag.name.as_str();
        if HIDDEN.contains(&name) {
            if !tag.closing {
                hidden = Some((tag.name, 1));
            }
            continue;
        }
        match name {
            "br" => out.line_break(),
            "a" if tag.closing => out.end_link(),
            "a" => out.start_link(tag.href),
            "img" => {}
            _ if BLOCKS.contains(&name) => out.end_paragraph(),
            _ => {}
        }
    }
    out.finish()
}

/// Another server's HTML as one line of plain text, at most `max` characters
/// (an actor's profile text).
pub fn plain(html: &str, max: usize) -> String {
    let text = read(html).plain;
    let mut out: String = text.chars().take(max).collect();
    if text.chars().count() > max {
        out.push('…');
    }
    out
}

#[cfg(test)]
mod tests {
    use super::*;

    fn text(value: &str) -> Inline {
        Inline::Text(value.into())
    }

    fn link(url: &str, label: &str) -> Inline {
        Inline::Link { url: url.into(), label: label.into() }
    }

    #[test]
    fn paragraphs_breaks_and_links_are_kept() {
        let read = read(
            r#"<p>こんにちは<br>二行目 &amp; <b>太字</b></p><p><a href="https://m.example/@bob" class="u-url mention">@<span>bob</span></a> 見て <a href="https://x.example/a?b=1&amp;c=2" rel="nofollow">https://x.example/a…</a></p>"#,
        );
        assert_eq!(
            read.paragraphs,
            [
                vec![text("こんにちは\n二行目 & 太字")],
                vec![
                    link("https://m.example/@bob", "@bob"),
                    text(" 見て "),
                    link("https://x.example/a?b=1&c=2", "https://x.example/a…")
                ],
            ]
        );
        assert_eq!(read.plain, "こんにちは\n二行目 & 太字\n\n@bob 見て https://x.example/a…");
    }

    #[test]
    fn scripts_styles_and_handlers_leave_nothing() {
        let read = read(
            r#"<script>alert(1)</script><style>p{display:none}</style><p onclick="alert(2)" style="color:red">ok<img src=x onerror="alert(3)"></p><template><p>hidden</p></template><svg><script>alert(4)</script></svg><!-- <p>comment</p> -->"#,
        );
        assert_eq!(read.paragraphs, [vec![text("ok")]]);
        assert!(!read.plain.contains("alert"));
        // Nested hidden elements end where they end.
        assert_eq!(read_plain("<noscript><noscript>a</noscript>b</noscript>c"), "c");
        // A hidden element that never ends hides the rest.
        assert_eq!(read_plain("ok<script>alert(1)"), "ok");
    }

    fn read_plain(html: &str) -> String {
        read(html).plain
    }

    #[test]
    fn only_web_links_are_links() {
        for href in [
            "javascript:alert(1)",
            "JaVaScRiPt:alert(1)",
            "data:text/html,<script>",
            "vbscript:x",
            "/relative",
            "https://user:pw@x.example/",
            "",
        ] {
            let read = read(&format!(r#"<a href="{href}">label</a>"#));
            assert_eq!(read.paragraphs, [vec![text("label")]], "{href}");
        }
        // Entities cannot smuggle a scheme in.
        assert_eq!(read(r#"<a href="&#106;avascript:alert(1)">x</a>"#).paragraphs, [vec![text("x")]]);
        // A link without a label shows its URL.
        assert_eq!(
            read(r#"<a href="https://x.example/"></a>"#).paragraphs,
            [vec![link("https://x.example/", "https://x.example/")]]
        );
    }

    #[test]
    fn markup_in_text_stays_text() {
        // Escaped markup is decoded once into text, never read as tags.
        assert_eq!(read_plain("&lt;script&gt;alert(1)&lt;/script&gt;"), "<script>alert(1)</script>");
        assert_eq!(read_plain("a < b &amp;lt; c"), "a < b &lt; c");
        assert_eq!(read_plain("x &#0; &#x110000; &bogus; y"), "x &#0; &#x110000; &bogus; y");
        // Direction overrides and controls go.
        assert_eq!(read_plain("evil\u{202E}txt.exe\u{0007}"), "eviltxt.exe");
        // Attribute values may hold `>`.
        assert_eq!(read_plain(r#"<span title="a>b">c</span>"#), "c");
    }

    #[test]
    fn a_tag_that_never_ends_ends_the_text() {
        assert_eq!(read_plain("ok <b"), "ok");
        assert_eq!(read_plain(r#"ok <a href="https://x.example/>more <b>bold</b>"#), "ok");
        // Not a tag: still text.
        assert_eq!(read_plain("1 < 2 and 3 </ 4"), "1 < 2 and 3 </ 4");
    }

    #[test]
    fn hostile_markup_takes_linear_time() {
        // Each of these made every `<` look to the end of the input again.
        for unit in ["<a", "<a x='>'", "<a x=\"", "</b"] {
            let html = unit.repeat(256 * 1024 / unit.len());
            let start = std::time::Instant::now();
            let _ = read(&html);
            assert!(start.elapsed() < std::time::Duration::from_secs(2), "{unit}: {:?}", start.elapsed());
        }
    }

    #[test]
    fn long_texts_are_cut() {
        let long = "あ".repeat(MAX_TEXT_CHARS + 10);
        let read = read(&format!("<p>{long}</p><p>more</p>"));
        assert_eq!(read.paragraphs.len(), 1);
        assert_eq!(read.plain.chars().count(), MAX_TEXT_CHARS + 1);
        assert!(read.plain.ends_with('…'));
        assert_eq!(plain("<p>abcdef</p>", 3), "abc…");
    }
}

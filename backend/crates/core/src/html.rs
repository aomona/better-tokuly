//! Reading tags out of pages fetched from outside (link previews, `rel="me"`
//! checks, feed bodies) with lol_html, a streaming tokenizer: no tree is
//! built, so the time is linear in the page whatever its nesting, and the
//! whole page can be read. Comments, `<script>`, `<style>` and other raw text
//! are tokenized as browsers do, and what sits inside a `<template>` (inert,
//! never shown) is skipped.
use std::{cell::Cell, cell::RefCell, ops::ControlFlow, rc::Rc};

use lol_html::{HtmlRewriter, Settings, element, end_tag, errors::RewritingError, text};

/// A start tag: its lower-case name and its attributes, character
/// references decoded.
#[derive(Debug, Clone, Default, PartialEq, Eq)]
pub struct StartTag {
    pub name: String,
    pub attributes: Vec<(String, String)>,
}

impl StartTag {
    /// The value of attribute `name` (lower case).
    pub fn attr(&self, name: &str) -> Option<&str> {
        self.attributes.iter().find(|(key, _)| key == name).map(|(_, value)| value.as_str())
    }
}

/// Calls `on_tag` with every start tag matching the CSS `selector` (as lol_html
/// supports it: `meta`, `a[href]`, `meta, link`) outside `<template>`, in
/// document order, until it answers `Break`. Also gives the text of the first
/// element matching `text_of` (e.g. `title`), references decoded.
pub fn scan(
    html: &str,
    selector: &str,
    text_of: Option<&str>,
    mut on_tag: impl FnMut(&StartTag) -> ControlFlow<()>,
) -> Option<String> {
    let in_template = Rc::new(Cell::new(0usize));
    let stopped = Cell::new(false);
    let text = RefCell::new(None::<String>);
    let reading_text = Rc::new(Cell::new(false));
    let mut handlers = vec![element!("template", |el| {
        in_template.set(in_template.get() + 1);
        let in_template = in_template.clone();
        if el.can_have_content() {
            el.on_end_tag(end_tag!(move |_| {
                in_template.set(in_template.get().saturating_sub(1));
                Ok(())
            }))?;
        }
        Ok(())
    })];
    handlers.push(element!(selector, |el| {
        if in_template.get() == 0 && !stopped.get() {
            let tag = StartTag {
                name: el.tag_name(),
                attributes: el
                    .attributes()
                    .iter()
                    .map(|attribute| (attribute.name(), decode(&attribute.value())))
                    .collect(),
            };
            stopped.set(on_tag(&tag).is_break());
        }
        Ok(())
    }));
    if let Some(text_of) = text_of {
        handlers.push(element!(text_of, |el| {
            if in_template.get() == 0 && text.borrow().is_none() && el.can_have_content() {
                *text.borrow_mut() = Some(String::new());
                reading_text.set(true);
                let reading_text = reading_text.clone();
                el.on_end_tag(end_tag!(move |_| {
                    reading_text.set(false);
                    Ok(())
                }))?;
            }
            Ok(())
        }));
        handlers.push(text!(text_of, |chunk| {
            if reading_text.get()
                && let Some(text) = text.borrow_mut().as_mut()
            {
                text.push_str(chunk.as_str());
            }
            Ok(())
        }));
    }
    let settings = handlers.into_iter().fold(Settings::new(), Settings::append_element_content_handler);
    let result: Result<(), RewritingError> = (|| {
        let mut rewriter = HtmlRewriter::new(settings, |_: &[u8]| {});
        rewriter.write(html.as_bytes())?;
        rewriter.end()
    })();
    // A page the tokenizer gives up on (over its memory limit) keeps what was found.
    if let Err(error) = result {
        tracing::debug!(%error, "stopped reading a page");
    }
    text.into_inner().map(|text| decode(&text))
}

/// Whether `text` holds markup: any tag (even `<html>`, which a fragment
/// parser drops) or comment.
pub fn has_markup(text: &str) -> bool {
    let found = Cell::new(false);
    let settings = Settings::new()
        .append_element_content_handler(element!("*", |_| {
            found.set(true);
            Ok(())
        }))
        .append_document_content_handler(lol_html::doc_comments!(|_| {
            found.set(true);
            Ok(())
        }));
    let mut rewriter = HtmlRewriter::new(settings, |_: &[u8]| {});
    let _ = rewriter.write(text.as_bytes()).and_then(|()| rewriter.end());
    found.get()
}

/// Decodes character references (`&amp;`, `&#12354;`, `&hellip;`).
fn decode(text: &str) -> String {
    html_escape::decode_html_entities(text).into_owned()
}

#[cfg(test)]
mod tests {
    use super::*;

    fn tags(html: &str, selector: &str) -> Vec<StartTag> {
        let mut found = Vec::new();
        scan(html, selector, None, |tag| {
            found.push(tag.clone());
            ControlFlow::Continue(())
        });
        found
    }

    #[test]
    fn start_tags_with_decoded_attributes() {
        let found = tags(r#"<META Property="og:title" CONTENT="Tom &amp; Jerry &hellip; &#x3042;"><a href=x>"#, "meta");
        assert_eq!(found.len(), 1);
        assert_eq!(found[0].name, "meta");
        assert_eq!(found[0].attr("property"), Some("og:title"));
        assert_eq!(found[0].attr("content"), Some("Tom & Jerry … あ"));
    }

    #[test]
    fn what_a_browser_does_not_show_is_not_read() {
        let html = r#"<!-- <a href="c"> --><script>document.write('<a href="s">')</script>
            <style>a { content: "<a href='y'>" }</style><textarea><a href="t"></textarea>
            <template><a href="inert"><template></template><a href="inert2"></template>
            <a href="real">"#;
        let hrefs: Vec<String> = tags(html, "a[href]").iter().map(|t| t.attr("href").unwrap().to_owned()).collect();
        assert_eq!(hrefs, ["real"]);
    }

    #[test]
    fn the_first_text_and_stopping_early() {
        let mut seen = 0;
        let title = scan("<title>A &amp; B</title><title>second</title><p><p>", "p", Some("title"), |_| {
            seen += 1;
            ControlFlow::Break(())
        });
        assert_eq!(title.as_deref(), Some("A & B"));
        assert_eq!(seen, 1);
    }

    #[test]
    fn markup_is_any_tag_or_comment() {
        assert!(has_markup("<html>hello</html>") && has_markup("a<!-- x -->") && has_markup("<p>x"));
        assert!(!has_markup("1 < 2 and 3 > 2") && !has_markup("x<3") && !has_markup("&lt;b&gt;"));
    }

    #[test]
    fn whole_pages_in_linear_time() {
        for unit in ["<div>", "<b><i></b></i>", "<table><tr><td>", "<!--", "<a x=\"", "&amp", "<template>"] {
            let html = unit.repeat(2 * 1024 * 1024 / unit.len()) + "<a href=late>";
            let started = std::time::Instant::now();
            let _ = tags(&html, "a[href]");
            assert!(started.elapsed() < std::time::Duration::from_secs(5), "{unit}: {:?}", started.elapsed());
        }
        let late = " ".repeat(1024 * 1024) + "<a href=late>";
        assert_eq!(tags(&late, "a[href]").len(), 1);
    }
}

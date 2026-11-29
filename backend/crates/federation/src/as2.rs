//! ActivityStreams 2.0 as other servers send it: the checks a document
//! must pass to be read here, and the reading of the values AS2 lets be
//! written several ways. CI runs the W3C test documents
//! (`tests/fixtures/activitystreams`, from `w3c/activitystreams`) against
//! both: every document of the corpus is taken and read, every known-bad
//! one refused.
//!
//! Documents are read as compacted JSON, the way Mastodon and Misskey read
//! them, without JSON-LD processing: expansion drops every term a sender
//! did not define in its `@context` (many leave them out), cannot preload
//! the per-server contexts some servers name, and would run on every
//! delivery. A document without `@context` is AS2 too (AS2 Core §2.1); one
//! that names contexts must name AS2's.
//!
//! The checks cover the properties this server reads, as the vocabulary
//! defines their values: `id`, `href` and `url` are absolute IRIs,
//! references are an IRI (or a term), an object or a list of them,
//! natural-language values are strings or maps keyed by well-formed
//! language tags (BCP 47 syntax as Unicode locale identifiers, through
//! `icu_locale_core`: private-use-only tags such as `x-…` are not), `type` is one
//! or more strings, and collections keep their kind (`items` or
//! `orderedItems`, pages as `first`). Extension properties are left alone.
//!
//! A language tag is not looked up in the IANA registry: a snapshot of it
//! in a crate goes stale, and a language registered since (`tok`, which
//! Mastodon offers) would refuse the whole post. That is the one place the
//! W3C corpus asks for more (see the tests).
use icu_locale_core::Locale;
use serde_json::Value;

use crate::documents::PUBLIC;

/// The public collection, as the three spellings AS2 allows.
const PUBLIC_COMPACT: &[&str] = &[PUBLIC, "as:Public", "Public"];

/// How deep embedded objects are followed.
const MAX_DEPTH: usize = 16;

/// Why a document is not ActivityStreams this server reads.
#[derive(Debug, Clone, PartialEq, Eq)]
pub struct Invalid(pub &'static str);

impl std::fmt::Display for Invalid {
    fn fmt(&self, f: &mut std::fmt::Formatter<'_>) -> std::fmt::Result {
        f.write_str(self.0)
    }
}

/// Properties whose values are objects or links, by IRI or embedded.
const REFERENCES: &[&str] = &[
    "actor",
    "anyOf",
    "attachment",
    "attributedTo",
    "audience",
    "bcc",
    "bto",
    "cc",
    "context",
    "current",
    "describes",
    "first",
    "generator",
    "icon",
    "image",
    "inReplyTo",
    "instrument",
    "items",
    "last",
    "location",
    "next",
    "object",
    "oneOf",
    "orderedItems",
    "origin",
    "partOf",
    "preview",
    "prev",
    "relationship",
    "replies",
    "result",
    "subject",
    "tag",
    "target",
    "to",
];

/// Natural-language properties, each with its map form.
const NATURAL: &[(&str, &str)] = &[("content", "contentMap"), ("name", "nameMap"), ("summary", "summaryMap")];

/// Paging properties of a collection: a page or a link to one.
const PAGES: &[&str] = &["first", "last", "current", "next", "prev"];

/// Parses and checks a document.
pub fn parse(bytes: &[u8]) -> Result<Value, Invalid> {
    let document: Value = serde_json::from_slice(bytes).map_err(|_| Invalid("not JSON"))?;
    check(&document)?;
    Ok(document)
}

/// Checks a parsed document (see the module documentation).
pub fn check(document: &Value) -> Result<(), Invalid> {
    let Value::Object(fields) = document else { return Err(Invalid("not an object")) };
    if let Some(context) = fields.get("@context") {
        check_context(context)?;
    }
    check_object(document, 0)
}

fn check_context(context: &Value) -> Result<(), Invalid> {
    let entries = match context {
        Value::Array(entries) => entries.iter().collect(),
        single => vec![single],
    };
    let mut as2 = false;
    for entry in entries {
        match entry {
            Value::String(iri) => {
                as2 |= matches!(
                    iri.trim_end_matches('#'),
                    "https://www.w3.org/ns/activitystreams" | "http://www.w3.org/ns/activitystreams"
                );
            }
            Value::Object(_) => {}
            _ => return Err(Invalid("@context is not a context")),
        }
    }
    if as2 { Ok(()) } else { Err(Invalid("@context does not name ActivityStreams")) }
}

fn check_object(value: &Value, depth: usize) -> Result<(), Invalid> {
    let Value::Object(fields) = value else { return Ok(()) };
    if depth > MAX_DEPTH {
        return Err(Invalid("nested too deep"));
    }
    if let Some(id) = fields.get("id").filter(|id| !id.is_null()) {
        id.as_str().filter(|id| is_iri(id)).ok_or(Invalid("id is not an IRI"))?;
    }
    if let Some(kind) = fields.get("type") {
        let fine = match kind {
            Value::String(kind) => !kind.is_empty(),
            Value::Array(kinds) => {
                !kinds.is_empty() && kinds.iter().all(|kind| kind.as_str().is_some_and(|k| !k.is_empty()))
            }
            _ => false,
        };
        if !fine {
            return Err(Invalid("type is not one or more names"));
        }
    }
    for (plain, map) in NATURAL {
        // The plain property may hold a language map too (JSON-LD reads both).
        match fields.get(*plain) {
            None | Some(Value::Null | Value::String(_)) => {}
            Some(entries @ Value::Object(_)) => check_language_map(entries)?,
            Some(_) => return Err(Invalid("a natural-language value is not text")),
        }
        match fields.get(*map) {
            None | Some(Value::Null) => {}
            Some(entries @ Value::Object(_)) => check_language_map(entries)?,
            Some(_) => return Err(Invalid("a language map is not a map")),
        }
    }
    if let Some(href) = fields.get("href").filter(|href| !href.is_null()) {
        href.as_str().filter(|href| is_iri(href)).ok_or(Invalid("href is not an IRI"))?;
    }
    if let Some(url) = fields.get("url") {
        for item in values(url) {
            match item {
                Value::String(url) if is_iri(url) => {}
                Value::Object(_) => check_object(item, depth + 1)?,
                _ => return Err(Invalid("url is not an IRI or a link")),
            }
        }
    }
    for name in REFERENCES {
        let Some(reference) = fields.get(*name) else { continue };
        for item in values(reference) {
            match item {
                // An IRI, a compact one (`as:Public`) or a vocabulary term (`IsFollowing`).
                Value::String(iri) if !iri.is_empty() => {}
                Value::Object(_) => check_object(item, depth + 1)?,
                _ => return Err(Invalid("a reference is not an IRI, an object or a link")),
            }
        }
    }
    let ordered = has_type(value, "OrderedCollection") || has_type(value, "OrderedCollectionPage");
    let unordered = has_type(value, "Collection") || has_type(value, "CollectionPage");
    if ordered && fields.contains_key("items") {
        return Err(Invalid("an ordered collection lists items"));
    }
    if unordered && !ordered && fields.contains_key("orderedItems") {
        return Err(Invalid("an unordered collection lists orderedItems"));
    }
    if ordered || unordered {
        for page in PAGES.iter().filter_map(|name| fields.get(*name)) {
            let is_page = ["CollectionPage", "OrderedCollectionPage", "Link"].iter().any(|kind| has_type(page, kind));
            if page.is_object() && page.get("type").is_some() && !is_page {
                return Err(Invalid("a collection's page is not a page"));
            }
        }
    }
    Ok(())
}

fn check_language_map(map: &Value) -> Result<(), Invalid> {
    for (language, text) in map.as_object().into_iter().flatten() {
        if language.parse::<Locale>().is_err() {
            return Err(Invalid("a language map names no language tag"));
        }
        if !(text.is_string() || text.is_null()) {
            return Err(Invalid("a natural-language value is not text"));
        }
    }
    Ok(())
}

/// The values of a property that may be one value or a list (nulls left out).
pub fn values(value: &Value) -> Vec<&Value> {
    match value {
        Value::Array(items) => items.iter().filter(|item| !item.is_null()).collect(),
        Value::Null => Vec::new(),
        single => vec![single],
    }
}

/// Whether `text` is an absolute IRI.
fn is_iri(text: &str) -> bool {
    url::Url::parse(text).is_ok()
}

/// Whether the object's `type` names `kind` (one name or a list).
pub fn has_type(object: &Value, kind: &str) -> bool {
    match &object["type"] {
        Value::String(name) => name == kind,
        Value::Array(names) => names.iter().any(|name| name == kind),
        _ => false,
    }
}

/// The first of the object's types this server knows, in `known`'s order.
pub fn type_among<'a>(object: &Value, known: &[&'a str]) -> Option<&'a str> {
    known.iter().copied().find(|kind| has_type(object, kind))
}

/// The ID a reference names: an IRI, an object's `id`, a link's `href`.
pub fn id_of(value: &Value) -> Option<&str> {
    value.as_str().or_else(|| value["id"].as_str()).or_else(|| value["href"].as_str())
}

/// The IDs a reference that may be a list names (`to`, `cc`, `tag`…).
pub fn ids_of(value: &Value) -> Vec<&str> {
    values(value).into_iter().filter_map(id_of).collect()
}

/// Whether the object is addressed to everyone (to or cc the public collection).
pub fn is_public(object: &Value) -> bool {
    [&object["to"], &object["cc"]].into_iter().flat_map(ids_of).any(|id| PUBLIC_COMPACT.contains(&id))
}

/// A natural-language value (`content`, `name`, `summary`): the plain
/// string, else the first entry of its map (`contentMap`…), with the
/// language that entry names.
pub fn text<'a>(object: &'a Value, property: &str) -> Option<(&'a str, Option<&'a str>)> {
    if let Some(text) = object[property].as_str() {
        return Some((text, None));
    }
    let first = |map: &'a Value| {
        map.as_object()?.iter().find_map(|(language, text)| Some((text.as_str()?, Some(language.as_str()))))
    };
    let map = NATURAL.iter().find(|(plain, _)| *plain == property).map(|(_, map)| *map)?;
    first(&object[property]).or_else(|| first(&object[map]))
}

/// The language of a natural-language value: the first key of its map.
pub fn language<'a>(object: &'a Value, property: &str) -> Option<&'a str> {
    let map = NATURAL.iter().find(|(plain, _)| *plain == property).map(|(_, map)| *map)?;
    [&object[property], &object[map]].into_iter().find_map(|map| map.as_object()?.keys().next().map(String::as_str))
}

/// The URLs of `url`: IRIs, and the `href` of links (in order).
pub fn urls(object: &Value) -> Vec<&str> {
    ids_of(&object["url"])
}

/// A time another server gave (`xsd:dateTime`), if it is one.
pub fn time_of(value: &Value) -> Option<chrono::DateTime<chrono::Utc>> {
    chrono::DateTime::parse_from_rfc3339(value.as_str()?).ok().map(|time| time.with_timezone(&chrono::Utc))
}

#[cfg(test)]
mod tests {
    use std::{fs, path::Path};

    use serde_json::json;

    use super::*;

    /// The corpus document that is not JSON (see its README).
    const NOT_JSON: &[&str] = &["vocabulary-ex196-jsonld.json"];

    fn corpus(dir: &str) -> Vec<(String, Vec<u8>)> {
        let dir = Path::new(env!("CARGO_MANIFEST_DIR")).join("tests/fixtures/activitystreams").join(dir);
        let mut documents: Vec<(String, Vec<u8>)> = fs::read_dir(dir)
            .unwrap()
            .map(|entry| entry.unwrap().path())
            .filter(|path| path.extension().is_some_and(|ext| ext == "json"))
            .map(|path| (path.file_name().unwrap().to_string_lossy().into_owned(), fs::read(&path).unwrap()))
            .collect();
        documents.sort();
        documents
    }

    /// Every object of a document, embedded ones included.
    fn objects(value: &Value, found: &mut Vec<Value>) {
        match value {
            Value::Object(fields) => {
                found.push(value.clone());
                fields.values().for_each(|field| objects(field, found));
            }
            Value::Array(items) => items.iter().for_each(|item| objects(item, found)),
            _ => {}
        }
    }

    #[test]
    fn the_w3c_test_documents_are_taken_and_read() {
        let documents = corpus("");
        assert!(documents.len() > 200, "the corpus is there");
        for (name, bytes) in documents {
            if NOT_JSON.contains(&name.as_str()) {
                assert_eq!(parse(&bytes), Err(Invalid("not JSON")), "{name}");
                continue;
            }
            let document = parse(&bytes).unwrap_or_else(|e| panic!("{name}: {e}"));
            let mut found = Vec::new();
            objects(&document, &mut found);
            for object in &found {
                // Plain or mapped, a natural-language value reads.
                for (plain, map) in NATURAL {
                    let mapped = |value: &Value| value.as_object().is_some_and(|map| !map.is_empty());
                    let written = object[*plain].is_string() || mapped(&object[*plain]) || mapped(&object[*map]);
                    assert_eq!(text(object, plain).is_some(), written, "{name}: {plain} of {object}");
                }
                // An IRI or a link, a URL reads.
                if !object["url"].is_null() {
                    assert!(!urls(object).is_empty(), "{name}: url of {object}");
                }
                // Every reference that names something reads as its ID.
                for property in REFERENCES {
                    let named = values(&object[*property])
                        .into_iter()
                        .filter(|value| value.is_string() || value["id"].is_string() || value["href"].is_string())
                        .count();
                    assert_eq!(ids_of(&object[*property]).len(), named, "{name}: {property} of {object}");
                }
                // One type or several, each reads.
                for kind in values(&object["type"]).into_iter().filter_map(Value::as_str) {
                    assert!(has_type(object, kind), "{name}: {kind}");
                }
            }
        }
    }

    /// Known-bad corpus documents taken on purpose (see the module
    /// documentation and the fixtures' README): a well-formed language tag
    /// not in the registry (`sp`) refuses nothing here.
    const TAKEN_ON_PURPOSE: &[&str] = &["namemap-as-name.json"];

    #[test]
    fn the_w3c_known_bad_documents_are_refused() {
        let documents = corpus("fail");
        assert_eq!(documents.len(), 20, "the corpus is there");
        for (name, bytes) in documents {
            let taken = parse(&bytes).is_ok();
            assert_eq!(taken, TAKEN_ON_PURPOSE.contains(&name.as_str()), "{name}");
        }
    }

    #[test]
    fn languages_registered_after_any_snapshot_are_taken() {
        // Toki Pona, registered in 2022 and offered by Mastodon; others Mastodon sends.
        for language in ["tok", "zh-TW", "pt-BR", "und", "ja", "zgh"] {
            let note = json!({ "type": "Note", "contentMap": { language: "<p>o</p>" } });
            assert_eq!(check(&note), Ok(()), "{language}");
            assert_eq!(text(&note, "content"), Some(("<p>o</p>", Some(language))));
        }
    }

    #[test]
    fn values_written_several_ways_read_the_same() {
        let plain = json!({ "content": "<p>hi</p>", "url": "https://m.example/@a/1", "to": PUBLIC });
        let mapped = json!({
            "contentMap": { "ja": "<p>hi</p>" },
            "url": [{ "type": "Link", "href": "https://m.example/@a/1", "mediaType": "text/html" }],
            "cc": ["as:Public"],
        });
        for object in [&plain, &mapped] {
            assert_eq!(text(object, "content").map(|(text, _)| text), Some("<p>hi</p>"));
            assert_eq!(urls(object), ["https://m.example/@a/1"]);
            assert!(is_public(object));
        }
        assert_eq!(text(&mapped, "content").unwrap().1, Some("ja"));
        assert!(has_type(&json!({ "type": ["Note", "Article"] }), "Article"));
        assert_eq!(type_among(&json!({ "type": ["x:Thing", "Note"] }), &["Note", "Question"]), Some("Note"));
        assert_eq!(
            ids_of(&json!([{ "id": "https://m.example/a" }, "https://m.example/b", null])),
            ["https://m.example/a", "https://m.example/b"]
        );
    }

    #[test]
    fn what_servers_send_passes() {
        // Mastodon's and Misskey's habits: nulls, extension properties, inline contexts.
        let note = json!({
            "@context": ["https://www.w3.org/ns/activitystreams", { "ostatus": "http://ostatus.org#", "sensitive": "as:sensitive" }],
            "id": "https://m.example/users/a/statuses/1",
            "type": "Note",
            "summary": null,
            "inReplyTo": null,
            "content": "<p>x</p>",
            "contentMap": { "ja": "<p>x</p>" },
            "sensitive": false,
            "_misskey_content": "x",
            "attachment": [{ "type": "Document", "mediaType": "image/png", "url": "https://m.example/a.png", "name": null, "focalPoint": [0.0, 0.0] }],
            "tag": [{ "type": "Mention", "href": "https://m.example/users/b", "name": "@b" }, { "type": "Emoji", "name": ":x:", "icon": { "type": "Image", "url": "https://m.example/x.png" } }],
            "replies": { "type": "Collection", "first": { "type": "CollectionPage", "items": [] } },
        });
        assert_eq!(check(&note), Ok(()));
        // An embedded object without a context, and a key document's own context.
        assert_eq!(check(&json!({ "type": "Person", "id": "https://m.example/users/a" })), Ok(()));
    }

    #[test]
    fn what_is_not_as2_is_refused() {
        for bad in [
            json!({ "@context": "https://schema.org", "type": "Person" }),
            json!({ "type": "Note", "id": "notes/1" }),
            json!({ "type": "Note", "content": { "de-419-DE": "x" } }),
            json!({ "type": "Note", "contentMap": { "en_US-x-": "x" } }),
            json!({ "type": "Create", "object": 3 }),
            json!({ "type": "Create", "object": { "type": "Note", "url": "relative/path" } }),
            json!({ "type": [] }),
        ] {
            assert!(check(&bad).is_err(), "{bad}");
        }
        let mut deep = json!({ "type": "Note" });
        for _ in 0..40 {
            deep = json!({ "type": "Create", "object": deep });
        }
        assert_eq!(check(&deep), Err(Invalid("nested too deep")));
    }
}

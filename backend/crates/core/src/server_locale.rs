//! Catalogs for server-authored copy. Existing localized event payloads are independent.
use std::{collections::BTreeMap, sync::LazyLock};

use icu_locale_core::Locale;
use serde::Deserialize;

#[derive(Deserialize)]
struct Metadata {
    active: bool,
    rtl: bool,
}

pub struct Catalog {
    pub language: &'static str,
    pub direction: &'static str,
    strings: BTreeMap<String, String>,
}

const SOURCES: &[(&str, &str, &str)] = &{
    macro_rules! locales {
        ($($tag:literal),+) => {
            [$((
                $tag,
                include_str!(concat!("../../../../packages/i18n/src/locales/", $tag, ".json")),
                include_str!(concat!("../locales/", $tag, ".json")),
            )),+]
        };
    }
    locales!("ja", "en", "zh-Hans", "hi", "es", "ar", "fr", "bn", "pt-BR", "id", "ur", "ru", "de", "pcm", "arz")
};

static CATALOGS: LazyLock<BTreeMap<&'static str, Catalog>> = LazyLock::new(|| {
    SOURCES
        .iter()
        .filter_map(|&(language, metadata, strings)| {
            let metadata: Metadata = serde_json::from_str(metadata).expect("locale metadata is valid JSON");
            metadata.active.then(|| {
                let direction = if metadata.rtl { "rtl" } else { "ltr" };
                let strings = serde_json::from_str(strings).expect("locale catalog is valid JSON");
                (language, Catalog { language, direction, strings })
            })
        })
        .collect()
});

fn choices(locale: &str) -> [Option<&'static str>; 2] {
    let Ok(locale) = Locale::try_from_str(&locale.trim().replace('_', "-")) else {
        return [None, None];
    };
    let language = locale.id.language.as_str();
    let script = locale.id.script.as_ref().map(|s| s.as_str());
    let region = locale.id.region.as_ref().map(|r| r.as_str());
    let primary = match language {
        "zh" | "cmn" => match script {
            Some("Hans") => "zh-Hans",
            Some(_) => return [None, None],
            None if matches!(region, Some("TW" | "HK" | "MO")) => return [None, None],
            None => "zh-Hans",
        },
        "pt" => "pt-BR",
        "arz" => return [Some("arz"), Some("ar")],
        "ar" if region == Some("EG") => return [Some("arz"), Some("ar")],
        "in" => "id",
        code => return [SOURCES.iter().find_map(|&(tag, _, _)| (tag == code).then_some(tag)), None],
    };
    [Some(primary), None]
}

/// Unavailable locales use English. Regional preferences share the UI's catalog choices.
pub fn catalog(locale: &str) -> &'static Catalog {
    choices(locale).into_iter().flatten().find_map(|tag| CATALOGS.get(tag)).unwrap_or_else(|| &CATALOGS["en"])
}

impl Catalog {
    pub fn text(&self, key: &str) -> &str {
        self.strings.get(key).or_else(|| CATALOGS["en"].strings.get(key)).map(String::as_str).unwrap_or("")
    }

    /// One pass over the template: braces in a supplied name or address stay literal.
    pub fn format(&self, key: &str, values: &[(&str, &str)]) -> String {
        let mut template = self.text(key);
        let mut result = String::with_capacity(template.len());
        while let Some((prefix, rest)) = template.split_once('{') {
            result.push_str(prefix);
            let Some((name, suffix)) = rest.split_once('}') else {
                result.push('{');
                result.push_str(rest);
                return result;
            };
            if let Some((_, value)) = values.iter().find(|(parameter, _)| *parameter == name) {
                if self.direction == "rtl" {
                    result.push('\u{2068}');
                    result.push_str(value);
                    result.push('\u{2069}');
                } else {
                    result.push_str(value);
                }
            } else {
                result.push('{');
                result.push_str(name);
                result.push('}');
            }
            template = suffix;
        }
        result.push_str(template);
        result
    }
}

#[cfg(test)]
mod tests {
    use std::collections::BTreeSet;

    use super::*;

    fn placeholders(text: &str) -> BTreeSet<&str> {
        text.split('{').skip(1).filter_map(|s| s.split_once('}').map(|(key, _)| key)).collect()
    }

    #[test]
    fn every_active_server_catalog_has_the_same_keys_and_placeholders() {
        let english = &CATALOGS["en"].strings;
        for (language, Catalog { strings, .. }) in CATALOGS.iter() {
            assert_eq!(strings.keys().collect::<Vec<_>>(), english.keys().collect::<Vec<_>>(), "{language}");
            for (key, reference) in english {
                assert!(!strings[key].trim().is_empty(), "{language} {key}");
                assert_eq!(placeholders(&strings[key]), placeholders(reference), "{language} {key}");
            }
        }
    }

    #[test]
    fn rtl_templates_isolate_interpolated_text() {
        let rtl = Catalog {
            language: "ar",
            direction: "rtl",
            strings: BTreeMap::from([("example".into(), "{name}!".into())]),
        };
        assert_eq!(rtl.format("example", &[("name", "Alice")]), "\u{2068}Alice\u{2069}!");
    }

    #[test]
    fn catalog_selection_is_compatible_with_prior_preferences() {
        assert_eq!(catalog("ja_JP").language, "ja");
        assert_eq!(catalog("EN-us").language, "en");
        assert_eq!(catalog("zh-TW").language, "en");
        assert_eq!(catalog("ar-XZ").language, if CATALOGS.contains_key("ar") { "ar" } else { "en" });
        assert_eq!(choices("cmn-CN"), [Some("zh-Hans"), None]);
        assert_eq!(choices("ar-EG"), [Some("arz"), Some("ar")]);
        assert_eq!(choices("in-ID"), [Some("id"), None]);
        assert_eq!(
            catalog("en").format("notify.preview.categorySender", &[("name", "{category}"), ("category", "Chat")]),
            "New notification from {category} (Chat)"
        );
    }
}

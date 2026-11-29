//! BCP 47 language tags as every domain accepts them.

pub use icu_locale_core::LanguageIdentifier;

/// Parses a language tag ("ja", "en-US", "zh-Hant-TW"; `_` works as `-`).
/// The language subtag is an ISO 639 code of two or three letters; extensions
/// and private use are not accepted. `None` for anything else, including an
/// empty tag. `to_string()` gives the conventional casing (`pt-BR`, `zh-Hant`).
pub fn parse_tag(input: &str) -> Option<LanguageIdentifier> {
    let input = input.trim();
    if input.len() > MAX_TAG_LEN {
        return None;
    }
    // ICU4X takes `-` only; `ja_JP` is what many systems write.
    let tag = LanguageIdentifier::try_from_str(&input.replace('_', "-")).ok()?;
    (2..=3).contains(&tag.language.as_str().len()).then_some(tag)
}

/// Longer than any tag people use; keeps a stored tag short.
const MAX_TAG_LEN: usize = 35;

#[cfg(test)]
mod tests {
    use super::*;

    fn canonical(input: &str) -> Option<String> {
        parse_tag(input).map(|tag| tag.to_string())
    }

    #[test]
    fn tags_are_parsed_and_cased() {
        assert_eq!(canonical("ja").as_deref(), Some("ja"));
        assert_eq!(canonical(" EN-us ").as_deref(), Some("en-US"));
        assert_eq!(canonical("zh_hant_tw").as_deref(), Some("zh-Hant-TW"));
        // Variants come out in canonical (sorted) order.
        assert_eq!(canonical("sl-rozaj-biske").as_deref(), Some("sl-biske-rozaj"));
        assert_eq!(canonical("es-419").as_deref(), Some("es-419"));
        assert_eq!(parse_tag("en-US").unwrap().language.as_str(), "en");
    }

    #[test]
    fn anything_else_is_refused() {
        for input in ["", " ", "j", "japanese", "日本", "en-", "-en", "en--US", "en-u-ca-gregory", "x-private", "e1"]
        {
            assert_eq!(canonical(input), None, "{input:?}");
        }
        assert_eq!(canonical(&format!("en{}", "-abcdefgh".repeat(4))), None);
    }
}

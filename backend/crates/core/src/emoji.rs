//! Whether a text is one emoji: one answer for reactions, stamps, decks and
//! big emoji in chat, from Unicode's emoji list (the `emojis` crate).

/// Whether `text` is exactly one emoji of Unicode's list: a single
/// character or a sequence (skin tones, ZWJ families, flags, keycaps), fully
/// qualified (`❤️`) or not (`❤`, `☺`). Nothing around it, not even a space.
pub fn is_emoji(text: &str) -> bool {
    emojis::get(text).is_some()
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn emoji_of_every_kind() {
        for emoji in ["😀", "👍🏽", "❤️", "❤", "☺", "⌚", "©️", "🇯🇵", "👨‍👩‍👧‍👦", "🏳️‍🌈", "🏴󠁧󠁢󠁥󠁮󠁧󠁿", "1️⃣", "#️⃣", "🫠", "🫶"]
        {
            assert!(is_emoji(emoji), "{emoji}");
        }
    }

    #[test]
    fn nothing_else() {
        for text in ["", " ", "a", "1", "#", "あ", "猫", "→", "😀😀", "😀 ", "😀a", ":)", "<3", ":blobcat:", "🇯"]
        {
            assert!(!is_emoji(text), "{text:?}");
        }
    }
}

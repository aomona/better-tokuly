import * as v from "valibot";
import { graphemes } from "../format/graphemes";

/**
 * The rules of the pack listing and stamp forms as they check them before
 * sending: stamp's (`validate.rs`), with its reasons as the messages. The
 * server trims, counts graphemes and folds search words (NFKC, lower case,
 * a leading `#` dropped); stamp's proto has none of these rules. The price
 * range is the creator profile's (`minPrice`, `maxPrice`); these are its
 * defaults until it has answered.
 */

export const PACK_NAME_MAX = 40;
export const PACK_DESCRIPTION_MAX = 500;
export const STAMP_NAME_MAX = 40;
export const PACK_PRICE_MIN = 10;
export const PACK_PRICE_MAX = 10_000;
const WORDS_MAX = 10;
const WORD_MAX = 24;

const length = (text: string) => graphemes(text).length;
/** Control characters other than a line break (`has_control_chars`). */
const CONTROL = /[^\P{Cc}\n]/u;

/** One search word as the server stores it (`normalize_word`), or "" for none. */
const folded = (word: string) =>
  word.normalize("NFKC").toLowerCase().trim().replace(/^#+/, "").trim();

/** A folded word the server takes: 1–24 characters, no separator, `#` or control character in it. */
const wordFits = (word: string) => length(word) <= WORD_MAX && !/[\s\p{Cc}#,、]/u.test(word);

/**
 * Tags or search words from free text: split on spaces and commas (also the
 * Japanese ones), folded as the server folds them, each once. Empty pieces
 * (a lone `#`) are dropped.
 */
export function parseStampWords(text: string): string[] {
  const words = text
    .split(/[\s,、，]+/u)
    .map(folded)
    .filter(Boolean);
  return [...new Set(words)];
}

const wordsRule = (reason: string) =>
  v.pipe(
    v.string(),
    v.transform(parseStampWords),
    v.check((words) => words.length <= WORDS_MAX && words.every(wordFits), reason),
  );

/** A pack's name: 1–40 characters on one line. */
export const packNameRule = v.pipe(
  v.string(),
  v.trim(),
  v.check(
    (name) => length(name) >= 1 && length(name) <= PACK_NAME_MAX && !/\p{Cc}/u.test(name),
    "PACK_NAME_INVALID",
  ),
);

/** A pack's description: at most 500 characters; line breaks are fine. */
export const packDescriptionRule = v.pipe(
  v.string(),
  v.trim(),
  v.check(
    (text) => length(text) <= PACK_DESCRIPTION_MAX && !CONTROL.test(text),
    "PACK_DESCRIPTION_INVALID",
  ),
);

/** A pack's tags as typed (`#ねこ かわいい`): at most 10 words of at most 24 characters. */
export const packTagsRule = wordsRule("TAGS_INVALID");

/** The price of a paid pack as typed: whole coins between `min` and `max`. */
export function paidPriceRule(min = PACK_PRICE_MIN, max = PACK_PRICE_MAX) {
  return v.pipe(
    v.string(),
    v.trim(),
    v.check(
      (text) => /^\d+$/.test(text) && Number(text) >= min && Number(text) <= max,
      "PRICE_INVALID",
    ),
  );
}

/** A stamp's name (its alt text): at most 40 characters on one line; empty is fine. */
export const stampNameRule = v.pipe(
  v.string(),
  v.trim(),
  v.check((name) => length(name) <= STAMP_NAME_MAX && !/\p{Cc}/u.test(name), "STAMP_NAME_INVALID"),
);

const ONE_EMOJI = /^(?:\p{Extended_Pictographic}|\p{Regional_Indicator}{2}|[#*0-9]\uFE0F?\u20E3)/u;

/** A stamp's emoji: none, or exactly one (a flag, a keycap, one with its modifiers). */
export const stampEmojiRule = v.pipe(
  v.string(),
  v.trim(),
  v.check(
    (emoji) => emoji === "" || (graphemes(emoji).length === 1 && ONE_EMOJI.test(emoji)),
    "STAMP_EMOJI_INVALID",
  ),
);

/** A stamp's search words as typed: at most 10 words of at most 24 characters. */
export const stampKeywordsRule = wordsRule("KEYWORDS_INVALID");

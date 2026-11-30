import * as v from "valibot";
import { describe, expect, it } from "vitest";
import {
  packDescriptionRule,
  packNameRule,
  packTagsRule,
  paidPriceRule,
  parseStampWords,
  stampEmojiRule,
  stampKeywordsRule,
  stampNameRule,
} from "./rules";

const reason = (rule: v.GenericSchema, value: unknown) =>
  v.safeParse(rule, value).issues?.[0]?.message;

describe("stamp search words", () => {
  it("split on spaces and commas, Japanese ones included", () => {
    expect(parseStampWords("ねこ, わーい  cat、えがお，smile")).toEqual([
      "ねこ",
      "わーい",
      "cat",
      "えがお",
      "smile",
    ]);
  });

  it("are folded as the server folds them, each once", () => {
    expect(parseStampWords("#Cat cat CAT #dog ＣＡＴ ﾈｺ ＃ねこ")).toEqual([
      "cat",
      "dog",
      "ネコ",
      "ねこ",
    ]);
    expect(parseStampWords("  # ")).toEqual([]);
  });
});

describe("the pack listing rules", () => {
  it("take a name of 1–40 characters on one line", () => {
    expect(reason(packNameRule, "  ねこスタンプ ")).toBeUndefined();
    expect(reason(packNameRule, "   ")).toBe("PACK_NAME_INVALID");
    expect(reason(packNameRule, "two\nlines")).toBe("PACK_NAME_INVALID");
    expect(reason(packNameRule, "あ".repeat(40))).toBeUndefined();
    expect(reason(packNameRule, "あ".repeat(41))).toBe("PACK_NAME_INVALID");
    // Counted as a person sees them: a family emoji is one character.
    expect(reason(packNameRule, "👨‍👩‍👧".repeat(40))).toBeUndefined();
  });

  it("take a description of up to 500 characters with line breaks", () => {
    expect(reason(packDescriptionRule, " 一行目\n二行目 ")).toBeUndefined();
    expect(reason(packDescriptionRule, "")).toBeUndefined();
    expect(reason(packDescriptionRule, "bell\u0007")).toBe("PACK_DESCRIPTION_INVALID");
    expect(reason(packDescriptionRule, "x".repeat(501))).toBe("PACK_DESCRIPTION_INVALID");
  });

  it("take up to 10 tags of up to 24 characters, repeats counted once", () => {
    expect(reason(packTagsRule, "#E2E まる #e2e")).toBeUndefined();
    const many = Array.from({ length: 11 }, (_, index) => `t${index}`).join(" ");
    expect(reason(packTagsRule, many)).toBe("TAGS_INVALID");
    expect(reason(packTagsRule, `${many} t0`.replace("t10", "t1"))).toBeUndefined();
    expect(reason(packTagsRule, "あ".repeat(25))).toBe("TAGS_INVALID");
    // The server keeps a `#` from the middle of a word and then refuses it.
    expect(reason(packTagsRule, "ね#こ")).toBe("TAGS_INVALID");
  });

  it("take a paid price in whole coins within the range", () => {
    expect(reason(paidPriceRule(), "10")).toBeUndefined();
    expect(reason(paidPriceRule(), "10000")).toBeUndefined();
    for (const bad of ["", "0", "9", "10001", "12.5", "-20", "abc"])
      expect(reason(paidPriceRule(), bad), bad).toBe("PRICE_INVALID");
    expect(reason(paidPriceRule(50, 100), "40")).toBe("PRICE_INVALID");
  });
});

describe("the stamp rules", () => {
  it("take a name of up to 40 characters on one line, or none", () => {
    expect(reason(stampNameRule, "")).toBeUndefined();
    expect(reason(stampNameRule, " やったー ")).toBeUndefined();
    expect(reason(stampNameRule, "x".repeat(41))).toBe("STAMP_NAME_INVALID");
    expect(reason(stampNameRule, "a\nb")).toBe("STAMP_NAME_INVALID");
  });

  it("take one emoji or none", () => {
    for (const ok of ["", "😂", "👍🏽", "👨‍👩‍👧", "❤️", "❤", "1️⃣", "#️⃣", "🇯🇵", " 🎉 "])
      expect(reason(stampEmojiRule, ok), ok).toBeUndefined();
    for (const bad of ["😂😂", "a", "あ", "1", "#", "ok", "!", "😂a", "🇯", "→"])
      expect(reason(stampEmojiRule, bad), bad).toBe("STAMP_EMOJI_INVALID");
  });

  it("take up to 10 search words of up to 24 characters", () => {
    expect(reason(stampKeywordsRule, "まる あか")).toBeUndefined();
    const many = Array.from({ length: 11 }, (_, index) => `w${index}`).join(",");
    expect(reason(stampKeywordsRule, many)).toBe("KEYWORDS_INVALID");
    expect(reason(stampKeywordsRule, "a".repeat(25))).toBe("KEYWORDS_INVALID");
  });
});

import { describe, expect, it } from "vitest";
import { catalogProblems } from "./catalog-check";
import {
  ALL_LANGUAGES,
  applyDocumentLanguage,
  formatterLocale,
  matchLanguage,
  preferredLanguage,
  SUPPORTED_LANGUAGES,
} from "./language";

describe("locale negotiation", () => {
  it.each([
    ["ja-JP", "ja"],
    ["es-419", "es"],
    ["in-ID", "id"],
    ["zh", "zh-Hans"],
    ["cmn-CN", "zh-Hans"],
    ["zh-SG", "zh-Hans"],
    ["zh-Hans-HK", "zh-Hans"],
    ["zh-TW", undefined],
    ["zh-Hant-CN", undefined],
    ["yue", undefined],
    ["pt", "pt-BR"],
    ["pt-PT", "pt-BR"],
    ["ar-SA", "ar"],
    ["ar-EG", "arz"],
    ["arz", "arz"],
    ["ur-PK", "ur"],
    ["pcm-NG", "pcm"],
    ["jazz", undefined],
    ["en-US-u-nu-latn", "en"],
    ["*", undefined],
    ["en--US", undefined],
  ] as const)("matches %s with the full catalog", (input, output) => {
    expect(matchLanguage(input, ALL_LANGUAGES)).toBe(output);
  });

  it("excludes inactive entries and checks the next preference", () => {
    for (const language of ALL_LANGUAGES) {
      if (!SUPPORTED_LANGUAGES.includes(language))
        expect(matchLanguage(language)).not.toBe(language);
    }
    expect(preferredLanguage(["*", "ja-JP", "en-GB"])).toBe("ja");
    expect(preferredLanguage([])).toBe("ja");
    expect(matchLanguage("ar-EG", ["ar", "en"])).toBe("ar");
  });

  it("sets and clears RTL together with the document language", () => {
    const root = { lang: "", dir: "" };
    for (const code of ["ar", "ur", "arz"] as const) {
      applyDocumentLanguage(root, code);
      expect(root).toEqual({ lang: code, dir: "rtl" });
    }
    applyDocumentLanguage(root, "ja");
    expect(root).toEqual({ lang: "ja", dir: "ltr" });
  });

  it("uses Intl aliases only if the formatter lacks the locale", () => {
    expect(formatterLocale("pcm", { supportedLocalesOf: () => [] })).toBe("en-NG");
    expect(formatterLocale("arz", { supportedLocalesOf: () => [] })).toBe("ar-EG");
    expect(formatterLocale("pcm", { supportedLocalesOf: () => ["pcm"] })).toBe("pcm");
  });
});

it("requires every target plural case and its placeholders", () => {
  const source = { books_one: "{{count}} book", books_other: "{{count}} books" };
  const ar = {
    books_zero: "{{count}}",
    books_one: "{{count}}",
    books_two: "{{count}}",
    books_few: "{{count}}",
    books_many: "{{count}}",
    books_other: "{{count}}",
  };
  expect(catalogProblems(source, ar, "arz")).toEqual([]);
  expect(catalogProblems(source, { ...ar, books_few: "{{wrong}}" }, "ar")).toEqual([
    "different placeholders in books_few",
  ]);
  expect(catalogProblems(source, { books_other: "{{count}}" }, "zh-Hans")).toEqual([]);
  expect(catalogProblems(source, { books_other: "{{count}}" }, "ru")).toEqual([
    "missing books_one",
    "missing books_few",
    "missing books_many",
  ]);
});

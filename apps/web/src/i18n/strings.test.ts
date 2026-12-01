import { catalogProblems } from "@tokuly/i18n/catalog-check";
import { SUPPORTED_LANGUAGES } from "@tokuly/i18n/language";
import { describe, expect, it } from "vitest";

const ja = import.meta.glob<{ default: object }>("./ja/*.ts", { eager: true });
const en = import.meta.glob<{ default: object }>("./en/*.ts", { eager: true });

/** Every leaf key, plural suffixes folded (the languages pluralize differently). */
function keys(strings: object, prefix = ""): string[] {
  return Object.entries(strings).flatMap(([key, value]) =>
    value && typeof value === "object"
      ? keys(value, `${prefix}${key}.`)
      : [`${prefix}${key}`.replace(/_(zero|one|two|few|many|other)$/, "")],
  );
}

// The browser loads one language and no fallback (`#/lib/i18n`): a key only Japanese has would show as the key itself.
describe.each(Object.keys(ja))("%s", (file) => {
  it("has every Japanese key in English", () => {
    const japanese = keys(ja[file]?.default ?? {});
    const english = new Set(keys(en[file.replace("./ja/", "./en/")]?.default ?? {}));
    const missing = japanese.filter((key) => !english.has(key));
    expect(missing).toEqual([]);
  });
});

const all = import.meta.glob<{ default: object }>("./*/*.ts", { eager: true });
for (const language of SUPPORTED_LANGUAGES) {
  if (language === "ja" || language === "en") continue;
  describe(`${language} Web catalog`, () => {
    it("has every namespace, plural form, and placeholder", () => {
      const files = Object.keys(all).filter((path) => path.startsWith(`./${language}/`));
      expect(files.sort()).toEqual(
        Object.keys(en)
          .map((path) => path.replace("/en/", `/${language}/`))
          .sort(),
      );
      for (const [path, { default: english }] of Object.entries(en)) {
        const localized = all[path.replace("/en/", `/${language}/`)]?.default;
        expect(catalogProblems(english, localized ?? {}, language), path).toEqual([]);
      }
    });
  });
}

import { formFromDraft, formProblem } from "@tokuly/core/plans";
import { i18nextPluralLocales } from "@tokuly/i18n/i18next";
import { ALL_LANGUAGES, formatterLocale, SUPPORTED_LANGUAGES } from "@tokuly/i18n/language";
import * as SecureStore from "expo-secure-store";
import { createInstance } from "i18next";
import i18n, { LANGUAGE_KEY } from "#/lib/i18n";
import { setAppLanguage } from "#/lib/language";

describe("what Hermes lacks of Intl", () => {
  it("counts graphemes, as the form rules do (#1048)", () => {
    const segments = [
      ...new Intl.Segmenter("ja", { granularity: "grapheme" }).segment("家族👨‍👩‍👧"),
    ];
    expect(segments).toHaveLength(3);
    // What the new-plan screen asks as it first draws: the rules count the title's graphemes.
    const form = formFromDraft({ inviteeIds: [] }, [], "Asia/Tokyo");
    expect(formProblem(form, "Asia/Tokyo")).toBe("title");
    expect(formProblem({ ...form, title: "あ".repeat(81) }, "Asia/Tokyo")).toBe("title");
  });
});

it("loads the device polyfill data and the Egyptian Arabic plural alias", () => {
  const { RelativeTimeFormat, PluralRules } = Intl;
  try {
    delete (Intl as { RelativeTimeFormat?: unknown }).RelativeTimeFormat;
    delete (Intl as { PluralRules?: unknown }).PluralRules;
    jest.isolateModules(() => {
      require("#/lib/intl");
      for (const locale of ALL_LANGUAGES) {
        const relative = formatterLocale(locale, Intl.RelativeTimeFormat);
        expect(Intl.RelativeTimeFormat.supportedLocalesOf(relative).length).toBeGreaterThan(0);
        const plural = formatterLocale(locale, Intl.PluralRules);
        expect(Intl.PluralRules.supportedLocalesOf(plural).length).toBeGreaterThan(0);
      }
      const strings = createInstance().use(i18nextPluralLocales);
      void strings.init({
        lng: "arz",
        load: "currentOnly",
        fallbackLng: false,
        initAsync: false,
        resources: { arz: { translation: { book_two: "two books", book_other: "other" } } },
      });
      expect(strings.t("book", { count: 2 })).toBe("two books");
    });
  } finally {
    Object.assign(Intl, { RelativeTimeFormat, PluralRules });
  }
});

it("updates native translation and persists the exact active selection", async () => {
  try {
    await setAppLanguage("en");
    expect(i18n.t("actions.back")).toBe("Back");
    expect(await SecureStore.getItemAsync(LANGUAGE_KEY)).toBe("en");
    for (const locale of ALL_LANGUAGES.filter((code) => !SUPPORTED_LANGUAGES.includes(code))) {
      await setAppLanguage(locale);
      expect(i18n.language).toBe("en");
    }
  } finally {
    await setAppLanguage("ja");
  }
});

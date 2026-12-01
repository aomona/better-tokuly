import { SUPPORTED_LANGUAGES } from "@tokuly/i18n/language";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

/** Whether the strings chunk of `chat` arrives: the test decides. */
let chatArrives = false;

vi.mock(import("@tokuly/i18n/load"), async (original) => {
  const actual = await original();
  return {
    ...actual,
    loadNamespace: (language, namespace) =>
      namespace !== "chat" || chatArrives
        ? actual.loadNamespace(language, namespace)
        : Promise.reject(new TypeError("Failed to fetch dynamically imported module")),
  };
});

/** The browser's instance, as a page in Japanese starts it. */
async function browserI18n() {
  vi.resetModules();
  vi.stubGlobal("document", { documentElement: { lang: "ja" } });
  vi.stubGlobal("window", new EventTarget());
  const i18n = (await import("./i18n")).default;
  await vi.waitFor(() => expect(i18n.hasResourceBundle("ja", "common")).toBe(true));
  return i18n;
}

/** Until the chunk arrives, then once more, every lookup asks for `chat` (the app renders again). */
const lookUp = (i18n: Awaited<ReturnType<typeof browserI18n>>) => i18n.t("chat:actions.retry");

describe("strings whose chunk did not arrive", () => {
  beforeEach(() => {
    chatArrives = false;
    vi.useFakeTimers();
  });
  afterEach(() => {
    vi.useRealTimers();
    vi.unstubAllGlobals();
  });

  it("show nothing, and arrive when tried again a moment later", async () => {
    const i18n = await browserI18n();
    expect(lookUp(i18n)).toBe("");
    await vi.advanceTimersByTimeAsync(0);
    chatArrives = true;
    await vi.advanceTimersByTimeAsync(1_000);
    expect(lookUp(i18n)).toBe("もう一度");
  });

  it("load again on the next lookup after the last try, and once the device is back online", async () => {
    const i18n = await browserI18n();
    expect(lookUp(i18n)).toBe("");
    await vi.advanceTimersByTimeAsync(60_000);
    // Every try failed: still nothing shown, never the key.
    expect(lookUp(i18n)).toBe("");
    await vi.advanceTimersByTimeAsync(60_000);

    chatArrives = true;
    window.dispatchEvent(new Event("online"));
    await vi.advanceTimersByTimeAsync(0);
    expect(i18n.hasResourceBundle("ja", "chat")).toBe(true);
    expect(lookUp(i18n)).toBe("もう一度");
  });
});

describe("server request isolation", () => {
  it("loads the shared and Web namespaces for every active locale", async () => {
    chatArrives = true;
    vi.resetModules();
    const { createI18n, loadAllStrings } = await import("./i18n");
    await Promise.all(SUPPORTED_LANGUAGES.map(loadAllStrings));
    for (const language of SUPPORTED_LANGUAGES) {
      const i18n = createI18n(language);
      expect(i18n.language).toBe(language);
      expect(i18n.exists("document.title")).toBe(true);
      expect(i18n.exists("chat:actions.retry")).toBe(true);
    }
  });

  it("renders two concurrent requests with independent dictionaries", async () => {
    chatArrives = true;
    vi.resetModules();
    const { createI18n, loadAllStrings } = await import("./i18n");
    await Promise.all([loadAllStrings("ja"), loadAllStrings("en")]);
    const japanese = createI18n("ja");
    const english = createI18n("en");
    expect(japanese.t("document.notFound")).toBe("ページが見つかりません");
    expect(english.t("document.notFound")).toBe("Page not found");
    expect(english.hasResourceBundle("ja", "common")).toBe(false);
    expect(japanese.hasResourceBundle("en", "common")).toBe(false);
  });
});

describe("browser direction", () => {
  it("applies a selected locale to the document and resets it for LTR", async () => {
    chatArrives = true;
    vi.resetModules();
    vi.doMock("@tokuly/i18n/language", async (original) => {
      const actual = await original<typeof import("@tokuly/i18n/language")>();
      return {
        ...actual,
        SUPPORTED_LANGUAGES: ["ja", "en", "ar"],
        normalizeLanguage: (code: string) =>
          code === "ar" ? "ar" : actual.normalizeLanguage(code),
      };
    });
    vi.doMock("@tokuly/i18n/load", async (original) => {
      const actual = await original<typeof import("@tokuly/i18n/load")>();
      return {
        ...actual,
        loadNamespace: (
          language: "ar" | "ja" | "en",
          namespace: Parameters<typeof actual.loadNamespace>[1],
        ) => actual.loadNamespace(language === "ar" ? "en" : language, namespace),
      };
    });
    try {
      const i18n = await browserI18n();
      await i18n.changeLanguage("ar");
      expect(document.documentElement).toMatchObject({ lang: "ar", dir: "rtl" });
      await i18n.changeLanguage("en");
      expect(document.documentElement).toMatchObject({ lang: "en", dir: "ltr" });
    } finally {
      vi.doUnmock("@tokuly/i18n/language");
      vi.doUnmock("@tokuly/i18n/load");
      vi.unstubAllGlobals();
    }
  });
});

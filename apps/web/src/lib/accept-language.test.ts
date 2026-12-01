import { describe, expect, it } from "vitest";
import { acceptedLanguage } from "./accept-language";

describe("acceptedLanguage", () => {
  it("chooses as before for a plain header", () => {
    expect(acceptedLanguage("ja")).toBe("ja");
    expect(acceptedLanguage("ja-JP,ja;q=0.9,en;q=0.8")).toBe("ja");
    expect(acceptedLanguage("en-US,en;q=0.9")).toBe("en");
    expect(acceptedLanguage("zz-ZZ")).toBe("en");
    expect(acceptedLanguage("*")).toBe("en");
    expect(acceptedLanguage(undefined)).toBe("ja");
    expect(acceptedLanguage("")).toBe("ja");
  });

  it("reads the q-values instead of only the first entry", () => {
    expect(acceptedLanguage("en;q=0.5, ja;q=0.9")).toBe("ja");
    expect(acceptedLanguage("zz, ja;q=0.8")).toBe("ja");
    expect(acceptedLanguage("*, @, ja;q=0.7")).toBe("ja");
    expect(acceptedLanguage("zh-TW, en;q=0.3, ja;q=0.1")).toBe("en");
  });
});

import * as v from "valibot";
import { describe, expect, it } from "vitest";
import {
  bioRule,
  displayNameRule,
  handleInput,
  handleRefusal,
  handleRule,
  schoolNameRule,
} from "./rules";

/** The reason a rule refuses `value` with, or undefined when it takes it. */
const reason = (rule: v.GenericSchema, value: unknown) =>
  v.safeParse(rule, value).issues?.[0]?.message;

describe("the profile rules", () => {
  it("count a name in graphemes after trimming, as the server does", () => {
    expect(reason(displayNameRule, "  とくり  ")).toBeUndefined();
    expect(reason(displayNameRule, "👨‍👩‍👧".repeat(40))).toBeUndefined();
    expect(reason(displayNameRule, "あ".repeat(41))).toBe("DISPLAY_NAME_INVALID");
    expect(reason(displayNameRule, "   ")).toBe("DISPLAY_NAME_INVALID");
    expect(reason(displayNameRule, "a\nb")).toBe("DISPLAY_NAME_INVALID");
  });

  it("take a handle of 3–24 handle characters that starts with a letter or digit", () => {
    for (const ok of ["abc", "toku_zou-1", "1abc", "a".repeat(24)])
      expect(reason(handleRule, ok), ok).toBeUndefined();
    for (const bad of ["ab", "_abc", "-abc", "a".repeat(25), "Abc", "a b"])
      expect(reason(handleRule, bad), bad).toBe("HANDLE_INVALID");
    expect(handleInput("@Toku Zou!")).toBe("tokuzou");
    expect(["TAKEN", "RESERVED", "INVALID_FORMAT"].map(handleRefusal)).toEqual([
      "HANDLE_TAKEN",
      "HANDLE_RESERVED",
      "HANDLE_INVALID",
    ]);
  });

  it("limit the bio and the school", () => {
    expect(reason(bioRule, "あ".repeat(300))).toBeUndefined();
    expect(reason(bioRule, "あ".repeat(301))).toBe("BIO_TOO_LONG");
    expect(reason(schoolNameRule, "")).toBeUndefined();
    expect(reason(schoolNameRule, "あ".repeat(61))).toBe("SCHOOL_NAME_INVALID");
  });
});

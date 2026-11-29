import * as v from "valibot";
import { describe, expect, it } from "vitest";
import { acceptTermsRule, birthdateRule, emailRule, newPasswordRule } from "./rules";

/** The reason a rule refuses `value` with, or undefined when it takes it. */
const reason = (rule: v.GenericSchema, value: unknown) =>
  v.safeParse(rule, value).issues?.[0]?.message;

describe("the sign-up rules", () => {
  it("check the address", () => {
    expect(reason(emailRule, " a@example.com ")).toBeUndefined();
    expect(reason(emailRule, "")).toBe("EMAIL_INVALID");
    expect(reason(emailRule, "a@")).toBe("EMAIL_INVALID");
  });

  it("take every address the server takes, and only those (identity `validate_email`)", () => {
    for (const taken of [
      "o'brien@example.com",
      "first.last+tag@example.co.jp",
      "user@xn--r8jz45g.jp",
      "user@example.xn--p1ai",
      "a!#$%&*/=?^`{|}~@example.com",
      "a..b@example.com",
      "x@example.c",
      "Upper@Example.COM",
    ])
      expect(reason(emailRule, taken), taken).toBeUndefined();
    for (const refused of [
      "user@localhost",
      "a@.example.com",
      "a@example.com.",
      "a@x_y.example",
      "a@b@example.com",
      `${"b".repeat(65)}@example.com`,
      `a@${"b".repeat(250)}.jp`,
      "ユーザー@example.com",
      "a@例え.jp",
      "a b@example.com",
    ])
      expect(reason(emailRule, refused), refused).toBe("EMAIL_INVALID");
  });

  it("check the password and the birthdate", () => {
    expect(reason(newPasswordRule, "1234567")).toBe("PASSWORD_TOO_SHORT");
    // Code points, not UTF-16 units: four emoji are four characters.
    expect(reason(newPasswordRule, "🐱🐱🐱🐱🐱🐱🐱")).toBe("PASSWORD_TOO_SHORT");
    expect(reason(newPasswordRule, "x".repeat(257))).toBe("PASSWORD_TOO_LONG");
    const birthdate = birthdateRule("2026-11-29");
    expect(reason(birthdate, "2000-04-02")).toBeUndefined();
    expect(reason(birthdate, "")).toBe("BIRTHDATE_INVALID");
    expect(reason(birthdate, "2026-11-30")).toBe("BIRTHDATE_INVALID");
    expect(reason(birthdate, "1899-12-31")).toBe("BIRTHDATE_INVALID");
    expect(reason(acceptTermsRule, false)).toBe("TERMS_REQUIRED");
  });
});

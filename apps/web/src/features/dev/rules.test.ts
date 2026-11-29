import * as v from "valibot";
import { describe, expect, it } from "vitest";
import {
  appDescriptionRule,
  appNameRule,
  eventTypesRule,
  pageUrlRule,
  redirectUrisRule,
  scopesRule,
  tokenNameRule,
  webhookDescriptionRule,
  webhookUrlRule,
} from "./rules";

/** The reason a rule refuses `value` with, or undefined when it takes it. */
const reason = (rule: v.GenericSchema, value: unknown) =>
  v.safeParse(rule, value).issues?.[0]?.message;

describe("the webhook rules", () => {
  it("take an http(s) address without credentials or a fragment", () => {
    for (const ok of ["https://example.com/hook", " http://127.0.0.1:9000/h?x=1 "])
      expect(reason(webhookUrlRule, ok), ok).toBeUndefined();
    for (const bad of [
      "",
      "example.com/hook",
      "ftp://example.com/",
      "https://user:pw@example.com/",
      "https://example.com/#top",
      `https://example.com/${"a".repeat(2000)}`,
      // Over 2,000 bytes as the server measures them, though fewer UTF-16 units.
      `https://example.com/${"あ".repeat(661)}`,
    ])
      expect(reason(webhookUrlRule, bad), bad).toBe("WEBHOOK_URL_INVALID");
  });

  it("count the description in characters and keep it free of control characters but line breaks", () => {
    expect(reason(webhookDescriptionRule, "🐱".repeat(200))).toBeUndefined();
    expect(reason(webhookDescriptionRule, "一行目\n二行目")).toBeUndefined();
    expect(reason(webhookDescriptionRule, "あ".repeat(201))).toBe("DESCRIPTION_TOO_LONG");
    expect(reason(webhookDescriptionRule, "a\u0007b")).toBe("DESCRIPTION_TOO_LONG");
  });

  it("want at least one event", () => {
    expect(reason(eventTypesRule, [])).toBe("EVENT_TYPES_REQUIRED");
    expect(reason(eventTypesRule, ["note.created"])).toBeUndefined();
  });
});

describe("the application rules", () => {
  it("name, describe and link an application as the server takes it", () => {
    expect(reason(appNameRule, "  とくりアプリ ")).toBeUndefined();
    for (const bad of ["", "  ", "a\nb", "あ".repeat(61)])
      expect(reason(appNameRule, bad), bad).toBe("APP_NAME_INVALID");
    expect(reason(appDescriptionRule, "あ".repeat(501))).toBe("DESCRIPTION_TOO_LONG");
    expect(reason(pageUrlRule, "")).toBeUndefined();
    expect(reason(pageUrlRule, "https://example.com/privacy")).toBeUndefined();
    for (const bad of ["http://example.com/", "https://u:p@example.com/", "example.com"])
      expect(reason(pageUrlRule, bad), bad).toBe("URL_INVALID");
  });

  it("take redirect URIs one to a line, by RFC 8252 and the kind of client", () => {
    const confidential = redirectUrisRule(true);
    const publicClient = redirectUrisRule(false);
    expect(
      reason(
        confidential,
        "https://example.com/cb\n\n http://127.0.0.1:8080/cb \nhttp://localhost/cb",
      ),
    ).toBeUndefined();
    expect(reason(confidential, "  \n")).toBe("REDIRECT_URI_REQUIRED");
    expect(
      reason(confidential, Array.from({ length: 11 }, (_, i) => `https://e.com/${i}`).join("\n")),
    ).toBe("TOO_MANY_REDIRECT_URIS");
    for (const bad of [
      "http://example.com/cb",
      "https://example.com/cb#x",
      "com.example.app:/callback",
      "not a uri",
    ])
      expect(reason(confidential, bad), bad).toBe("REDIRECT_URI_INVALID");
    // A native app's own scheme is for public clients only.
    expect(reason(publicClient, "com.example.app:/callback")).toBeUndefined();
    expect(reason(publicClient, "myapp:/callback")).toBe("REDIRECT_URI_INVALID");
    // An authority, even an empty one, is not an app scheme's (the server: `!has_host()`).
    for (const bad of ["com.example.app:///callback", "com.example.app://host/callback"])
      expect(reason(publicClient, bad), bad).toBe("REDIRECT_URI_INVALID");
    expect(reason(confidential, `https://example.com/${"あ".repeat(661)}`)).toBe(
      "REDIRECT_URI_INVALID",
    );
    expect(reason(scopesRule, [])).toBe("SCOPES_REQUIRED");
    expect(reason(tokenNameRule, " ci ")).toBeUndefined();
    expect(reason(tokenNameRule, "")).toBe("TOKEN_NAME_INVALID");
  });
});

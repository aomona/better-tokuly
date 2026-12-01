import { beforeEach, describe, expect, it } from "bun:test";
import { normalizeServerUrl, wsUrlFor } from "../config.ts";
import {
  registerBeforeEnd,
  registerBeforeLeave,
  registerForget,
  registerForgetUser,
  resetLifecycleForTests,
  runBeforeEnd,
  runBeforeLeave,
  runForget,
  runForgetUser,
} from "../lifecycle.ts";
import { verifyHandoffTargetUrl } from "../native.ts";
import { evaluateBirthdate } from "../session.ts";

describe("config & native handoff", () => {
  it("normalizes server URLs safely", () => {
    expect(normalizeServerUrl("example.tokuly.app/")).toEqual({
      ok: true,
      url: "https://example.tokuly.app",
    });
    expect(normalizeServerUrl("127.0.0.1:8787")).toEqual({
      ok: true,
      url: "http://127.0.0.1:8787",
    });
    expect(normalizeServerUrl("https://user:pass@evil.example").ok).toBe(false);
    expect(normalizeServerUrl("ftp://evil.example").ok).toBe(false);
    expect(wsUrlFor("https://chat.tokuly.app", "/ws")).toBe("wss://chat.tokuly.app/ws");
  });

  it("blocks cross-origin and protocol-relative handoff targets", () => {
    expect(verifyHandoffTargetUrl("https://tokuly.app", "/settings/billing")).toEqual({
      ok: true,
      url: "https://tokuly.app/settings/billing",
    });
    expect(verifyHandoffTargetUrl("https://tokuly.app", "https://evil.example/steal").ok).toBe(
      false,
    );
    expect(verifyHandoffTargetUrl("https://tokuly.app", "//evil.example").ok).toBe(false);
    expect(verifyHandoffTargetUrl("https://tokuly.app", "javascript:alert(1)").ok).toBe(false);
  });
});

describe("age & birthdate gate", () => {
  const now = Date.UTC(2026, 11, 1); // 2026-12-01

  it("flags under-13 as tooYoung", () => {
    const res = evaluateBirthdate(2015, 1, 15, now);
    expect(res.valid).toBe(true);
    expect(res.ageYears).toBe(11);
    expect(res.tooYoung).toBe(true);
    expect(res.minor).toBe(true);
  });

  it("flags 13..17 as minor without tooYoung block", () => {
    const res = evaluateBirthdate(2010, 6, 1, now);
    expect(res.valid).toBe(true);
    expect(res.ageYears).toBe(16);
    expect(res.tooYoung).toBe(false);
    expect(res.minor).toBe(true);
  });

  it("clears minor flag at exact 18th birthday", () => {
    const res = evaluateBirthdate(2008, 12, 1, now);
    expect(res.valid).toBe(true);
    expect(res.ageYears).toBe(18);
    expect(res.tooYoung).toBe(false);
    expect(res.minor).toBe(false);
  });

  it("rejects impossible calendar dates and future dates", () => {
    expect(evaluateBirthdate(2025, 2, 29, now).valid).toBe(false);
    expect(evaluateBirthdate(2026, 12, 2, now).valid).toBe(false);
  });
});

describe("lifecycle", () => {
  beforeEach(() => {
    resetLifecycleForTests();
  });

  it("bounds slow beforeLeave hooks with timeout", async () => {
    let fastRan = false;
    registerBeforeLeave("fast", async () => {
      fastRan = true;
    });
    registerBeforeLeave(
      "hung",
      () =>
        new Promise<void>(() => {
          // Never resolves.
        }),
    );

    const start = Date.now();
    await runBeforeLeave(60);
    const elapsed = Date.now() - start;
    expect(fastRan).toBe(true);
    expect(elapsed).toBeLessThan(300);
  });

  it("retries failed beforeEnd hook sequentially and runs forget/forgetUser", async () => {
    let attempts = 0;
    let forgotten = false;
    let userPurged = "";

    registerBeforeEnd("push", async () => {
      attempts += 1;
      if (attempts === 1) throw new Error("transient");
    });
    registerForget("mem", () => {
      forgotten = true;
    });
    registerForgetUser("db", async (srv, acc) => {
      userPurged = `${srv}:${acc}`;
    });

    await runBeforeEnd();
    expect(attempts).toBe(2);
    runForget();
    expect(forgotten).toBe(true);
    await runForgetUser("https://tokuly.app", "u1");
    expect(userPurged).toBe("https://tokuly.app:u1");
  });
});

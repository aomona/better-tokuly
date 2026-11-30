import { create, fromDate, plans } from "@tokuly/api";
import { describe, expect, it } from "vitest";
import { testI18n } from "../testing/i18n";
import {
  draftFromFreeStatus,
  freeBadge,
  freeExpiry,
  freeWhen,
  hasFreeEnded,
  isFreeRunning,
} from "./free";

const i18n = testI18n("ja");
const TOKYO = "Asia/Tokyo";
// 2026-11-30 18:00 in Tokyo.
const now = Date.parse("2026-11-30T09:00:00Z");
const status = (startsAt: string, endsAt: string) =>
  create(plans.FreeStatusSchema, {
    user: { id: "aoi", handle: "aoi", displayName: "あおい" },
    startsAt: fromDate(new Date(startsAt)),
    endsAt: fromDate(new Date(endsAt)),
    areaName: "渋谷",
  });

describe("ひま", () => {
  const running = status("2026-11-30T08:00:00Z", "2026-11-30T12:00:00Z");
  const later = status("2026-12-05T01:00:00Z", "2026-12-05T05:00:00Z");

  it("runs from its start, and is gone at its end whatever the server said", () => {
    expect(isFreeRunning(running, now)).toBe(true);
    expect(isFreeRunning(later, now)).toBe(false);
    expect(hasFreeEnded(running, now)).toBe(false);
    expect(hasFreeEnded(running, Date.parse("2026-11-30T12:00:00Z"))).toBe(true);
  });

  it("says until when while it runs, from when before, on the account's clock", () => {
    expect(freeWhen(i18n, running, TOKYO, now)).toBe("21:00まで");
    expect(freeWhen(i18n, later, TOKYO, now)).toMatch(/12月5日.* 10:00から$/);
    expect(freeBadge(i18n, running, TOKYO, now)).toBe("今ひま");
    expect(freeBadge(i18n, later, TOKYO, now)).toMatch(/10:00から$/);
    expect(freeExpiry(i18n, running, now)).toBe("あと3時間で自動で消えるよ");
  });

  it("drafts a plan with the friend, timed only while the window lies ahead", () => {
    expect(draftFromFreeStatus(running, now)).toMatchObject({
      inviteeIds: ["aoi"],
      time: undefined,
      place: { name: "渋谷" },
    });
    expect(draftFromFreeStatus(later, now).time?.start.case).toBe("startAt");
  });
});

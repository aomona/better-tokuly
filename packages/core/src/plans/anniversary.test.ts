import { create, plans } from "@tokuly/api";
import { describe, expect, it } from "vitest";
import { testI18n } from "../testing/i18n";
import { anniversaryEmoji, anniversaryTitle, inDaysText, milestoneEmoji } from "./anniversary";

const i18n = testI18n("ja");

describe("day counters", () => {
  it("are named by their kind until the two name them", () => {
    const couple = create(plans.AnniversarySchema, { kind: plans.AnniversaryKind.COUPLE });
    expect(anniversaryTitle(i18n, couple)).toBe("カップル記念日");
    expect(anniversaryEmoji(couple)).toBe("💞");
    const named = create(plans.AnniversarySchema, { title: "ゆいとの日", emoji: "🌸" });
    expect([anniversaryTitle(i18n, named), anniversaryEmoji(named)]).toEqual(["ゆいとの日", "🌸"]);
  });

  it("say how far a day is, and picture a milestone", () => {
    expect([0, 1, 5].map((days) => inDaysText(i18n, days))).toEqual([
      "今日！",
      "あした",
      expect.stringContaining("5"),
    ]);
    expect(
      milestoneEmoji(create(plans.MilestoneSchema, { kind: plans.MilestoneKind.HALF_YEAR })),
    ).toBe("🌗");
  });
});

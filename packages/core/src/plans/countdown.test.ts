import { describe, expect, it } from "vitest";
import { testI18n } from "../testing/i18n";
import { countdownParts, tintIsLight, tintOf } from "./countdown";

const i18n = testI18n("ja");

describe("countdowns", () => {
  it("say how many days are left, the day itself, and how long ago", () => {
    expect(countdownParts(i18n, 33)).toEqual({ lead: "あと", number: "33", unit: "日" });
    expect(countdownParts(i18n, 0)).toEqual({ lead: "", number: "今日！", unit: "" });
    expect(countdownParts(i18n, -3).number).toBe("3");
  });

  it("keep their colour, and say whether it is written on in dark ink", () => {
    expect(tintOf("abc")).toBe(tintOf("abc"));
    const tints = new Set(["a", "b", "c", "d", "e", "f", "g", "h"].map(tintOf));
    expect(tints.size).toBeGreaterThan(1);
    expect(tintIsLight("bg-lime text-[#17122b]")).toBe(true);
    expect(tintIsLight("bg-pink text-white")).toBe(false);
  });
});

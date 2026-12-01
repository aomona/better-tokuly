import { describe, expect, it } from "vitest";
import { formatUtcOffset, searchTimeZones, zoneLabel } from "./time-zone";

describe("time zones", () => {
  it("writes a zone without underscores", () => {
    expect(zoneLabel("Asia/Ho_Chi_Minh")).toBe("Asia/Ho Chi Minh");
  });

  it("writes an offset as UTC±h[:mm]", () => {
    expect(formatUtcOffset(540)).toBe("UTC+9");
    expect(formatUtcOffset(-210)).toBe("UTC-3:30");
    expect(formatUtcOffset(345)).toBe("UTC+5:45");
    expect(formatUtcOffset(0)).toBe("UTC");
  });

  it("finds a zone by every word, ignoring case and underscores", () => {
    const zones = ["Asia/Tokyo", "Asia/Ho_Chi_Minh", "America/New_York"];
    expect(searchTimeZones(zones, "ho chi")).toEqual(["Asia/Ho_Chi_Minh"]);
    expect(searchTimeZones(zones, "ASIA")).toEqual(["Asia/Tokyo", "Asia/Ho_Chi_Minh"]);
    expect(searchTimeZones(zones, "  ")).toEqual(zones);
    expect(searchTimeZones(zones, "atlantis")).toEqual([]);
  });
});

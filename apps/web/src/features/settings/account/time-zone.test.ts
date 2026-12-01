import { describe, expect, it } from "vitest";
import { allTimeZones, zoneOffset } from "./time-zone";

describe("time zones", () => {
  it("formats the current offset of a zone", () => {
    expect(zoneOffset("Asia/Tokyo")).toBe("UTC+9");
    expect(zoneOffset("UTC")).toBe("UTC");
    expect(zoneOffset("Asia/Kolkata")).toBe("UTC+5:30");
  });

  it("gives nothing for a zone the runtime does not know", () => {
    expect(zoneOffset("Mars/Olympus_Mons")).toBe("");
  });

  it("lists UTC next to the regional zones", () => {
    const zones = allTimeZones();
    expect(zones).toContain("UTC");
    expect(zones).toContain("Asia/Tokyo");
  });
});

import { describe, expect, it } from "vitest";
import { usedPercent } from "./storage";

describe("usedPercent", () => {
  it("is the share of the quota", () => {
    expect(usedPercent({ usedBytes: 250, quotaBytes: 1000 })).toBe(25);
  });

  it("shows a sliver for a little, nothing for nothing, and never more than all", () => {
    expect(usedPercent({ usedBytes: 1, quotaBytes: 1_000_000 })).toBe(1);
    expect(usedPercent({ usedBytes: 0, quotaBytes: 1000 })).toBe(0);
    expect(usedPercent({ usedBytes: 2000, quotaBytes: 1000 })).toBe(100);
  });
});

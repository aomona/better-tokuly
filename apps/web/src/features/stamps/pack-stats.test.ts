import { describe, expect, it } from "vitest";
import { netEarnings } from "./pack-form";

describe("what a creator keeps of a sale", () => {
  it("takes the platform's share and rounds down to whole coins", () => {
    expect(netEarnings(100, 30)).toBe(70);
    expect(netEarnings(15, 30)).toBe(10);
    expect(netEarnings(10, 0)).toBe(10);
  });
});

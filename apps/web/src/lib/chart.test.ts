import { describe, expect, it } from "vitest";
import { axisTop, positionScale, trendPaths, valueScale } from "./chart";

describe("valueScale", () => {
  it("rounds the top of the axis up so its half is round too", () => {
    expect(axisTop(valueScale(37))).toBe(40);
    expect(axisTop(valueScale(1234))).toBe(2000);
    expect(axisTop(valueScale(51))).toBe(60);
    expect(axisTop(valueScale(0.7))).toBe(1);
    expect(axisTop(valueScale(0))).toBe(1);
  });

  it("keeps the half whole for counts and coins", () => {
    for (const peak of [0, 1, 2, 3, 5, 7, 17, 51, 1234])
      expect(Number.isInteger(axisTop(valueScale(peak, { whole: true })) / 2), String(peak)).toBe(
        true,
      );
    expect(axisTop(valueScale(1, { whole: true }))).toBe(2);
  });

  it("maps values to percent of the height, never past the top", () => {
    const scale = valueScale(37);
    expect(scale(20)).toBe(50);
    expect(scale(80)).toBe(100);
  });
});

describe("trendPaths", () => {
  it("draws the line across the box and closes the area on the baseline", () => {
    const { line, area } = trendPaths([0, 20, 40], valueScale(40));
    expect(line).toBe("M0,100L50,50L100,0");
    expect(area).toBe("M0,100L50,50L100,0L100,100L50,100L0,100Z");
  });

  it("puts a single position in the middle", () => {
    expect(positionScale(1)(0)).toBe(50);
  });
});

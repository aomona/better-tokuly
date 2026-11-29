import { describe, expect, it } from "vitest";
import { AVATAR_FRAME, BANNER_FRAME, outputSize } from "./crop";

describe("the rendered picture", () => {
  it("is as wide as the frame asks when enough pixels were picked", () => {
    expect(outputSize({ x: 0, y: 0, width: 2000, height: 2000 }, AVATAR_FRAME)).toEqual({
      width: 640,
      height: 640,
    });
    expect(outputSize({ x: 0, y: 0, width: 3000, height: 1000 }, BANNER_FRAME)).toEqual({
      width: 1500,
      height: 500,
    });
  });

  it("is never larger than what was picked", () => {
    expect(outputSize({ x: 10, y: 10, width: 300.4, height: 300.4 }, AVATAR_FRAME)).toEqual({
      width: 300,
      height: 300,
    });
  });
});

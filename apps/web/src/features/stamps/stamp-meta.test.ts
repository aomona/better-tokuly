import { describe, expect, it } from "vitest";
import { nameFromFile } from "./stamp-meta";

describe("a stamp name from a file name", () => {
  it("drops the extension and separators", () => {
    expect(nameFromFile("happy_cat-01.png")).toBe("happy cat 01");
    expect(nameFromFile("わーい.webp")).toBe("わーい");
  });

  it("fits the name limit", () => {
    expect(Array.from(nameFromFile(`${"😀".repeat(60)}.png`))).toHaveLength(40);
  });
});

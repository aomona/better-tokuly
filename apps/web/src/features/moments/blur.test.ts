import { base64 } from "@scure/base";
import { rgbaToThumbHash } from "thumbhash";
import { describe, expect, it } from "vitest";
import { blurUrl } from "./blur";

describe("blurUrl", () => {
  it("draws a ThumbHash given in base64 as a picture", () => {
    const pixels = new Uint8Array(4 * 4 * 4).fill(200);
    const hash = base64.encode(rgbaToThumbHash(4, 4, pixels));
    expect(blurUrl(hash)).toMatch(/^data:image\/png;base64,/);
  });

  it("is empty for nothing, or for what is not base64", () => {
    expect(blurUrl("")).toBe("");
    expect(blurUrl("not base64!")).toBe("");
  });
});

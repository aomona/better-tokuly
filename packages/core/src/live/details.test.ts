import { common, create, video } from "@tokuly/api";
import { describe, expect, it } from "vitest";
import { imageUrl } from "../media";
import { parseStreamTags, STREAM_CATEGORIES, streamCategoryOf } from "./details";

describe("stream details", () => {
  it("read tags as typed: commas, 、 and spaces, without #", () => {
    expect(parseStreamTags("#雑談, ゲーム　初見、 ＃夜ふかし  ")).toEqual([
      "雑談",
      "ゲーム",
      "初見",
      "夜ふかし",
    ]);
    expect(parseStreamTags("  ")).toEqual([]);
  });

  it("list every genre once, each with its strings key", () => {
    const values = STREAM_CATEGORIES.map((category) => category.value);
    expect(new Set(values).size).toBe(values.length);
    expect(values).not.toContain(video.VideoCategory.UNSPECIFIED);
    expect(streamCategoryOf(video.VideoCategory.GAMING)?.key).toBe("gaming");
  });

  it("show a thumbnail from the smallest variant sharp enough, else the original", () => {
    const image = create(common.ImageSchema, {
      url: "/media/original.jpg",
      variants: [
        { size: 1280, url: "/media/1280.jpg" },
        { size: 320, url: "/media/320.jpg" },
        { size: 640, url: "/media/640.jpg" },
      ],
    });
    expect(imageUrl(image, 300)).toBe("/media/640.jpg");
    expect(imageUrl(image, 1000)).toBe("/media/original.jpg");
    expect(imageUrl(undefined, 300)).toBeUndefined();
  });
});

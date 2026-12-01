import { create } from "@bufbuild/protobuf";
import { feed } from "@tokuly/api";
import { describe, expect, it } from "vitest";
import {
  hostOf,
  interestShare,
  listShape,
  relatedArticles,
  safeArticleUrl,
  sourceLanguages,
  tagChips,
} from "./filters";

const tags = (interests: string[], popular: string[]) =>
  create(feed.ListNewsTagsResponseSchema, {
    interests: interests.map((tag) => ({ tag, score: 1 })),
    popular: popular.map((tag) => ({ tag, articleCount: 3 })),
  });

describe("a list's shape", () => {
  it("is recommended without filters until the API says otherwise", () => {
    expect(listShape({})).toEqual({ filtered: false, narrowed: false, recommended: true });
    expect(listShape({}, { recommended: false }).recommended).toBe(false);
    expect(listShape({ order: "latest" }).recommended).toBe(false);
  });

  it("is newest first with a tag or a source; a language only narrows it", () => {
    expect(listShape({ tag: "tech" })).toEqual({
      filtered: true,
      narrowed: true,
      recommended: false,
    });
    expect(listShape({ source: "s1" }).recommended).toBe(false);
    expect(listShape({ lang: "en" })).toEqual({
      filtered: false,
      narrowed: true,
      recommended: true,
    });
  });
});

describe("tag chips", () => {
  it("put the chosen tag first, then six interests, then what is common, each once", () => {
    const interests = ["a", "b", "c", "d", "e", "f", "g"];
    const chips = tagChips("z", tags(interests, ["a", "pop"]));
    expect(chips.map((chip) => chip.tag)).toEqual(["z", "a", "b", "c", "d", "e", "f", "pop"]);
    expect(chips.filter((chip) => chip.interest).map((chip) => chip.tag)).toEqual([
      "a",
      "b",
      "c",
      "d",
      "e",
      "f",
    ]);
  });

  it("stop at 24, and are none before the tags arrive", () => {
    const popular = Array.from({ length: 30 }, (_, index) => `t${index}`);
    expect(tagChips(undefined, tags([], popular))).toHaveLength(24);
    expect(tagChips(undefined, undefined)).toEqual([]);
  });
});

describe("the rest of a list and an article", () => {
  it("lists the sources' languages once, sorted, without blanks", () => {
    expect(
      sourceLanguages([
        { language: "ja" },
        { language: "" },
        { language: "en" },
        { language: "ja" },
      ]),
    ).toEqual(["en", "ja"]);
  });

  it("opens only http(s) addresses and names their host", () => {
    expect(safeArticleUrl("https://www.example.com/a")).toBe("https://www.example.com/a");
    expect(safeArticleUrl("javascript:alert(1)")).toBeUndefined();
    expect(safeArticleUrl("not a url")).toBeUndefined();
    expect(hostOf("https://www.example.com/a")).toBe("example.com");
    expect(hostOf("nope")).toBe("");
  });

  it("shows four related articles other than the one open", () => {
    const list = ["a", "b", "c", "d", "e", "f"].map((id) => create(feed.NewsArticleSchema, { id }));
    expect(relatedArticles({ id: "b" }, list).map((article) => article.id)).toEqual([
      "a",
      "c",
      "d",
      "e",
    ]);
  });
});

describe("interestShare", () => {
  it("measures a lean either way against the strongest score, at most whole", () => {
    expect(interestShare(10)).toBe(0.5);
    expect(interestShare(-5)).toBe(0.25);
    expect(interestShare(35)).toBe(1);
  });
});

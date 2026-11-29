import { describe, expect, it } from "vitest";
import { findLinks } from ".";
import shared from "./cases.json";

interface Case {
  text: string;
  links?: string[];
  server?: string[];
  apps?: string[];
  why?: string;
}

const urls = (text: string) => findLinks(text).map((link) => link.url);

describe("the shared cases", () => {
  // Both finders read the file; a malformed case would quietly expect nothing on one side.
  it("give `links`, or `server`, `apps` and the reason they differ", () => {
    for (const c of shared.cases as Case[]) {
      const split = c.server !== undefined || c.apps !== undefined || c.why !== undefined;
      if (split) {
        expect(c.links, c.text).toBeUndefined();
        expect(Array.isArray(c.server) && Array.isArray(c.apps), c.text).toBe(true);
        expect(c.why?.trim(), c.text).toBeTruthy();
        expect(c.server, c.text).not.toEqual(c.apps);
      } else {
        expect(Array.isArray(c.links), c.text).toBe(true);
      }
    }
  });
});

describe("findLinks", () => {
  // The same texts the server's finder is tested with (backend/crates/core/src/links.rs).
  it.each((shared.cases as Case[]).map((c) => [c.text, c.apps ?? c.links ?? []] as const))(
    "finds in %j what the shared cases say",
    (text, expected) => {
      expect(urls(text)).toEqual(expected);
    },
  );

  it("ends a link where Japanese text or sentence punctuation follows it", () => {
    expect(urls("https://example.com/を見て")).toEqual(["https://example.com/"]);
    expect(urls("詳しくは https://tokuly.example/a?b=1. です")).toEqual([
      "https://tokuly.example/a?b=1",
    ]);
    expect(urls("「https://x.example/y」、次")).toEqual(["https://x.example/y"]);
    expect(urls("https://x.example/a,b!")).toEqual(["https://x.example/a,b"]);
  });

  it("keeps the brackets a link opened, and leaves out the ones around it", () => {
    expect(urls("(https://en.wikipedia.org/wiki/Tokyo_(disambiguation)).")).toEqual([
      "https://en.wikipedia.org/wiki/Tokyo_(disambiguation)",
    ]);
    expect(urls("見て(https://ja.wikipedia.org/wiki/Tokyo_(city))です")).toEqual([
      "https://ja.wikipedia.org/wiki/Tokyo_(city)",
    ]);
  });

  it("links http(s) addresses only, as the server does", () => {
    expect(urls("example.com と www.example.jp と mail@example.com")).toEqual([]);
    expect(urls("ftp://x.example javascript:alert(1) xhttps://example.com https://")).toEqual([]);
    expect(urls("見て https://example.com/a?b=1#top。あと http://second.example @erin")).toEqual([
      "https://example.com/a?b=1#top",
      "http://second.example",
    ]);
  });

  it("ends a link where the server's finder does (the linkify crate)", () => {
    // Never in an address (RFC 3986): the crate stops there, linkifyjs would not.
    expect(urls('https://x.example/a"b')).toEqual(["https://x.example/a"]);
    expect(urls("https://x.example/<b>")).toEqual(["https://x.example/"]);
    expect(urls("https://x.example/a|b https://x.example/c`d")).toEqual([
      "https://x.example/a",
      "https://x.example/c",
    ]);
    // Taken by both, as other link finders take them.
    expect(urls("見て https://x.example/x{y}z です")).toEqual(["https://x.example/x{y}z"]);
    expect(urls("https://x.example/a\\b https://x.example/a^b")).toEqual([
      "https://x.example/a\\b",
      "https://x.example/a^b",
    ]);
  });

  it("gives string indices, also after characters outside the basic plane", () => {
    const text = "🍣 https://x.example/🍣";
    const [link] = findLinks(text);
    expect(link).toEqual({ start: 3, end: 21, url: "https://x.example/" });
    expect(text.slice(link!.start, link!.end)).toBe(link!.url);
  });
});

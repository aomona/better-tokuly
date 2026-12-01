import { mkdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { Generator, getConfig } from "@tanstack/router-generator";
import { describe, expect, it } from "vitest";
import { backFallback, isTopLevel } from "./back-path";

/**
 * The pattern of every page of the app, from a route tree generated here from `src/routes` by
 * TanStack Router's own generator: the app's `routeTree.gen.ts` exists only after a build or the
 * dev server, and is not touched.
 */
const generated = await (async () => {
  const root = fileURLToPath(new URL("../..", import.meta.url));
  // Under the project: the generator writes beside it and renames, which cannot cross file systems.
  const cache = join(root, "node_modules/.cache/back-path-test");
  mkdirSync(cache, { recursive: true });
  const tree = join(cache, "routeTree.gen.ts");
  const config = getConfig(
    { routesDirectory: join(root, "src/routes"), generatedRouteTree: tree, disableLogging: true },
    root,
  );
  await new Generator({ config, root }).run();
  return readFileSync(tree, "utf8");
})();
const routeBlock = /export interface FileRoutesByFullPath \{([^}]*)\}/.exec(generated)?.[1] ?? "";
const PATTERNS = [...routeBlock.matchAll(/^\s*'([^']+)':/gm)].map((match) => match[1] as string);
const ROUTES = new Set(PATTERNS);
const isRoute = (pattern: string) => ROUTES.has(pattern);
/** Fills the params with a made-up value, as a visited address would. */
const paramsOf = (pattern: string) =>
  Object.fromEntries([...pattern.matchAll(/\$(\w+)/g)].map((match) => [match[1], "x"]));

describe("backFallback", () => {
  it("gives the top-level destinations no back", () => {
    for (const path of [
      "/map",
      "/chat",
      "/notes",
      "/watch",
      "/search",
      "/notifications",
      "/deck",
      "/me",
    ]) {
      expect(isTopLevel(path)).toBe(true);
      expect(backFallback(path, {}, isRoute)).toBeUndefined();
    }
  });

  it("leads a page back to the closest page above it", () => {
    expect(backFallback("/stamps/$packId", { packId: "p1" }, () => true)).toBe("/stamps");
    expect(
      backFallback(
        "/g/$handle/t/$threadId",
        { handle: "a b", threadId: "t" },
        (p) => p === "/g/$handle",
      ),
    ).toBe("/g/a%20b");
    expect(backFallback("/stamps/", {}, () => false)).toBe("/me");
  });

  it("leads a page with nothing above it to the primary destination it belongs to", () => {
    expect(backFallback("/shorts", {}, () => false)).toBe("/watch");
    expect(backFallback("/history", {}, () => false)).toBe("/map");
    expect(backFallback("/wallet", {}, () => false)).toBe("/me");
  });

  it("knows the routes of the app", () => {
    expect(PATTERNS.length).toBeGreaterThan(100);
  });

  it("leaves no page of the app without a way back to a top-level destination", () => {
    for (const pattern of PATTERNS) {
      let at = pattern;
      for (let step = 0; !isTopLevel(at); step++) {
        const back = backFallback(at, paramsOf(at), isRoute);
        expect(back, `${pattern} has no way back`).toBeDefined();
        // The fallback is a real address of a page, not a pattern with holes.
        expect(back, `${pattern} leads to ${back}`).not.toMatch(/\$/);
        expect(step, `${pattern} never reaches a top-level page`).toBeLessThan(8);
        at = routeOf(back as string);
      }
    }
  });
});

/** The pattern a filled-in address (`/stamps/x`) was made from, among the app's routes. */
function routeOf(path: string): string {
  const match = PATTERNS.find((pattern) =>
    new RegExp(`^${pattern.replace(/\$\w+/g, "[^/]+").replace(/\/$/, "")}/?$`).test(path),
  );
  expect(match, `${path} is not a page`).toBeDefined();
  return match as string;
}

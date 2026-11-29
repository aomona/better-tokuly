import { describe, expect, it, vi } from "vitest";
import { fresh, keepFor, STORED_AT, stamped, storable } from "./policy";

const ORIGIN = "https://tokuly.example";
const answer = (init: {
  status?: number;
  type?: ResponseType;
  url?: string;
  headers?: Record<string, string>;
}) => ({
  status: init.status ?? 200,
  type: init.type ?? "basic",
  url: init.url ?? `${ORIGIN}/assets/app-abcdef12.js`,
  headers: new Headers(init.headers ?? { "content-type": "text/javascript" }),
});

describe("storable", () => {
  it("keeps a complete, public answer of this origin", () => {
    expect(storable(answer({}), ORIGIN)).toBe(true);
  });

  it("never keeps an answer from elsewhere under this origin's URL", () => {
    // A same-origin asset redirected to a CORS-enabled CDN.
    expect(storable(answer({ type: "cors" }), ORIGIN)).toBe(false);
    expect(storable(answer({ url: "https://cdn.example/app-abcdef12.js" }), ORIGIN)).toBe(false);
    expect(storable(answer({ type: "opaque", status: 0 }), ORIGIN)).toBe(false);
  });

  it("refuses partial, private and page-for-a-file answers", () => {
    expect(storable(answer({ status: 206 }), ORIGIN)).toBe(false);
    expect(storable(answer({ headers: { "cache-control": "private" } }), ORIGIN)).toBe(false);
    expect(storable(answer({ headers: { vary: "Cookie" } }), ORIGIN)).toBe(false);
    expect(storable(answer({ headers: { "content-type": "text/html" } }), ORIGIN)).toBe(false);
    expect(
      storable(
        answer({ url: `${ORIGIN}/offline.html`, headers: { "content-type": "text/html" } }),
        ORIGIN,
      ),
    ).toBe(true);
  });
});

describe("keepFor", () => {
  const DAY = 86_400_000;

  it("stamps what it stores and serves it while it is fresh", async () => {
    const plugin = keepFor(DAY, async () => ({ match: async () => undefined }), ORIGIN);
    const stored = await plugin.cacheWillUpdate({
      response: Object.defineProperties(new Response("x", { status: 200 }), {
        type: { value: "basic" },
        url: { value: `${ORIGIN}/assets/app-abcdef12.js` },
      }),
    });
    expect(stored?.headers.get(STORED_AT)).toMatch(/^\d+$/);
    expect(await plugin.cachedResponseWillBeUsed({ cachedResponse: stored ?? undefined })).toBe(
      stored,
    );
  });

  it("asks the network for an old copy, and still answers with it when the network fails", async () => {
    vi.useFakeTimers();
    const old = await stamped(new Response("old"), Date.now() - 2 * DAY);
    expect(fresh(old, DAY)).toBe(false);
    const plugin = keepFor(DAY, async () => ({ match: async () => old }), ORIGIN);
    expect(await plugin.cachedResponseWillBeUsed({ cachedResponse: old })).toBeNull();
    expect(await plugin.handlerDidError({ request: new Request(`${ORIGIN}/assets/a.js`) })).toBe(
      old,
    );
    vi.useRealTimers();
  });

  it("has nothing to offer when nothing was stored", async () => {
    const plugin = keepFor(DAY, async () => ({ match: async () => undefined }), ORIGIN);
    expect(
      await plugin.handlerDidError({ request: new Request(`${ORIGIN}/assets/a.js`) }),
    ).toBeUndefined();
  });
});

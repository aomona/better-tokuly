/**
 * What the service worker keeps, and for how long: Workbox plugins with the
 * rules of the hand-written worker they replaced. Plain functions over
 * `Response`s, so they are tested outside a worker (`policy.test.ts`).
 */

/** Response header added to stored copies: when they were stored (ms since epoch). */
export const STORED_AT = "x-tokuly-stored-at";

/** The parts of a `Response` the rules read. */
export type ResponseLike = Pick<Response, "status" | "type" | "url" | "headers">;

/**
 * Whether a response may be kept: a complete, public answer of this origin
 * itself. A same-origin request redirected to another origin (a CORS 200) is
 * not kept under this origin's URL.
 */
export function storable(response: ResponseLike, origin: string): boolean {
  if (response.status !== 200 || response.type !== "basic") return false;
  if (response.url && new URL(response.url).origin !== origin) return false;
  if (/no-store|private/i.test(response.headers.get("cache-control") ?? "")) return false;
  if (/\*|cookie|authorization/i.test(response.headers.get("vary") ?? "")) return false;
  // A server that answers a missing file with the app's page (200, HTML) must not poison the cache.
  const expectsPage = response.url ? new URL(response.url).pathname.endsWith(".html") : false;
  return expectsPage || !(response.headers.get("content-type") ?? "").includes("text/html");
}

/** Whether a stored copy is younger than `maxAgeMs` (a copy without a stamp is not). */
export function fresh(response: ResponseLike, maxAgeMs: number, now = Date.now()): boolean {
  const storedAt = Number(response.headers.get(STORED_AT));
  return storedAt > 0 && now - storedAt < maxAgeMs;
}

/** A copy of `response` that remembers when it was stored. */
export async function stamped(response: Response, now = Date.now()): Promise<Response> {
  const headers = new Headers(response.headers);
  headers.set(STORED_AT, String(now));
  return new Response(await response.blob(), {
    status: response.status,
    statusText: response.statusText,
    headers,
  });
}

/**
 * A Workbox plugin: only storable answers are kept, stamped with the time; a
 * copy older than `maxAgeMs` makes the strategy ask the network, and is still
 * the answer when the network fails (stale if offline). `open` gives the
 * strategy's cache.
 */
export function keepFor(
  maxAgeMs: number,
  open: () => Promise<Pick<Cache, "match">>,
  origin: string,
  matchOptions?: CacheQueryOptions,
) {
  return {
    cacheWillUpdate: async ({ response }: { response: Response }) =>
      storable(response, origin) ? stamped(response) : null,
    cachedResponseWillBeUsed: async ({
      cachedResponse,
    }: {
      cachedResponse?: Response | undefined;
    }) => (cachedResponse && fresh(cachedResponse, maxAgeMs) ? cachedResponse : null),
    handlerDidError: async ({ request }: { request: Request }) =>
      (await (await open()).match(request, matchOptions)) ?? undefined,
  };
}

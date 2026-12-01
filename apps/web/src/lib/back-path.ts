import { type PrimaryNav, primaryNavOf } from "#/seams/nav";

/** The path each primary destination opens at: the root a page below it leads back to. */
const PRIMARY_ROOTS: Record<PrimaryNav, string> = {
  map: "/map",
  chat: "/chat",
  notes: "/notes",
  watch: "/watch",
  search: "/search",
  notifications: "/notifications",
  deck: "/deck",
  me: "/me",
};

/** Pages people reach from the tab bar and the rail: the only ones without a way back. */
const TOP_LEVEL = new Set(Object.values(PRIMARY_ROOTS));

/** Whether a route (its pattern, `/stamps/$packId`) is a top-level destination. */
export function isTopLevel(fullPath: string): boolean {
  return TOP_LEVEL.has(withoutTrailingSlash(fullPath));
}

/**
 * Where "back" goes when a page was opened directly and there is no history
 * to return to: the closest route above this one (`/stamps/$packId` →
 * `/stamps`), else the primary destination the page belongs to (`/shorts` →
 * `/watch`, an unclaimed page → the hub). `undefined` for a top-level page.
 *
 * `fullPath` is the route's pattern, `params` its values; `isRoute` says
 * whether a pattern is a page of its own.
 */
export function backFallback(
  fullPath: string,
  params: Record<string, string>,
  isRoute: (pattern: string) => boolean,
): string | undefined {
  const pattern = withoutTrailingSlash(fullPath);
  if (TOP_LEVEL.has(pattern)) return undefined;
  const segments = pattern.split("/").slice(1);
  while (segments.pop() !== undefined && segments.length > 0) {
    const parent = `/${segments.join("/")}`;
    if (isRoute(parent)) return fill(parent, params);
  }
  return PRIMARY_ROOTS[primaryNavOf(pattern)];
}

function withoutTrailingSlash(path: string): string {
  return path.length > 1 && path.endsWith("/") ? path.slice(0, -1) : path;
}

/** `/g/$handle` with `{ handle: "a b" }` → `/g/a%20b`. */
function fill(pattern: string, params: Record<string, string>): string {
  return pattern.replace(/\$(\w+)/g, (_, name: string) => encodeURIComponent(params[name] ?? ""));
}

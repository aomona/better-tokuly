import { type SetCookie, stringifySetCookie } from "cookie";

/**
 * Writes one of the page's own cookies (RFC 6265, through `cookie`). Loaded
 * when a cookie is written, not with every page: import it with `loadNow`.
 * Nothing on the client reads cookies: what a page load needs from them the
 * server render hands over (`request-start.ts`).
 */
export function writeCookie(cookie: SetCookie): void {
  // biome-ignore lint/suspicious/noDocumentCookie: the Cookie Store API is not in every browser the app supports.
  document.cookie = stringifySetCookie(cookie);
}

import { parseCookie, type SetCookie, stringifySetCookie } from "cookie";

/**
 * The page's own cookies (RFC 6265, through `cookie`). Loaded when a cookie
 * is read or written, not with every page: import it with `loadNow`.
 */
export function readCookie(name: string): string | undefined {
  return parseCookie(document.cookie)[name];
}

export function writeCookie(cookie: SetCookie): void {
  // biome-ignore lint/suspicious/noDocumentCookie: the Cookie Store API is not in every browser the app supports.
  document.cookie = stringifySetCookie(cookie);
}

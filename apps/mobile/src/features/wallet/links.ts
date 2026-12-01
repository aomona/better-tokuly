import { webScreenHref } from "#/features/web/handoff";
import type { LinkTarget } from "#/seams/links";

/**
 * The wallet's front page, the coin shop, the history, the list of
 * purchases and one purchase (a hosted checkout returns to it) open here.
 * Earnings and payouts stay on the web screens, signed in.
 */
export default [
  { path: /^\/wallet\/?$/, screen: () => "/wallet" },
  { path: /^\/wallet\/buy\/?$/, screen: () => "/wallet/buy" },
  { path: /^\/wallet\/history\/?$/, screen: () => "/wallet/history" },
  { path: /^\/wallet\/purchases\/?$/, screen: () => "/wallet/purchases" },
  { path: /^\/wallet\/purchases\/([^/]+)\/?$/, screen: (match) => `/wallet/purchases/${match[1]}` },
  { path: /^\/wallet\/.+$/, takesLink: true, screen: (_match, link) => webScreenHref(link) },
] satisfies LinkTarget[];

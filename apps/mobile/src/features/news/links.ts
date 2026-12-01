import { webScreenHref } from "#/features/web/handoff";
import type { LinkTarget } from "#/seams/links";

/**
 * The list (`/news`, its filters in the query), an article (`/news/<id>`,
 * and `/news/articles/<id>`, the address the server hands out) and the
 * sources and the reader's interests open here. Anything else under it
 * stays on the web screens, signed in.
 */
export default [
  { path: /^\/news\/?$/, screen: () => "/news" },
  { path: /^\/news\/sources\/?$/, screen: () => "/news/sources" },
  { path: /^\/news\/interests\/?$/, screen: () => "/news/interests" },
  { path: /^\/news\/(?:articles\/)?([^/]+)\/?$/, screen: (match) => `/news/${match[1]}` },
  { path: /^\/news\/.+$/, takesLink: true, screen: (_match, link) => webScreenHref(link) },
] satisfies LinkTarget[];

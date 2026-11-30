import { webScreenHref } from "#/features/web/handoff";
import type { LinkTarget } from "#/seams/links";

/**
 * Places open here: the list (`/places`), a new place (`/places/new`, with
 * the spot, name or kind a link gives it), a place (`/places/<id>`) and
 * its editor (`/places/<id>/edit`). Anything else under it stays on the
 * web screens, signed in.
 */
export default [
  { path: /^\/places\/?$/, screen: () => "/places" },
  { path: /^\/places\/new\/?$/, screen: () => "/places/new" },
  { path: /^\/places\/([^/]+)\/edit\/?$/, screen: (match) => `/places/${match[1]}/edit` },
  { path: /^\/places\/([^/]+)\/?$/, screen: (match) => `/places/${match[1]}` },
  { path: /^\/places\/.+$/, takesLink: true, screen: (_match, link) => webScreenHref(link) },
] satisfies LinkTarget[];

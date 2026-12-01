import { webScreenHref } from "#/features/web/handoff";
import type { LinkTarget } from "#/seams/links";

/**
 * The own and a friend's footprints open here (`/footprints`,
 * `/footprints?user=<id>`); what of them may be seen is the server's call.
 * Other paths under it are web-only.
 */
export default [
  {
    path: /^\/footprints\/?$/,
    takesLink: true,
    screen: (_match, link) => link,
  },
  { path: /^\/footprints\/.+$/, takesLink: true, screen: (_match, link) => webScreenHref(link) },
] satisfies LinkTarget[];

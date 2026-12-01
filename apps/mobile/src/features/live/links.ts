import { webScreenHref } from "#/features/web/handoff";
import type { LinkTarget } from "#/seams/links";

/**
 * The live list and every stream (`/live/<id>`, its UUID or short ID: a
 * `live.reminder` push, a friend going live, a shared link) open here, and
 * so do the streamer's new-stream form and control room. What else lives
 * under `/live` or `/studio/live` — the gift history, the clip editor, the
 * studio's tools — is the web's: it opens in the web view, signed in.
 */
export default [
  { path: /^\/live\/?$/, screen: () => "/live" },
  { path: /^\/studio\/live\/new\/?$/, screen: () => "/live/studio/new" },
  {
    path: /^\/studio\/live\/(?!(?:new|overlays|moderation)$)([^/]+)\/?$/,
    screen: (match) => `/live/studio/${match[1]}`,
  },
  { path: /^\/live\/(?!(?:gifts|clips|studio)$)([^/]+)$/, screen: (match) => `/live/${match[1]}` },
  { path: /^\/live\/.+$/, takesLink: true, screen: (_match, link) => webScreenHref(link) },
] satisfies LinkTarget[];

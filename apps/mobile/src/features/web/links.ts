import type { LinkTarget } from "#/seams/links";
import { webScreenHref } from "./handoff";

/**
 * The web app's areas the phone has no screens for yet: a notification, a
 * push or a link into one of them opens it in the web view, signed in,
 * instead of the inbox. (Areas the app has — chat, profiles, friends, the
 * map, shorts, stories, videos, notes, live, search, spaces, communities,
 * plans, the question box, school, quests, stamps, emoji, the history,
 * places, footprints, the wallet, the news — are claimed by their own features; none
 * is listed here.) The first path segments are those the server's hand-off
 * accepts (identity's `handoff::WEB_ROUTES`).
 */
const WEB_ONLY = [
  "activity",
  "admin",
  "announcements",
  "bookmarks",
  "circles",
  "clip",
  "developers",
  "party",
  "recap",
  "settings",
  "studio",
];

export default [
  {
    path: new RegExp(`^/(?:${WEB_ONLY.join("|")})(?:/.*)?$`),
    takesLink: true,
    screen: (_match, link) => webScreenHref(link),
  },
] satisfies LinkTarget[];

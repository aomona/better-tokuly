import { webScreenHref } from "#/features/web/handoff";
import type { LinkTarget } from "#/seams/links";

/** What else lives under `/plans` on the web, by its first segment. */
const WEB_PAGES = ["free", "polls", "countdowns", "anniversaries", "calendar"];

/**
 * The plans list, a new plan, every plan (`/plans/<id>`: an invitation, a
 * change, a reminder), every date poll (`/plans/polls/<id>`) and a new one,
 * every countdown (`/plans/countdowns/<id>`), every "days since" counter
 * (`/plans/anniversaries/<id>`) and the calendar open here. Anything else
 * under `/plans` opens in the web view, signed in.
 */
export default [
  { path: /^\/plans\/?$/, screen: () => "/plans" },
  { path: /^\/plans\/new$/, screen: () => "/plans/new" },
  { path: /^\/plans\/calendar$/, screen: () => "/plans/calendar" },
  {
    path: /^\/plans\/anniversaries\/([^/]+)$/,
    screen: (match) => `/plans/anniversaries/${match[1]}`,
  },
  {
    path: /^\/plans\/countdowns\/([^/]+)$/,
    screen: (match) => `/plans/countdowns/${match[1]}`,
  },
  {
    path: /^\/plans\/polls\/([^/]+)$/,
    screen: (match) => `/plans/polls/${match[1]}`,
  },
  {
    path: new RegExp(`^/plans/(?!(?:${WEB_PAGES.join("|")})$)([^/]+)$`),
    screen: (match) => `/plans/${match[1]}`,
  },
  { path: /^\/plans\/.+$/, takesLink: true, screen: (_match, link) => webScreenHref(link) },
] satisfies LinkTarget[];

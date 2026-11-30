import { webScreenHref } from "#/features/web/handoff";
import type { LinkTarget } from "#/seams/links";

/**
 * School opens here: today (`/school`), the study timer (where its
 * reminder and a friend's profile card lead), the assignments, where the
 * assignment reminders lead, and the study rooms, where an invitation
 * leads. Exams, making the timetable, friends' timetables and the settings
 * stay on the web screens, signed in.
 */
export default [
  { path: /^\/school\/?$/, screen: () => "/school" },
  { path: /^\/school\/study\/?$/, screen: () => "/school/study" },
  { path: /^\/school\/assignments\/?$/, screen: () => "/school/assignments" },
  { path: /^\/school\/rooms\/?$/, screen: () => "/school/rooms" },
  { path: /^\/school\/rooms\/([^/?#]+)\/?$/, screen: (match) => `/school/room?roomId=${match[1]}` },
  { path: /^\/school\/.+$/, takesLink: true, screen: (_match, link) => webScreenHref(link) },
] satisfies LinkTarget[];

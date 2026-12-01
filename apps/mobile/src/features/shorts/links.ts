import type { LinkTarget } from "#/seams/links";

/** A shared short or a notification opens the post in the native player. */
export default [
  {
    path: /^\/shorts\/(?!(?:mine|new|saved|shared|sound|studio|tag|tags|watch)\/?$)([A-Za-z0-9_-]+)\/?$/,
    screen: (match) => `/shorts/shared/${match[1]}`,
  },
] satisfies LinkTarget[];

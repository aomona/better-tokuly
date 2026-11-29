import type { LinkTarget } from "#/seams/links";

/** A link to a mini app (`?p=` with it) opens it here, without a conversation to share into. */
export default [
  {
    path: /^\/miniapps\/([0-9a-f-]{36})$/i,
    screen: (match) => `/miniapps/${match[1]!.toLowerCase()}`,
  },
] satisfies LinkTarget[];

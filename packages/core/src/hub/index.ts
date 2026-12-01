/**
 * The hub's sections, in display order: the web's hub and launcher and the
 * phone's own profile tab group every area's way in under them. Titles are
 * `hub.sections.<id>` in the `common` strings.
 */
export const HUB_SECTIONS = ["play", "out", "make", "me"] as const;
export type HubSectionId = (typeof HUB_SECTIONS)[number];

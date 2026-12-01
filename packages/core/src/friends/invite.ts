/**
 * A friend invite link: `<instance>/invite/<code>` on the web, and the same
 * screen in the app (`tokuly://invite/<code>`), which a phone without the
 * app's verified link opens from the web page.
 */
const segment = (code: string) => encodeURIComponent(code);

/** The web page of an invite, on the instance it came from. */
export const friendInviteHref = (code: string): string => `/invite/${segment(code)}`;

/** The app's own address for the same invite. */
export const appInviteUrl = (code: string): string => `tokuly://invite/${segment(code)}`;

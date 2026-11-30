import { base64urlnopad } from "@scure/base";
import { TILE_ZOOMS, type TileConfig } from "@tokuly/core/map";
import { keptServer } from "@tokuly/core/server";
import { readSecureNow } from "#/platform/secure-storage";

/**
 * The Tokuly server this install talks to: one origin that serves the API,
 * the realtime fallback, media, tiles and the web app. The person chooses it
 * on first launch (`features/session/server-screen`), and changing it starts
 * the app over (`switchServer`), so it is read once, here, before anything
 * talks to it. Empty until one is chosen.
 *
 * `EXPO_PUBLIC_TOKULY_URL` (inlined at build time) is the address offered. A
 * build for plain http (development, the end-to-end tests) is not for people's
 * phones: it talks to that address, or to the web dev server (`adb reverse tcp:3000
 * tcp:3000` on Android), without asking.
 */
export const CHOSEN_SERVER_KEY = "tokuly.server";

const BUILD_SERVER = process.env.EXPO_PUBLIC_TOKULY_URL?.replace(/\/+$/, "");

/** Plain http is taken for this machine and private networks in development and test builds only. */
export const ALLOW_LOCAL_HTTP = __DEV__ || Boolean(BUILD_SERVER?.startsWith("http://"));

/** The address the server screen offers before anything is typed. */
export const OFFERED_SERVER = BUILD_SERVER ?? (__DEV__ ? "http://localhost:3000" : "");

function chosenServer(): string | null {
  try {
    return keptServer(readSecureNow(CHOSEN_SERVER_KEY), { allowLocalHttp: ALLOW_LOCAL_HTTP });
  } catch {
    return null;
  }
}

export const SERVER_URL = chosenServer() ?? (ALLOW_LOCAL_HTTP ? OFFERED_SERVER : "");

/**
 * What an origin's entries in secure storage are filed under (`tokuly.session.active.<scope>`):
 * every server keeps its own accounts. Keys may only hold letters, digits, `.`, `-` and `_`,
 * so the origin goes in as base64url (RFC 4648), one scope per origin.
 */
export function serverScope(origin: string): string {
  return base64urlnopad.encode(new TextEncoder().encode(origin));
}

export const API_URL = `${SERVER_URL}/api`;

/**
 * Which APNs environment this build's device tokens belong to
 * (`EXPO_PUBLIC_APNS_ENV`, the same value `app.config.ts` gives the
 * entitlement): a development build talks to the sandbox.
 */
export const APNS_SANDBOX = process.env.EXPO_PUBLIC_APNS_ENV !== "production";

/**
 * A build for checking how calls ring while the app is closed, without a
 * push service (`EXPO_PUBLIC_TOKULY_DEBUG_PUSH=1`): `tokuly://debug-ring`
 * hands the push handler a ring. Never set for a release.
 */
export const DEBUG_PUSH = process.env.EXPO_PUBLIC_TOKULY_DEBUG_PUSH === "1";

/** The web app, for what is not native yet. */
export const WEB_URL = SERVER_URL;

export const TILE_CONFIG: TileConfig = {
  tilesUrl: `${SERVER_URL}/tiles`,
  assetsUrl: `${SERVER_URL}/map-assets`,
  ...TILE_ZOOMS,
};

/** A link the server shares (an invite, a profile) in full. */
export function webLink(path: string): string {
  return `${WEB_URL}${path.startsWith("/") ? path : `/${path}`}`;
}

/** A media URL the server gave as a path is on the app's own server. */
export function mediaUrl(url: string | undefined): string | undefined {
  if (!url) return undefined;
  return url.startsWith("/") ? `${SERVER_URL}${url}` : url;
}

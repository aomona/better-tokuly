/**
 * The Tokuly server of this build (`VITE_TOKULY_URL`, inlined at build time),
 * as the phone app has it: one origin that serves the API under `/api`, the
 * realtime endpoints and the web app. In development it is the web dev
 * server, which forwards `/api` to the dev API.
 */
export const SERVER_URL = (import.meta.env.VITE_TOKULY_URL ?? "http://localhost:3000").replace(
  /\/+$/,
  "",
);

export const API_URL = `${SERVER_URL}/api`;

/** The web app: where the studio sends people for what it does not do (making a channel). */
export const WEB_URL = SERVER_URL;

/** Shown to the server with every session this app opens. */
export const APP_VERSION = "0.1.0";

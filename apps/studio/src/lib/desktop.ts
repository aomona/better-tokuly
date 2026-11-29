import { invoke, isTauri } from "@tauri-apps/api/core";
import { openUrl } from "@tauri-apps/plugin-opener";
import type { RefreshTokenStore } from "@tokuly/api";
import { toast } from "sonner";
import { SERVER_URL } from "./config";
import i18n from "./i18n";
import { keychainWithMemory, type Mark } from "./token-store";

/**
 * What the studio needs from the machine it runs on. Inside Tauri: the OS
 * keychain (`src-tauri/src/keychain.rs`) and the default browser. In a plain
 * browser (the front end's own tests, `pnpm dev`): nothing is kept, so every
 * start signs in again, and links open in a new tab.
 */
export const inDesktopApp = isTauri();

/** A keychain that keeps nothing: in a plain browser the token lives as long as the page. */
const nothingKept: RefreshTokenStore = {
  get: async () => null,
  set: async () => {},
  clear: async () => {},
};

/** A mark in the webview's storage (one per server, like the keychain's entries); `false` when it cannot be read. */
function storedMark(name: string): Mark {
  const key = `tokuly.studio.${name}:${SERVER_URL}`;
  return {
    read: () => {
      try {
        return window.localStorage.getItem(key) === "1";
      } catch {
        return false;
      }
    },
    write: (on) => {
      try {
        if (on) window.localStorage.setItem(key, "1");
        else window.localStorage.removeItem(key);
      } catch {
        // Nothing to note it in: the delete is tried this once.
      }
    },
  };
}

/**
 * The session's refresh token: in the OS keychain under the server's origin,
 * and for this run in memory too (`keychainWithMemory`), so that a machine
 * without a keychain still signs in, only not for the next start. A sign-out
 * the keychain missed is noted, and finished on the next start.
 */
export const refreshTokenStore: RefreshTokenStore = inDesktopApp
  ? keychainWithMemory(
      {
        get: () => invoke<string | null>("read_refresh_token", { server: SERVER_URL }),
        set: (token) => invoke("keep_refresh_token", { server: SERVER_URL, token }),
        clear: () => invoke("forget_refresh_token", { server: SERVER_URL }),
      },
      () => toast.warning(i18n.t("studio:signIn.notRemembered")),
      storedMark("forgetSignIn"),
    )
  : keychainWithMemory(nothingKept, () => {}, { read: () => false, write: () => {} });

/**
 * Opens a web page in the person's own browser, where they are signed in.
 * False when the system has no browser to hand it to (the screen offers to
 * copy the link instead).
 */
export async function openInBrowser(url: string): Promise<boolean> {
  try {
    if (inDesktopApp) await openUrl(url);
    else window.open(url, "_blank", "noopener");
    return true;
  } catch {
    return false;
  }
}

const DEVICE_ID_KEY = "tokuly.studio.deviceId";

/** A random ID of this install: the server de-duplicates sessions by it. Not a secret. */
export function deviceId(): string {
  try {
    let id = window.localStorage.getItem(DEVICE_ID_KEY);
    if (!id) {
      id = crypto.randomUUID();
      window.localStorage.setItem(DEVICE_ID_KEY, id);
    }
    return id;
  } catch {
    return "";
  }
}

/** How the session list names this device: "Tokuly Studio (macOS)". */
export function deviceName(): string {
  const agent = navigator.userAgent;
  const system = /Windows/.test(agent)
    ? "Windows"
    : /Mac OS X|Macintosh/.test(agent)
      ? "macOS"
      : /Linux/.test(agent)
        ? "Linux"
        : "";
  return system ? `Tokuly Studio (${system})` : "Tokuly Studio";
}

/** Puts text on the clipboard; false when the system refused. */
export async function copyText(text: string): Promise<boolean> {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    return false;
  }
}

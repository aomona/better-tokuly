import { CACHE_PREFIX } from "./service-worker";

/**
 * What the app keeps on the device: how much room it takes, and what the
 * service worker stored for a bad connection.
 */

export interface StorageUse {
  usedBytes: number;
  /** How much the browser lets this site use at most. */
  quotaBytes: number;
}

/** The room Tokuly takes on this device, or `null` where the browser does not say. */
export async function storageUse(): Promise<StorageUse | null> {
  if (typeof navigator === "undefined" || !navigator.storage?.estimate) return null;
  try {
    const { usage, quota } = await navigator.storage.estimate();
    if (typeof usage !== "number" || typeof quota !== "number" || quota <= 0) return null;
    return { usedBytes: usage, quotaBytes: quota };
  } catch {
    return null;
  }
}

export interface OfflineData {
  /** The offline page is stored: a page load without a connection ends there instead of in the browser's error. */
  ready: boolean;
  /** Files stored for next time (scripts, styles, fonts, map fonts). */
  files: number;
}

const OFFLINE_PAGE = "/offline.html";

/** What the service worker has stored. */
export async function offlineData(): Promise<OfflineData> {
  if (typeof caches === "undefined") return { ready: false, files: 0 };
  try {
    const names = (await caches.keys()).filter((name) => name.startsWith(CACHE_PREFIX));
    let files = 0;
    let ready = false;
    for (const name of names) {
      const cache = await caches.open(name);
      const requests = await cache.keys();
      files += requests.length;
      ready ||= requests.some((request) => new URL(request.url).pathname === OFFLINE_PAGE);
    }
    return { ready, files };
  } catch {
    // Storage can be closed to the page (some private modes).
    return { ready: false, files: 0 };
  }
}

/** Share of the quota in use, 0–100, never shown as nothing when something is stored. */
export function usedPercent(use: StorageUse): number {
  const percent = (use.usedBytes / use.quotaBytes) * 100;
  return use.usedBytes > 0 ? Math.min(100, Math.max(1, percent)) : 0;
}

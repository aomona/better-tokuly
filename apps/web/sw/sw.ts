/// <reference lib="webworker" />
/*
 * Tokuly service worker, built by vite-plugin-pwa (injectManifest) on Workbox.
 *
 *   1. Lifecycle             a new version waits until the person says "update"
 *   2. Offline               Workbox routes for static files, the offline page for navigations
 *   3. Push                  show the notification the server sent
 *   4. Notification click    focus or open the app at the notification's path
 *   5. Subscription change   tell open pages to register the new subscription
 *   6. Messages from pages   update now, clear the offline data
 *
 * Messages to pages (received on `navigator.serviceWorker`):
 *   { type: "tokuly:notification-click", id, kind, path }   answered through the message port
 *   { type: "tokuly:push-subscription-change" }
 *
 * Messages from pages (`postMessage` on the worker; `workbox-window` on the page):
 *   { type: "SKIP_WAITING" }                 sent to a waiting worker: take over now
 *   { type: "tokuly:clear-offline-data" }    answered through the message port with { ok }
 */
import { ExpirationPlugin } from "workbox-expiration";
import * as navigationPreload from "workbox-navigation-preload";
import { registerRoute } from "workbox-routing";
import { CacheFirst, NetworkOnly, StaleWhileRevalidate } from "workbox-strategies";
import { fresh, keepFor, stamped, storable } from "./policy";

declare const self: ServiceWorkerGlobalScope;

const APP_ICON = "/icons/icon-192.png";
/** The small single-colour image next to a notification in the status bar (Android). */
const APP_BADGE = "/icons/badge-96.png";
/** Where a click goes when no open page takes it: resolves `path` inside the app and marks `id` read. */
const OPEN_ROUTE = "/notifications/open";
const INBOX_PATH = "/notifications";

// ── 1. Lifecycle ────────────────────────────────────────────────────

/*
 * No `skipWaiting` here. The first worker of a browser activates by itself
 * and takes the open pages (`claim`). A later version stays "waiting" while a
 * page of the old one is open: the app shows "新しいバージョンがあるよ" and sends
 * `SKIP_WAITING` when the person taps it (section 6), so nobody's page changes
 * its worker underneath them.
 */
self.addEventListener("install", (event) => {
  bypassWorker(event);
  // Not fatal: push must work even where the offline page cannot be fetched right now.
  event.waitUntil(storeOfflinePage(event).catch(() => {}));
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    (async () => {
      await self.clients.claim();
      // Housekeeping after the pages are taken, so it never holds up their requests.
      await dropForeignCaches().catch(() => {});
    })(),
  );
});

/**
 * Tells the browser which requests never concern this worker, so they go to
 * the network directly instead of waiting for it to wake up: API calls,
 * media and tiles stay exactly as fast as without a worker. Where the browser
 * cannot be told (no static routing), the `fetch` listener ignores the same
 * requests itself.
 */
/** Static routing (`InstallEvent.addRoutes`), where the browser has it. */
type RoutingInstallEvent = ExtendableEvent & {
  addRoutes?: (
    routes: { condition: { urlPattern: unknown }; source: "network" }[],
  ) => Promise<void>;
};

function bypassWorker(event: RoutingInstallEvent): void {
  if (!event.addRoutes) return;
  try {
    const routes = UNTOUCHED.map((prefix) => ({
      condition: {
        urlPattern: new (
          self as unknown as { URLPattern: new (init: object) => unknown }
        ).URLPattern({ pathname: `${prefix}*` }),
      },
      source: "network" as const,
    }));
    event.waitUntil(event.addRoutes(routes).catch(() => {}));
  } catch {
    // The listener's own check covers it.
  }
}

// ── 2. Offline ──────────────────────────────────────────────────────

/*
 * What is kept, and only this:
 *
 *   tokuly-shell    /offline.html, stored when the worker installs if it can be
 *                   fetched then (installing never waits on it), and again
 *                   after a page load once the stored copy is a day old
 *   tokuly-assets   /assets/*: the app's scripts, styles and fonts. Their names
 *                   carry a content hash, so a stored file never goes stale:
 *                   cache first, for 45 days.
 *   tokuly-map      /map-assets/*: map fonts and sprites. Answered from the
 *                   cache while a fresh copy is fetched for next time; 30 days.
 *
 * Only complete answers of this origin itself are kept (`policy.ts`). A copy
 * past its age is fetched again, and still answers when that fails.
 *
 * Navigations go to the network (with navigation preload); `/offline.html`
 * answers when it cannot be reached. Everything else is not touched at all:
 * `/api/`, `/media/`, `/tiles/` and `/rt/`, other origins, anything that is not
 * a GET (Workbox routes match GET only), signed or partial requests, and every
 * path that is not listed above. What a build needs is learned as it is used.
 *
 * Cache names start with `tokuly-` (the app's "clear offline data" relies on
 * it); bump a version when what is stored changes shape.
 */
const OFFLINE_URL = "/offline.html";
const SHELL_CACHE = "tokuly-shell-v1";
const ASSETS_CACHE = "tokuly-assets-v1";
const MAP_CACHE = "tokuly-map-v1";
const DAY_MS = 24 * 60 * 60_000;

/** Paths the worker never answers, not even for a navigation: they carry credentials or people's uploads. */
const UNTOUCHED = ["/api/", "/media/", "/tiles/", "/rt/"];

navigationPreload.enable();

const sameOrigin = (url: URL) => url.origin === self.location.origin;
const untouched = (url: URL) => UNTOUCHED.some((prefix) => url.pathname.startsWith(prefix));
// Signed requests and partial content are never stored.
const plain = (request: Request) =>
  !request.headers.has("authorization") && !request.headers.has("range");
/** Here a URL names one file, whatever headers ask for it: `Vary` is not allowed to cause a miss. */
const SAME_FILE = { ignoreVary: true };

/** The offline page, fetched from the server (not the HTTP cache) and kept, stamped, when it is an answer worth keeping. */
const offlinePage = new NetworkOnly({
  plugins: [
    {
      fetchDidSucceed: async ({ response }: { response: Response }) => {
        if (storable(response, self.location.origin))
          await (await caches.open(SHELL_CACHE)).put(OFFLINE_URL, await stamped(response.clone()));
        return response;
      },
    },
  ],
});
/**
 * Stores the offline page when none is stored or the stored copy is a day old (the age is the
 * copy's, so a worker that was stopped and started again does not fetch it anew). Rejects when it
 * cannot be fetched; what was stored stays.
 */
async function storeOfflinePage(event: ExtendableEvent): Promise<void> {
  const stored = await (await caches.open(SHELL_CACHE)).match(OFFLINE_URL);
  if (stored && fresh(stored, DAY_MS)) return;
  await offlinePage.handle({ event, request: new Request(OFFLINE_URL, { cache: "reload" }) });
}
const storedOfflinePage = async () =>
  (await (await caches.open(SHELL_CACHE)).match(OFFLINE_URL)) ?? bareOfflinePage();

// A page load that is not the app's (a file opened by its address): the browser has already asked
// for it (navigation preload), so that answer is used instead of asking a second time.
registerRoute(
  ({ request, url }) => request.mode === "navigate" && sameOrigin(url) && untouched(url),
  new NetworkOnly(),
);

/** A page load: always from the network, so nobody is served an old app; the offline page when there is none. */
const pageLoad = new NetworkOnly({ plugins: [{ handlerDidError: storedOfflinePage }] });
registerRoute(
  ({ request, url }) => request.mode === "navigate" && sameOrigin(url),
  async (options) => {
    const response = await pageLoad.handle(options);
    // Catches up when the offline page could not be stored at install time, or is a day old.
    options.event.waitUntil(storeOfflinePage(options.event).catch(() => {}));
    return response;
  },
);

registerRoute(
  ({ request, url }) =>
    sameOrigin(url) &&
    plain(request) &&
    // `name-<hash>.ext`, as the build writes it. Anything else under /assets/ is not known to be immutable.
    url.pathname.startsWith("/assets/") &&
    /-[\w-]{8,}\.[a-z0-9]+$/i.test(url.pathname),
  new CacheFirst({
    cacheName: ASSETS_CACHE,
    matchOptions: SAME_FILE,
    plugins: [
      keepFor(45 * DAY_MS, () => caches.open(ASSETS_CACHE), self.location.origin, SAME_FILE),
      // A visit uses around a hundred of a build's files (most are font slices); this holds a few builds.
      new ExpirationPlugin({ maxEntries: 500 }),
    ],
  }),
);

registerRoute(
  ({ request, url }) =>
    sameOrigin(url) && plain(request) && url.pathname.startsWith("/map-assets/"),
  new StaleWhileRevalidate({
    cacheName: MAP_CACHE,
    matchOptions: SAME_FILE,
    plugins: [
      keepFor(30 * DAY_MS, () => caches.open(MAP_CACHE), self.location.origin, SAME_FILE),
      // Glyph ranges are around 100 KB each, and Japanese labels need many of them.
      new ExpirationPlugin({ maxEntries: 150 }),
    ],
  }),
);

/** Last resort when even the offline page is missing (it could never be fetched). */
function bareOfflinePage(): Response {
  const html =
    '<!doctype html><html lang="ja"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">' +
    '<title>Tokuly</title><body style="font-family:system-ui,sans-serif;text-align:center;padding:4rem 1.5rem">' +
    '<h1>オフラインみたい</h1><p>You are offline.</p><p><button onclick="location.reload()">もう一度ためす / Try again</button></p>';
  return new Response(html, {
    status: 503,
    headers: { "content-type": "text/html; charset=utf-8" },
  });
}

/** Caches of earlier versions of this worker (the hand-written one's shell cache among them). */
async function dropForeignCaches(): Promise<void> {
  const known = [SHELL_CACHE, ASSETS_CACHE, MAP_CACHE];
  const names = await caches.keys();
  await Promise.all(
    names
      .filter((name) => name.startsWith("tokuly-") && !known.includes(name))
      .map((name) => caches.delete(name)),
  );
}

/** Forgets everything stored for offline use, then stores the offline page again. */
async function clearOfflineData(event: ExtendableEvent): Promise<void> {
  const names = await caches.keys();
  await Promise.all(
    names.filter((name) => name.startsWith("tokuly-")).map((name) => caches.delete(name)),
  );
  await storeOfflinePage(event).catch(() => {});
}

// ── 3. Push ─────────────────────────────────────────────────────────

/*
 * The payload is a declarative push message (docs/domains/notify.md):
 *   { web_push: 8030,
 *     notification: { title, body, lang, navigate, tag, image, timestamp, requireInteraction,
 *                     data: { id, kind, category, path, extra, urgent } },
 *     app_badge }
 */
self.addEventListener("push", (event) => {
  event.waitUntil(showPush(event.data));
});

async function showPush(data: PushMessageData | null): Promise<void> {
  let message: { notification?: unknown; app_badge?: unknown } | null = null;
  try {
    message = data ? data.json() : null;
  } catch {
    // Not JSON: fall through to the generic notification.
  }
  const notification =
    message && typeof message.notification === "object"
      ? (message.notification as Record<string, unknown> | null)
      : null;

  // A push must always end in a visible notification, even one we cannot read.
  const title =
    notification && typeof notification.title === "string" && notification.title
      ? notification.title
      : "Tokuly";
  const details: Record<string, unknown> = notification ?? {};
  const options: NotificationOptions & Record<string, unknown> = {
    body: typeof details.body === "string" ? details.body : "",
    icon: APP_ICON,
    badge: APP_BADGE,
    data: { ...((details.data as object) || {}), url: details.navigate || "" },
  };
  if (typeof details.lang === "string") options.lang = details.lang;
  if (details.image) options.image = details.image;
  if (details.timestamp) options.timestamp = details.timestamp;
  if (details.requireInteraction) options.requireInteraction = true;
  if (details.tag) {
    // Same tag = the newer notification replaces the older one, and announces itself again.
    options.tag = String(details.tag);
    options.renotify = true;
  }

  await self.registration.showNotification(title, options);
  await setAppBadge(message ? message.app_badge : undefined);
}

/** The unread count on the installed app's icon, where the platform has one. */
async function setAppBadge(count: unknown): Promise<void> {
  if (typeof count !== "number" || !self.navigator.setAppBadge) return;
  try {
    if (count > 0) await self.navigator.setAppBadge(count);
    else await self.navigator.clearAppBadge();
  } catch {
    // Cosmetic.
  }
}

// ── 4. Notification click ───────────────────────────────────────────

self.addEventListener("notificationclick", (event) => {
  event.notification.close();
  event.waitUntil(openTarget(event.notification.data || {}));
});

async function openTarget(data: Record<string, unknown>): Promise<unknown> {
  const click = {
    type: "tokuly:notification-click",
    id: typeof data.id === "string" ? data.id : "",
    // The app knows where some kinds' paths lead in it (community pages, for one).
    kind: typeof data.kind === "string" ? data.kind : "",
    path: typeof data.path === "string" && data.path ? data.path : INBOX_PATH,
  };
  const fallback = new URL(OPEN_ROUTE, self.location.origin);
  fallback.searchParams.set("path", click.path);
  if (click.id) fallback.searchParams.set("id", click.id);
  if (click.kind) fallback.searchParams.set("kind", click.kind);

  const pages = await self.clients.matchAll({ type: "window", includeUncontrolled: true });
  const page =
    pages.find((client) => client.focused) ||
    pages.find((client) => client.visibilityState === "visible") ||
    pages[0];
  if (!page) return self.clients.openWindow(fallback.href);

  const focused = await page.focus().catch(() => page);
  // A page with the app running navigates by itself, without reloading. Any
  // other page (signed out, still loading) does not answer and is sent there.
  if (await delivered(focused, click)) return;
  await focused.navigate(fallback.href).catch(() => self.clients.openWindow(fallback.href));
}

/** Posts `message` to a page and resolves to whether the page acknowledged it. */
function delivered(client: WindowClient, message: unknown, timeoutMs = 1500): Promise<boolean> {
  return new Promise((resolve) => {
    const channel = new MessageChannel();
    const timer = setTimeout(() => resolve(false), timeoutMs);
    channel.port1.onmessage = () => {
      clearTimeout(timer);
      resolve(true);
    };
    client.postMessage(message, [channel.port2]);
  });
}

// ── 5. Subscription change ──────────────────────────────────────────

// The browser replaced or dropped the push subscription. Registering it needs
// the signed-in session, which only pages have; a closed app catches up on its
// next start.
self.addEventListener("pushsubscriptionchange", (event) => {
  event.waitUntil(
    self.clients.matchAll({ type: "window", includeUncontrolled: true }).then((pages) => {
      for (const page of pages) page.postMessage({ type: "tokuly:push-subscription-change" });
    }),
  );
});

// ── 6. Messages from pages ──────────────────────────────────────────

self.addEventListener("message", (event) => {
  const type = event.data?.type;
  if (type === "SKIP_WAITING") {
    // The person tapped "update": activate now; every open page gets `controllerchange`.
    event.waitUntil(self.skipWaiting());
  } else if (type === "tokuly:clear-offline-data") {
    const reply = (ok: boolean) => event.ports[0]?.postMessage({ ok });
    event.waitUntil(
      clearOfflineData(event).then(
        () => reply(true),
        () => reply(false),
      ),
    );
  }
});

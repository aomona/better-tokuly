import { type AnyRouter, useRouter } from "@tanstack/react-router";
import { useEffect } from "react";

/** The Network Information API, where the browser has it (Chromium). */
interface Connection {
  saveData?: boolean;
  effectiveType?: string;
}

/** Runs `task` once the browser has nothing else to do (Safari has no idle callback: a moment later). */
function whenIdle(task: () => void): () => void {
  if (typeof window.requestIdleCallback === "function") {
    const handle = window.requestIdleCallback(task, { timeout: 10_000 });
    return () => window.cancelIdleCallback(handle);
  }
  const handle = setTimeout(task, 1_500);
  return () => clearTimeout(handle);
}

const done = new Set<string>();

/** The code of every route `path` goes through (layouts and the page), not its data. */
function loadCode(router: AnyRouter, path: string): Promise<unknown> {
  const [routes] = router.getMatchedRoutes(path);
  return Promise.all(routes.map((route) => router.loadRouteChunk(route)));
}

/**
 * Loads the code of the pages at `paths` while the browser is idle, one page
 * at a time, once per visit: a tap without a pointer resting on the link
 * first (a phone) has no "intent" to preload on, and would wait for it.
 * Only the code: the pages fetch their data when opened. Not on a connection
 * that saves data or is slow.
 */
export function usePreloadWhenIdle(paths: readonly string[]): void {
  const router = useRouter();
  const key = paths.join(" ");
  useEffect(() => {
    const connection = (navigator as { connection?: Connection }).connection;
    if (connection?.saveData || /2g/.test(connection?.effectiveType ?? "")) return;
    const waiting = key.split(" ").filter((path) => path && !done.has(path));
    let cancel = () => {};
    const next = () => {
      const path = waiting.shift();
      if (!path) return;
      cancel = whenIdle(() => {
        void loadCode(router, path).then(
          () => {
            done.add(path);
            next();
          },
          // Offline or a failed chunk: the page loads its code when opened, as before.
          () => {},
        );
      });
    };
    next();
    return () => cancel();
  }, [router, key]);
}

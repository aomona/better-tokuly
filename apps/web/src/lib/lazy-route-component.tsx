// biome-ignore-all lint/suspicious/noExplicitAny: the copied upstream wrapper needs the same open component types.
import type { AsyncRouteComponent } from "@tanstack/react-router";
import * as React from "react";

/**
 * TanStack Router's `lazyRouteComponent`, without its reload on a missing
 * chunk. Chrome reports a dropped connection and a chunk gone after a deploy
 * with the same error, so reloading there can hand an offline tab to the
 * service worker's offline page. The failure reaches the route's error
 * boundary instead; a chunk really gone after a deploy is still handled by
 * `reloadIfRedeployed`, which asks the server before reloading.
 *
 * The build rewrites the router-generated imports to this copy
 * (`withoutRouterReload` in `vite.config.ts`). Keep the loading semantics in
 * step with upstream until the router grows an option for the reload.
 */
export function lazyRouteComponent<T extends Record<string, any>, TKey extends keyof T = "default">(
  importer: () => Promise<T>,
  exportName?: TKey,
): T[TKey] extends (props: infer TProps) => any ? AsyncRouteComponent<TProps> : never {
  let loadPromise: Promise<any> | undefined;
  let comp: T[TKey] | T["default"];
  let error: any;

  const load = () => {
    if (!loadPromise) {
      error = undefined;
      loadPromise = importer()
        .then((res) => {
          if (typeof window !== "undefined") {
            loadPromise = undefined;
            (lazyComp as any).preload = undefined;
          }
          comp = res[exportName ?? "default"];
        })
        .catch((err) => {
          loadPromise = undefined;
          error = err;
        });
    }

    return loadPromise;
  };

  const lazyComp = function Lazy(props: any) {
    if (error) throw error;

    if (!comp) {
      if (React.use) React.use(load());
      else throw load();
    }

    return React.createElement(comp, props);
  };

  (lazyComp as any).preload = load;

  return lazyComp as any;
}

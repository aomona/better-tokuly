import babel from "@rolldown/plugin-babel";
import tailwindcss from "@tailwindcss/vite";
import { tanstackStart } from "@tanstack/react-start/plugin/vite";
import viteReact, { reactCompilerPreset } from "@vitejs/plugin-react";
import { nitro } from "nitro/vite";
import { defineConfig } from "vite";
import { VitePWA } from "vite-plugin-pwa";

/**
 * The browser only ever talks to the web origin. `/api/*` (Connect RPC),
 * `/media/*` (object storage), `/tiles/*` (map tiles) and `/map-assets/*`
 * (map fonts and icons) are forwarded by the server's route rules, both in
 * development and when the built server runs without an edge proxy in front
 * of it. Behind the production edge proxy the same paths are routed before
 * they reach this server.
 */
const api = process.env.TOKULY_DEV_API_URL ?? "http://127.0.0.1:8081";
const media = process.env.TOKULY_DEV_MEDIA_URL ?? "http://127.0.0.1:9000/tokuly-media";
const tiles = process.env.TOKULY_DEV_TILES_URL ?? "http://127.0.0.1:8090";
const mapAssets =
  process.env.TOKULY_DEV_MAP_ASSETS_URL ?? "https://protomaps.github.io/basemaps-assets";

export default defineConfig({
  resolve: { tsconfigPaths: true },
  // Module workers (the map's tile worker).
  worker: { format: "es" },
  // Fonts stay files: inlined into the stylesheet, every page would download
  // the small subsets of every weight before it renders.
  build: {
    assetsInlineLimit: (file) => (/\.woff2?$/.test(file) ? false : undefined),
    // Every dynamic import carried the list of chunks to fetch with it, and the entry the lists of
    // all routes (and every chunk's name): a third of the root, growing with each route (#696). A
    // route's chunk now brings only its styles along and loads the scripts it imports as it runs;
    // the router fetches a route when a link is pointed at (`defaultPreload: "intent"`), the first
    // page's chunks come from the server's manifest, and the service worker keeps them all. What
    // every signed-in page loads at once (its background features, the hub's cards and badges)
    // still fetches its chunks side by side.
    modulePreload: {
      resolveDependencies: (file, deps) =>
        /(^|\/)(background|hub-card|badges)-[^/]*\.js$/.test(file)
          ? deps
          : deps.filter((dep) => dep.endsWith(".css")),
    },
  },
  plugins: [
    tailwindcss(),
    nitro({
      routeRules: {
        "/api/**": { proxy: `${api}/**` },
        "/media/**": { proxy: `${media}/**` },
        "/tiles/**": { proxy: `${tiles}/**` },
        "/map-assets/**": { proxy: `${mapAssets}/**` },
      },
    }),
    tanstackStart(),
    // The service worker (`sw/sw.ts`) is built with the app, on Workbox: `/sw.js`. Nothing is
    // precached (its offline page is stored at install, best-effort). The app registers it itself
    // (`features/pwa/service-worker.ts`) and keeps its own manifest (`public/`).
    VitePWA({
      strategies: "injectManifest",
      srcDir: "sw",
      filename: "sw.ts",
      injectRegister: false,
      manifest: false,
      // Next to the client build's files (TanStack Start's output).
      outDir: ".output/public",
      injectManifest: { injectionPoint: undefined },
    }),
    viteReact(),
    // React Compiler: memoizes components automatically, so the code has no manual useMemo/useCallback.
    babel({ presets: [reactCompilerPreset()] }),
  ],
});

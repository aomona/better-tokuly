import babel from "@rolldown/plugin-babel";
import tailwindcss from "@tailwindcss/vite";
import viteReact, { reactCompilerPreset } from "@vitejs/plugin-react";
import { defineConfig } from "vite";

/**
 * The studio's front end: a single page that Tauri loads from `dist/` (and
 * from the dev server on :1420 under `tauri dev`). It talks to the server
 * at `VITE_TOKULY_URL` (`src/lib/config.ts`) directly.
 */
export default defineConfig({
  resolve: { tsconfigPaths: true },
  clearScreen: false,
  // Tauri's webviews: WebKit on macOS and Linux, Chromium (WebView2) on Windows.
  // One bundle on purpose: a desktop app loads it from disk, so splitting it saves nothing.
  build: { target: ["es2024", "safari17"], chunkSizeWarningLimit: 2048 },
  server: { watch: { ignored: ["**/src-tauri/**"] } },
  plugins: [
    tailwindcss(),
    viteReact(),
    // React Compiler: memoizes components automatically, so the code has no manual useMemo/useCallback.
    babel({ presets: [reactCompilerPreset()] }),
  ],
});

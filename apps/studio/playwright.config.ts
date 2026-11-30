import { defineConfig } from "@playwright/test";

/**
 * The studio's front end in Chrome, against a running stack
 * (`VITE_TOKULY_URL`, the web app's origin; Vite serves the page). In a browser the
 * studio keeps nothing between starts; the shell's keychain is not there.
 * The tests make their own accounts.
 *
 * `VITE_TOKULY_URL` is the server's public URL (`TOKULY_PUBLIC_URL`): the server links
 * widget pages there, and the studio previews only pages of its own server. Use a
 * production build of the web: the preview loads its widget page.
 *
 *   VITE_TOKULY_URL=http://localhost:3000 pnpm --filter @tokuly/studio e2e
 */
const port = Number(process.env.TOKULY_STUDIO_PORT ?? 1420);

export default defineConfig({
  testDir: "./e2e",
  outputDir: process.env.CI ? "test-results" : `test-results/run-${Date.now()}`,
  forbidOnly: Boolean(process.env.CI),
  reporter: [["list"]],
  timeout: 60_000,
  expect: { timeout: 15_000 },
  use: {
    baseURL: `http://localhost:${port}`,
    channel: "chrome",
    locale: "ja-JP",
    timezoneId: "Asia/Tokyo",
    viewport: { width: 1280, height: 800 },
    permissions: ["clipboard-read", "clipboard-write"],
    trace: "retain-on-failure",
    launchOptions: { args: ["--disable-dev-shm-usage"] },
  },
  webServer: {
    command: `pnpm exec vite --port ${port} --strictPort`,
    url: `http://localhost:${port}`,
    reuseExistingServer: !process.env.CI,
  },
});

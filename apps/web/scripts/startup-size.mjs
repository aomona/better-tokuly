#!/usr/bin/env node
/**
 * What the first page of each route makes the browser download, from the
 * production build (`vite build` first): the scripts and styles the server
 * puts in the page (TanStack Start's route manifest: the root's, then those
 * of every route down to the one opened), compressed with gzip. On top of
 * that, a signed-in page waits for the background features (`background.tsx`:
 * the chunks the layout's glob points to, with what they import), counted on
 * their own line. The hub page (`/me`) also counts its cards and the sources of
 * the badges its tiles show (`features/<area>/hub-card.tsx`, `badges.ts`,
 * fetched with it). Chunks
 * a page imports while it runs (strings, a dialog) never hold up the first
 * render and are not counted.
 *
 *   node scripts/startup-size.mjs            the table
 *   node scripts/startup-size.mjs --check    also fail when a number is over `startup-budget.json`
 *
 * The budget holds the load every page shares (the root), what a signed-in
 * page adds for the background features, and the heaviest single route. Raise it on purpose, in the PR that needs it, never to make
 * CI pass.
 *
 * The root carries the route tree: every route's definition (its path, search
 * rules and the list of chunks it loads, not its screen) is in it, so each new
 * route adds a little. The two mini-app routes (#571) took the root from 255.0
 * to 255.3 kB with no mini-app code in it; the root budget is 255.5 kB since.
 * Routes and shared chunks added after that (each chunk a route loads was named
 * in the route tree) took it past 255.5 kB; the budget is 255.6 kB since #669.
 * Since #696 a route's lazy import names only its stylesheets
 * (`modulePreload.resolveDependencies` in `vite.config.ts`), which took the
 * root to 221.7 kB and the background features to 128.8 kB.
 */
import { existsSync, readdirSync, readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { gzipSync } from "node:zlib";

const web = join(dirname(fileURLToPath(import.meta.url)), "..");
const server = join(web, ".output/server");
const manifestFile = readdirSync(server).find((name) =>
  name.startsWith("_tanstack-start-manifest"),
);
if (!manifestFile) throw new Error("No build found: run `vite build` first.");
const { routes } = (await import(pathToFileURL(join(server, manifestFile)))).tsrStartManifest();

const sizes = new Map();
function gzipped(path) {
  if (!sizes.has(path)) {
    sizes.set(path, gzipSync(readFileSync(join(web, ".output/public", path))).length);
  }
  return sizes.get(path);
}

/** The files a route adds on top of its parent. */
function own(id) {
  const route = routes[id];
  return { js: route.preloads ?? [], css: route.css ?? [] };
}

const parents = new Map();
for (const [id, route] of Object.entries(routes)) {
  for (const child of route.children ?? []) parents.set(child, id);
}
function chain(id) {
  const ids = [];
  for (let at = id; at; at = parents.get(at)) ids.unshift(at);
  return ids;
}

function load(ids) {
  const js = new Set();
  const css = new Set();
  for (const id of ids) {
    for (const file of own(id).js) js.add(file);
    for (const file of own(id).css) css.add(file);
  }
  const sum = (files) => [...files].reduce((total, file) => total + gzipped(file), 0);
  return { files: js.size, js: sum(js), css: sum(css) };
}

/** A chunk and every chunk it imports statically. */
function closure(files) {
  const seen = new Set();
  const visit = (file) => {
    if (seen.has(file)) return;
    seen.add(file);
    const code = readFileSync(join(web, ".output/public", file), "utf8");
    for (const [, name] of code.matchAll(/(?:from|import)\s*"\.\/([^"]+\.js)"/g)) {
      visit(`/assets/${name}`);
    }
  };
  for (const file of files) visit(file);
  return seen;
}

// The chunks behind the `import.meta.glob` maps over `features/*/<file>`, as built: the
// signed-in layout's (`background.tsx`) and the hub page's (`hub-card.tsx`, `badges.ts`).
const assets = readdirSync(join(web, ".output/public/assets"))
  .filter((name) => name.endsWith(".js"))
  .map((name) => readFileSync(join(web, ".output/public/assets", name), "utf8"));
function globTargets(files) {
  const pattern = files.map((file) => file.replace(".", "\\.")).join("|");
  const entry = new RegExp(
    `"\\.\\./features/[^"/]+/(?:${pattern})":[^\`"']*[\`"']\\./([^\`"']+\\.js)[\`"']`,
    "g",
  );
  const targets = new Set();
  for (const code of assets) {
    for (const [, target] of code.matchAll(entry)) targets.add(`/assets/${target}`);
  }
  const expected = files
    .map(
      (file) =>
        readdirSync(join(web, "src/features")).filter((area) =>
          existsSync(join(web, "src/features", area, file)),
        ).length,
    )
    .reduce((a, b) => a + b, 0);
  if (targets.size !== expected) {
    throw new Error(
      `Found ${targets.size} chunks for features/*/{${files}} in the build, expected ${expected}: ` +
        "this script no longer reads the build right.",
    );
  }
  return targets;
}
const backgroundTargets = globTargets(["background.tsx"]);
const shell = new Set([...own("__root__").js, ...own("/_app").js]);
const backgroundFiles = [...closure(backgroundTargets)].filter((file) => !shell.has(file));
const background = {
  files: backgroundFiles.length,
  js: backgroundFiles.reduce((total, file) => total + gzipped(file), 0),
  css: 0,
};

// The hub page fetches its cards and its tiles' badge sources with its own code: they count in its row.
const HUB = "/_app/me";
if (!routes[HUB]) throw new Error(`No route ${HUB} in the build: where did the hub go?`);
function withCards(id, row) {
  if (id !== HUB) return row;
  const page = new Set(chain(id).flatMap((at) => own(at).js));
  const cards = [...closure(globTargets(["hub-card.tsx", "badges.ts"]))].filter(
    (file) => !page.has(file) && !backgroundFiles.includes(file),
  );
  return {
    ...row,
    files: row.files + cards.length,
    js: row.js + cards.reduce((total, file) => total + gzipped(file), 0),
  };
}

const leaves = Object.keys(routes).filter((id) => !routes[id].children?.length);
const rows = leaves
  .map((id) => withCards(id, { id, ...load(chain(id)) }))
  .sort((a, b) => b.js - a.js);
const root = load(["__root__"]);
const heaviest = rows[0];

const kb = (bytes) => `${(bytes / 1024).toFixed(1)} kB`.padStart(9);
console.log(
  `${"route".padEnd(44)}${"files".padStart(6)}${"js gz".padStart(10)}${"css gz".padStart(10)}`,
);
for (const row of [
  { id: "every page (root)", ...root },
  { id: "signed in: background features", ...background },
  ...rows,
]) {
  console.log(`${row.id.padEnd(44)}${String(row.files).padStart(6)} ${kb(row.js)} ${kb(row.css)}`);
}

if (process.argv.includes("--check")) {
  const budget = JSON.parse(readFileSync(join(web, "startup-budget.json"), "utf8"));
  const over = [
    ["every page (root) js", root.js, budget.rootJsGzipKb],
    ["signed in: background features js", background.js, budget.backgroundJsGzipKb],
    [`heaviest route (${heaviest.id}) js`, heaviest.js, budget.routeJsGzipKb],
  ].filter(([, bytes, limit]) => bytes / 1024 > limit);
  for (const [what, bytes, limit] of over) {
    console.error(`over budget: ${what} is ${kb(bytes).trim()}, the budget is ${limit} kB`);
  }
  if (over.length) process.exit(1);
  console.log("\nwithin startup-budget.json");
}

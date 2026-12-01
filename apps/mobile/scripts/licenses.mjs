#!/usr/bin/env bun
import fs from "node:fs";
import path from "node:path";

const APP_DIR = path.resolve(import.meta.dir, "..");
const OUTPUT = path.join(APP_DIR, "src/data/generated/licenses.json");
const LICENSE_FILE_RE = /^(licen[cs]e|copying|notice)(\.[a-z0-9]+)?$/i;

function readJson(file) {
  return JSON.parse(fs.readFileSync(file, "utf8"));
}

function findPackage(fromDir, name) {
  let dir = fromDir;
  for (;;) {
    const candidates = [path.join(dir, "node_modules", name)];
    if (path.basename(dir) === "node_modules") candidates.push(path.join(dir, name));
    for (const candidate of candidates) {
      if (fs.existsSync(path.join(candidate, "package.json"))) {
        return fs.realpathSync(candidate);
      }
    }
    const parent = path.dirname(dir);
    if (parent === dir) return null;
    dir = parent;
  }
}

function licenseOf(manifest) {
  if (typeof manifest.license === "string") return manifest.license;
  if (manifest.license && typeof manifest.license.type === "string") return manifest.license.type;
  if (Array.isArray(manifest.licenses)) {
    return manifest.licenses.map((entry) => entry.type ?? entry).join(" OR ");
  }
  return "UNKNOWN";
}

function urlOf(manifest) {
  const repository =
    typeof manifest.repository === "string" ? manifest.repository : manifest.repository?.url;
  const raw = manifest.homepage ?? repository ?? "";
  return String(raw)
    .replace(/^git\+/, "")
    .replace(/\.git$/, "");
}

function licenseText(dir) {
  const files = fs
    .readdirSync(dir)
    .filter((file) => LICENSE_FILE_RE.test(file))
    .sort();
  return files
    .map((file) => fs.readFileSync(path.join(dir, file), "utf8").trim())
    .filter(Boolean)
    .join("\n\n");
}

function collect() {
  const found = new Map();
  const seen = new Set();

  const visit = (dir) => {
    if (seen.has(dir)) return;
    seen.add(dir);
    const manifest = readJson(path.join(dir, "package.json"));
    if (dir !== APP_DIR && !manifest.private) {
      const key = `${manifest.name}@${manifest.version}`;
      if (!found.has(key)) {
        found.set(key, {
          name: manifest.name,
          version: manifest.version ?? "0.0.0",
          license: licenseOf(manifest),
          url: urlOf(manifest),
          text: licenseText(dir),
        });
      }
    }
    const deps = {
      ...manifest.dependencies,
      ...manifest.optionalDependencies,
    };
    for (const name of Object.keys(deps).sort()) {
      const child = findPackage(dir, name);
      if (child) visit(child);
    }
  };

  visit(APP_DIR);
  return [...found.values()].sort((a, b) =>
    `${a.name}@${a.version}`.localeCompare(`${b.name}@${b.version}`),
  );
}

function nativeNotices() {
  const modulesDir = path.join(APP_DIR, "modules");
  if (!fs.existsSync(modulesDir)) return [];
  return fs
    .readdirSync(modulesDir)
    .sort()
    .flatMap((mod) => {
      const noticesDir = path.join(modulesDir, mod, "notices");
      const manifest = path.join(noticesDir, "notices.json");
      if (!fs.existsSync(manifest)) return [];
      return readJson(manifest).map(({ textFile, ...entry }) => ({
        ...entry,
        text: fs.readFileSync(path.join(noticesDir, textFile), "utf8").trim(),
      }));
    });
}

const entries = [...collect(), ...nativeNotices()];
fs.mkdirSync(path.dirname(OUTPUT), { recursive: true });
fs.writeFileSync(OUTPUT, `${JSON.stringify(entries, null, 2)}\n`, "utf8");
console.log(`licenses: wrote ${entries.length} entries to ${path.relative(APP_DIR, OUTPUT)}`);

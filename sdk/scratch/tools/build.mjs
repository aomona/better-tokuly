// tools/build.mjs — Concatenates core + generated catalog + extension into
// dist/tokuly.scratch.js, the single file to load as a Scratch/TurboWarp
// extension URL. Deterministic: same inputs always produce the same bytes.
// Both dist/ and generated/ are build-time output (not committed); run
// `node tools/generate.mjs` first so the catalog exists.
//
// Usage: node tools/build.mjs [--check]
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const parts = ['src/tokuly_core.js', 'generated/tokuly_catalog.js', 'src/tokuly.js'];
const outPath = join(root, 'dist', 'tokuly.scratch.js');

function banner(catalog) {
  return [
    '// Tokuly Scratch extension bundle (generated). DO NOT EDIT BY HAND.',
    `// descriptor ${catalog.descriptorSha256} — ${catalog.serviceCount} services / ${catalog.methodCount} methods.`,
    '// Regenerate: node tools/generate.mjs && node tools/build.mjs (from sdk/scratch/).',
    '// Load this single file as the extension URL in Scratch / TurboWarp.',
    '',
  ].join('\n');
}

function main() {
  const check = process.argv.includes('--check');
  const catalog = JSON.parse(readFileSync(join(root, 'generated', 'tokuly_catalog.json'), 'utf8'));
  const chunks = [banner(catalog)];
  for (const part of parts) {
    const text = readFileSync(join(root, part), 'utf8');
    if (/(^|\n)\s*import\s+.+\s+from\s+['"]/.test(text) || /(^|\n)\s*export\s+/.test(text)) {
      throw new Error(`${part} must stay a plain script (no import/export) for single-file loading`);
    }
    chunks.push(`// ---- ${part} ----`);
    chunks.push(text.endsWith('\n') ? text : text + '\n');
  }
  const bundle = chunks.join('\n');
  if (check) {
    let current = null;
    try {
      current = readFileSync(outPath, 'utf8');
    } catch {
      current = null;
    }
    if (current !== bundle) {
      console.error(`drift: ${outPath}; run: node tools/build.mjs`);
      process.exit(1);
    }
    console.log(`build --check OK: ${Buffer.byteLength(bundle)} bytes.`);
    return;
  }
  mkdirSync(join(root, 'dist'), { recursive: true });
  writeFileSync(outPath, bundle);
  console.log(`wrote ${outPath} (${Buffer.byteLength(bundle)} bytes).`);
}

main();

#!/usr/bin/env node
/**
 * Generates `generated/ServiceCatalog.gs` from `sdk/catalog/rpcs.json`.
 *
 * The catalog is derived from the compiler-validated FileDescriptorSet
 * (`sdk/ir`), so language SDKs must never parse `.proto` text. This script
 * only re-shapes that machine-readable catalog into a GAS-friendly registry:
 * one compact tuple per RPC, `[name, camelName, kind, requestType,
 * responseType]`, grouped by service. No method is hand-picked, so coverage
 * always equals the catalog.
 *
 * Usage:
 *   node tools/generate.mjs [--check]
 * `--check` exits non-zero when the generated file is stale.
 */
import { readFileSync, writeFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const here = dirname(fileURLToPath(import.meta.url));
const sdkDir = resolve(here, '..');
const catalogPath = resolve(sdkDir, '..', 'catalog', 'rpcs.json');
const outPath = resolve(sdkDir, 'generated', 'ServiceCatalog.gs');

function serviceShortName(fqn) {
  const parts = fqn.split('.');
  return parts[parts.length - 1];
}

function generate() {
  const catalog = JSON.parse(readFileSync(catalogPath, 'utf8'));
  const lines = [];
  lines.push('/**');
  lines.push(' * GENERATED CODE — DO NOT EDIT.');
  lines.push(' *');
  lines.push(' * Source: sdk/catalog/rpcs.json (compiler-validated descriptors, do not');
  lines.push(' * parse .proto text). Regenerate with: node tools/generate.mjs');
  lines.push(' *');
  lines.push(` * descriptorSha256: ${catalog.descriptorSha256}`);
  lines.push(` * services: ${catalog.serviceCount}, methods: ${catalog.methodCount}`);
  lines.push(' *');
  lines.push(' * Method tuple layout: [name, camelName, kind, requestType, responseType].');
  lines.push(' * kind is "unary" or "server_streaming".');
  lines.push(' */');
  lines.push('');
  lines.push('var TOKULY_SERVICE_CATALOG = {');
  lines.push(`  sha256: '${catalog.descriptorSha256}',`);
  lines.push('  services: [');
  for (const service of catalog.services) {
    lines.push(`    { name: '${service.name}', shortName: '${serviceShortName(service.name)}', methods: [`);
    for (const method of service.methods) {
      lines.push(
        `      ['${method.name}', '${method.camelName}', '${method.kind}', ` +
        `'${method.requestType}', '${method.responseType}'],`,
      );
    }
    lines.push('    ] },');
  }
  lines.push('  ]');
  lines.push('};');
  lines.push('');
  lines.push('// Node.js export shim (ignored by Google Apps Script).');
  lines.push("if (typeof module !== 'undefined' && module.exports) {");
  lines.push('  module.exports = TOKULY_SERVICE_CATALOG;');
  lines.push('}');
  lines.push('');
  return { text: lines.join('\n'), catalog };
}

const args = new Set(process.argv.slice(2));
const { text, catalog } = generate();
if (args.has('--check')) {
  const current = readFileSync(outPath, 'utf8');
  if (current !== text) {
    console.error('generated/ServiceCatalog.gs is stale. Run: node tools/generate.mjs');
    process.exit(1);
  }
  console.log(`catalog is fresh: ${catalog.serviceCount} services, ${catalog.methodCount} methods.`);
} else {
  writeFileSync(outPath, text);
  console.log(`wrote generated/ServiceCatalog.gs: ${catalog.serviceCount} services, ${catalog.methodCount} methods.`);
}

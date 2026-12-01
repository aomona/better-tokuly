#!/usr/bin/env node
/**
 * Tokuly なでしこ SDK — code generator.
 *
 * Reads the compiler-validated catalog at sdk/catalog/rpcs.json
 * (itself generated from the protobuf FileDescriptorSet — never parse
 * .proto text) and regenerates:
 *   - src/catalog.mjs ................ generated service/method registry
 *   - nako/generated/services.nako3 ... one なでしこ function per RPC
 *
 * Reproducible: `node tools/generate.mjs` (or `npm run generate`).
 * Do not hand-edit generated files; edit this generator instead.
 */
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
const sdkRoot = path.resolve(here, '..');
const catalogPath = path.resolve(sdkRoot, '..', 'catalog', 'rpcs.json');

function nakoName(domain, shortService, method) {
  return `${domain}_${shortService}_${method}`;
}

function main() {
  const catalog = JSON.parse(readFileSync(catalogPath, 'utf8'));
  const services = catalog.services ?? [];
  const serviceCount = catalog.serviceCount ?? services.length;
  const methodCount = catalog.methodCount ?? services.reduce((n, s) => n + s.methods.length, 0);

  // ---- src/catalog.mjs ----
  const methodsEntries = [];
  const serviceSummaries = [];
  let unaryCount = 0;
  let streamingCount = 0;
  const seenNames = new Set();
  for (const service of services) {
    serviceSummaries.push({
      name: service.name,
      domain: service.domain,
      version: service.version,
      methodCount: service.methods.length,
    });
    for (const m of service.methods) {
      if (m.kind === 'server_streaming') streamingCount += 1;
      else unaryCount += 1;
      methodsEntries.push(
        `  ${JSON.stringify(`${service.name}/${m.name}`)}: ${JSON.stringify({
          service: service.name,
          domain: service.domain,
          name: m.name,
          camelName: m.camelName,
          fullName: m.fullName,
          path: m.path,
          kind: m.kind,
          requestType: m.requestType,
          responseType: m.responseType,
        })}`,
      );
    }
  }

  const catalogJs = `/**
 * GENERATED FILE — do not edit by hand.
 * Source: sdk/catalog/rpcs.json (descriptorSha256 ${catalog.descriptorSha256})
 * Generator: sdk/nadesiko/tools/generate.mjs
 * Covers ${serviceCount} services / ${methodCount} RPCs (${unaryCount} unary, ${streamingCount} server-streaming).
 */
export const DESCRIPTOR_SHA256 = ${JSON.stringify(catalog.descriptorSha256)};
export const SERVICE_COUNT = ${serviceCount};
export const METHOD_COUNT = ${methodCount};
export const UNARY_COUNT = ${unaryCount};
export const SERVER_STREAMING_COUNT = ${streamingCount};
export const SERVICES = ${JSON.stringify(serviceSummaries, null, 2)};
/** Keyed by "Service/Method" (PascalCase method name). */
export const METHODS = {
${methodsEntries.join(',\n')}
};
`;
  writeFileSync(path.join(sdkRoot, 'src', 'catalog.mjs'), catalogJs);

  // ---- nako/generated/services.nako3 ----
  mkdirSync(path.join(sdkRoot, 'nako', 'generated'), { recursive: true });
  const lines = [];
  lines.push(`# なでしこSDK自動生成サービス辞(全RPC対応)`);
  lines.push(`# 生成元: sdk/catalog/rpcs.json (descriptorSha256 ${catalog.descriptorSha256})`);
  lines.push(`# 生成器: sdk/nadesiko/tools/generate.mjs (npm run generate で再生成)`);
  lines.push(`# 対象: ${serviceCount}服務 / ${methodCount}要求 (${unaryCount}単発, ${streamingCount}逐次受信)`);
  lines.push(`# 手で直さず再生成すること。`);
  lines.push(`!『../../nako/tokuly.nako3』を取込`);
  lines.push(``);
  for (const service of services) {
    const shortService = service.name.split('.').pop();
    lines.push(`# --- ${service.name} (${service.methods.length}件) ---`);
    for (const m of service.methods) {
      const fname = nakoName(service.domain, shortService, m.name);
      if (seenNames.has(fname)) {
        throw new Error(`duplicate generated function name: ${fname}`);
      }
      seenNames.add(fname);
      const pathStr = `「${service.name}/${m.name}」`;
      if (m.kind === 'server_streaming') {
        lines.push(`●(CとREQで)${fname}とは`);
        lines.push(`  ${pathStr}をREQでCへトクリュ一括受信して戻す`);
        lines.push(`ここまで`);
      } else {
        lines.push(`●(CとREQで)${fname}とは`);
        lines.push(`  ${pathStr}をREQでCへトクリュ呼出して戻す`);
        lines.push(`ここまで`);
      }
      lines.push(``);
    }
  }
  writeFileSync(
    path.join(sdkRoot, 'nako', 'generated', 'services.nako3'),
    lines.join('\n'),
    'utf8',
  );

  console.log(
    `generated ${serviceCount} services / ${methodCount} methods ` +
      `(${unaryCount} unary, ${streamingCount} server-streaming) ` +
      `from descriptor ${String(catalog.descriptorSha256).slice(0, 12)}…`,
  );
  console.log(`- src/catalog.mjs`);
  console.log(`- nako/generated/services.nako3 (${seenNames.size} functions)`);
}

main();

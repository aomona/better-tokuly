/**
 * Generates `src/registry.ts` from `sdk/catalog/rpcs.json`.
 *
 * The catalog is produced from the compiler-validated `FileDescriptorSet`
 * (`sdk/ir/api.json` sibling), so this script never parses `.proto` text.
 * The generated registry gives every service/method a typed, importable
 * record and lets tests assert full API coverage independently of the
 * protobuf-es generated modules.
 *
 * Run: `node scripts/generate-registry.mjs` (or `pnpm generate:registry`)
 * from `sdk/typescript-effect/`.
 */
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const here = dirname(fileURLToPath(import.meta.url));
const packageDir = dirname(here);
const catalogPath = join(packageDir, "..", "catalog", "rpcs.json");
const outPath = join(packageDir, "src", "registry.ts");

const catalog = JSON.parse(readFileSync(catalogPath, "utf8"));

const quote = (value) => JSON.stringify(value);

// Never emit machine-local paths: the header stays a stable repo-relative path.
const catalogDisplayPath = "sdk/catalog/rpcs.json";

const lines = [];
lines.push(`// Code generated from ${catalogDisplayPath}. DO NOT EDIT.`);
lines.push(`// Regenerate with: node scripts/generate-registry.mjs`);
lines.push(`// Descriptor SHA-256: ${catalog.descriptorSha256}`);
lines.push(``);
lines.push(`/** Descriptor revision this registry was generated from. */`);
lines.push(`export const DESCRIPTOR_SHA256 = ${quote(catalog.descriptorSha256)};`);
lines.push(``);
lines.push(`/** Number of services in the catalog. */`);
lines.push(`export const SERVICE_COUNT = ${catalog.serviceCount};`);
lines.push(``);
lines.push(`/** Number of RPCs in the catalog. */`);
lines.push(`export const METHOD_COUNT = ${catalog.methodCount};`);
lines.push(``);
lines.push(`export type RpcKind = "unary" | "server_streaming";`);
lines.push(``);
lines.push(`export interface RegistryMethod {`);
lines.push(`  readonly service: string;`);
lines.push(`  readonly name: string;`);
lines.push(`  /** lowerCamelCase client method name. */`);
lines.push(`  readonly localName: string;`);
lines.push(`  readonly path: string;`);
lines.push(`  readonly kind: RpcKind;`);
lines.push(`  readonly requestType: string;`);
lines.push(`  readonly responseType: string;`);
lines.push(`}`);
lines.push(``);
lines.push(`export interface RegistryService {`);
lines.push(`  readonly name: string;`);
lines.push(`  readonly domain: string;`);
lines.push(`  readonly version: string;`);
lines.push(`  readonly methods: readonly RegistryMethod[];`);
lines.push(`}`);
lines.push(``);

const serviceChunks = [];
for (const service of catalog.services) {
  const methodLines = service.methods.map(
    (method) =>
      `    { service: ${quote(service.name)}, name: ${quote(method.name)}, localName: ${quote(method.camelName)}, path: ${quote(method.path)}, kind: ${quote(method.kind)}, requestType: ${quote(method.requestType)}, responseType: ${quote(method.responseType)} },`,
  );
  serviceChunks.push(
    `  {\n    name: ${quote(service.name)},\n    domain: ${quote(service.domain ?? "")},\n    version: ${quote(service.version ?? "")},\n    methods: [\n${methodLines.join("\n")}\n    ],\n  },`,
  );
}

lines.push(`/** Every Tokuly service with its RPCs, generated from the catalog. */`);
lines.push(`export const SERVICES: readonly RegistryService[] = [`);
lines.push(serviceChunks.join("\n"));
lines.push(`];`);
lines.push(``);
lines.push(`/** Fully-qualified service names, e.g. \`tokuly.identity.v1.AuthService\`. */`);
lines.push(`export const SERVICE_NAMES: readonly string[] = SERVICES.map((service) => service.name);`);
lines.push(``);
lines.push(`/** Connect paths (\`/service/Method\`) for every RPC. */`);
lines.push(
  `export const METHOD_PATHS: readonly string[] = SERVICES.flatMap((service) => service.methods.map((method) => method.path));`,
);
lines.push(``);

mkdirSync(dirname(outPath), { recursive: true });
writeFileSync(outPath, lines.join("\n"));

const methodCount = catalog.services.reduce((sum, service) => sum + service.methods.length, 0);
console.log(
  `wrote src/registry.ts: ${catalog.services.length} services, ${methodCount} methods, sha=${catalog.descriptorSha256.slice(0, 12)}`,
);

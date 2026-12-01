/**
 * Tokuly なでしこ SDK — JS equivalent of examples/hello.nako3.
 * Same flow through the same transport core (for environments where the
 * なでしこ runtime is unavailable). Run against the local mock:
 *   1. node test/mock.mjs --port 18080
 *   2. node examples/hello.mjs [baseUrl]
 */
import { TokulyClient } from '../src/client.mjs';

const baseUrl = process.argv[2] ?? 'http://127.0.0.1:18080';
const client = new TokulyClient({ baseUrl });

console.log('●対応版');
const { DESCRIPTOR_SHA256, SERVICE_COUNT, METHOD_COUNT } = await import('../src/catalog.mjs');
console.log(JSON.stringify({ descriptorSha256: DESCRIPTOR_SHA256, serviceCount: SERVICE_COUNT, methodCount: METHOD_COUNT }, null, 2));

console.log('●無名のCapability取得');
const auth = client.service('tokuly.identity.v1.AuthService');
const capabilities = await auth.getAuthCapabilities({});
console.log(JSON.stringify(capabilities, null, 2));
console.log(capabilities?.capabilities?.passkeysAvailable);

console.log('●誤りも取りこぼさない例');
try {
  await auth.checkHandle({ handle: 'rate-limited' });
} catch (error) {
  console.log(error.message);
  console.log('--機械可読の誤り辞--');
  console.log(JSON.stringify(error.toJSON?.() ?? String(error), null, 2));
}

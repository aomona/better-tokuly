/**
 * Runnable Node.js demo of the GAS SDK sources (no credentials needed).
 *
 * Spins up the zero-dependency contract mock server, builds a client with
 * the same `src/*.gs` + `generated/*.gs` files that run in Apps Script, and
 * performs one unary RPC and one server-streaming RPC.
 *
 * Run: node examples/node_quickstart.mjs
 */
import { readFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import vm from 'node:vm';
import { startMockServer } from '../test/mock_server.mjs';

const here = dirname(fileURLToPath(import.meta.url));
const sdkDir = resolve(here, '..');

function loadGasSources() {
  const sandbox = {
    console, fetch: globalThis.fetch, Buffer, URL, AbortController, TextEncoder, TextDecoder,
  };
  sandbox.globalThis = sandbox;
  vm.createContext(sandbox);
  for (const file of ['src/TokulyCore.gs', 'generated/ServiceCatalog.gs']) {
    vm.runInContext(readFileSync(resolve(sdkDir, file), 'utf8'), sandbox, { filename: file });
  }
  return sandbox.Tokuly;
}

const Tokuly = loadGasSources();
const mock = await startMockServer();
try {
  const client = Tokuly.createClient({ baseUrl: mock.url, accessToken: 'demo-token' });
  console.log(`Tokuly GAS SDK v${Tokuly.VERSION}: ${Tokuly.listServices().length} services loaded.`);

  const auth = client.service('tokuly.identity.v1.AuthService');
  const caps = await auth.getAuthCapabilities({});
  console.log('unary ->', JSON.stringify(caps));

  const geo = client.service('tokuly.geo.v1.LocationService');
  const messages = await geo.watchFriendLocations({});
  console.log('stream ->', JSON.stringify(messages));

  await client.forEach('tokuly.geo.v1.LocationService', 'WatchFriendLocations', {}, (message, i) => {
    console.log(`stream[${i}] ->`, JSON.stringify(message));
  });
} finally {
  await mock.close();
}

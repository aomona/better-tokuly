// examples/node_demo.mjs — Runnable without Tokuly credentials.
// Starts the local contract mock, then exercises the core client:
// unary call, error preservation, and a server-streaming watch.
import { createRequire } from 'node:module';
import { existsSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { startMockServer } from '../tests/mock_server.mjs';

const require = createRequire(import.meta.url);
const here = dirname(fileURLToPath(import.meta.url));
const generatedCatalogPath = join(here, '..', 'generated', 'tokuly_catalog.js');
if (!existsSync(generatedCatalogPath)) {
  throw new Error(
    `generated/tokuly_catalog.js is missing (build-time output, not committed). ` +
      `Run: node tools/generate.mjs (from sdk/scratch/)`,
  );
}
const Core = require(join(here, '..', 'src', 'tokuly_core.js'));
const Catalog = require(generatedCatalogPath);

const mock = await startMockServer();
try {
  const client = new Core.TokulyClient({
    baseUrl: mock.url,
    accessToken: 'contract-token',
    catalog: Catalog,
    clientName: 'tokuly-scratch-sdk/example',
  });

  const caps = await client.call('tokuly.identity.v1.AuthService', 'GetAuthCapabilities', {});
  console.log('unary response:', JSON.stringify(caps));

  try {
    await client.call('tokuly.identity.v1.AuthService', 'CheckHandle', { handle: 'rate-limited' });
  } catch (error) {
    console.log(`error preserved: http=${error.httpStatus} code=${error.code} reason=${error.reason}`);
    console.log('details:', JSON.stringify(error.details));
  }

  console.log('streaming WatchFriendLocations …');
  for await (const message of client.stream('tokuly.geo.v1.LocationService', 'WatchFriendLocations', {})) {
    console.log('  message:', JSON.stringify(message));
  }
  console.log('stream ended cleanly.');
} finally {
  await mock.close();
}

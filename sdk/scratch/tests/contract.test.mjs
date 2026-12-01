// tests/contract.test.mjs — Wire-behavior contract tests for the Scratch
// core client. Runs against the local mock in mock_server.mjs (which serves
// the shared sdk/contract/cases.json vectors), so no Tokuly credentials or
// network access are needed.
//
// Covers the shared contract checklist: request path, Connect headers,
// bearer token, protoJSON lowerCamelCase (nested, enum, repeated, int64,
// bytes, Timestamp, oneof), success decode, error preservation (status /
// code / message / details / x-tokuly-error reason / raw body), and
// server-streaming data / end / error frames.
import test from 'node:test';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { existsSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { startMockServer } from './mock_server.mjs';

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

let mock;

test.before(async () => {
  mock = await startMockServer();
});

test.after(async () => {
  await mock.close();
});

function client(extra = {}) {
  return new Core.TokulyClient({
    baseUrl: mock.url,
    accessToken: 'contract-token',
    catalog: Catalog,
    timeoutMs: 5000,
    ...extra,
  });
}

async function recorded(path) {
  const res = await fetch(`${mock.url}/__contract/requests`);
  const { requests } = await res.json();
  const hit = requests.filter((r) => r.path === path).at(-1);
  assert.ok(hit, `expected a recorded request for ${path}`);
  return hit;
}

test('auth-capabilities: empty unary body, path, headers, lowerCamelCase response', async () => {
  await fetch(`${mock.url}/__contract/reset`, { method: 'POST' });
  const out = await client().call('tokuly.identity.v1.AuthService', 'GetAuthCapabilities', {});
  assert.deepEqual(out, { capabilities: { passkeysAvailable: true } });
  const hit = await recorded('/tokuly.identity.v1.AuthService/GetAuthCapabilities');
  assert.equal(hit.method, 'POST');
  assert.deepEqual(hit.body, {});
  assert.equal(hit.headers['content-type'], 'application/json');
  assert.equal(hit.headers['connect-protocol-version'], '1');
  assert.equal(hit.headers['authorization'], 'Bearer contract-token');
});

test('sign-in: nested message, enum string, booleans pass through untouched', async () => {
  const out = await client().call('tokuly.identity.v1.AuthService', 'SignIn', {
    identifier: 'alice',
    password: 'secret',
    client: {
      platform: 'PLATFORM_ANDROID',
      deviceName: 'Pixel 10',
      appVersion: '1.0.0',
      deviceId: 'device-1',
      locale: 'ja-JP',
      timeZone: 'Asia/Tokyo',
    },
    addAccount: false,
  });
  assert.equal(out.accessToken, 'access-token');
  assert.equal(out.mfaRequired, false);
  const hit = await recorded('/tokuly.identity.v1.AuthService/SignIn');
  assert.equal(hit.body.client.platform, 'PLATFORM_ANDROID');
  assert.equal(hit.body.client.timeZone, 'Asia/Tokyo');
  assert.equal(hit.body.addAccount, false);
});

test('update-space: Timestamp string, repeated, enum, bool in one body', async () => {
  const body = {
    spaceId: 'space-1',
    title: '勉強会',
    tags: ['study', 'friends'],
    setTags: true,
    audience: 'SPACE_AUDIENCE_FRIENDS',
    scheduledAt: '2026-12-01T10:00:00Z',
  };
  await client().call('tokuly.spaces.v1.SpaceService', 'UpdateSpace', body);
  const hit = await recorded('/tokuly.spaces.v1.SpaceService/UpdateSpace');
  assert.deepEqual(hit.body, body);
});

test('follow-prefs: int64 stays a protoJSON string', async () => {
  await client().call('tokuly.social.v1.FollowService', 'UpdateFollowPrefs', {
    userId: 'user-1',
    muted: true,
    muteSeconds: '3600',
    notifyLevel: 'FOLLOW_NOTIFY_LEVEL_ALL',
  });
  const hit = await recorded('/tokuly.social.v1.FollowService/UpdateFollowPrefs');
  assert.equal(hit.body.muteSeconds, '3600');
  assert.equal(typeof hit.body.muteSeconds, 'string');
});

test('cut-out-subject: bytes stay base64', async () => {
  await client().call('tokuly.stamp.v1.StampLibraryService', 'CutOutSubject', { image: 'AQID' });
  const hit = await recorded('/tokuly.stamp.v1.StampLibraryService/CutOutSubject');
  assert.equal(hit.body.image, 'AQID');
});

test('block-sender: oneof serializes as exactly one member', async () => {
  await client().call('tokuly.ask.v1.QuestionBoxService', 'BlockSender', { questionId: 'question-1' });
  const hit = await recorded('/tokuly.ask.v1.QuestionBoxService/BlockSender');
  assert.deepEqual(hit.body, { questionId: 'question-1' });
});

test('connect-error: status/code/message/details/reason preserved', async () => {
  const err = await client()
    .call('tokuly.identity.v1.AuthService', 'CheckHandle', { handle: 'rate-limited' })
    .then(
      () => null,
      (e) => e,
    );
  assert.ok(err, 'expected the call to reject');
  assert.equal(err.name, 'TokulyError');
  assert.equal(err.httpStatus, 429);
  assert.equal(err.code, 'resource_exhausted');
  assert.equal(err.message, '[resource_exhausted] too many handle checks');
  assert.deepEqual(err.details, [{ type: 'google.protobuf.StringValue', value: 'RATE_LIMITED' }]);
  assert.equal(err.reason, 'RATE_LIMITED');
  assert.equal(err.headers['x-tokuly-error'], 'RATE_LIMITED');
  assert.equal(err.rawBody, null);
});

test('non-json-error: HTTP status and raw body preserved', async () => {
  const err = await client()
    .call('tokuly.identity.v1.AuthService', 'VerifyEmail', { token: 'gateway-error' })
    .then(
      () => null,
      (e) => e,
    );
  assert.ok(err, 'expected the call to reject');
  assert.equal(err.httpStatus, 502);
  assert.equal(err.rawBody, 'bad gateway');
  assert.equal(err.code, 'unknown');
});

test('streaming success: two data frames then a clean end frame', async () => {
  await fetch(`${mock.url}/__contract/reset`, { method: 'POST' });
  const seen = [];
  for await (const message of client().stream('tokuly.geo.v1.LocationService', 'WatchFriendLocations', {})) {
    seen.push(message);
  }
  assert.equal(seen.length, 2);
  assert.equal(seen[0].location.userId, 'user-1');
  assert.equal(seen[1].location.userId, 'user-2');
  const hit = await recorded('/tokuly.geo.v1.LocationService/WatchFriendLocations');
  assert.equal(hit.headers['content-type'], 'application/connect+json');
  assert.equal(hit.headers['connect-protocol-version'], '1');
});

test('streaming end-frame error surfaces code and message', async () => {
  const seen = [];
  const err = await (async () => {
    try {
      for await (const message of client().stream('tokuly.geo.v1.LocationService', 'WatchLiveShare', {
        token: 'expired-token',
      })) {
        seen.push(message);
      }
      return null;
    } catch (e) {
      return e;
    }
  })();
  assert.deepEqual(seen, []);
  assert.ok(err, 'expected the stream to reject');
  assert.equal(err.code, 'permission_denied');
  assert.match(err.message, /location sharing is disabled/);
});

test('unknown service/method rejected client-side without network traffic', async () => {
  await fetch(`${mock.url}/__contract/reset`, { method: 'POST' });
  const err = await client()
    .call('tokuly.identity.v1.NopeService', 'Nope', {})
    .then(
      () => null,
      (e) => e,
    );
  assert.ok(err);
  assert.equal(err.code, 'unimplemented');
  const res = await fetch(`${mock.url}/__contract/requests`);
  const { requests } = await res.json();
  assert.equal(requests.length, 0);
});

test('token provider functions and x-tokuly-client header are honored', async () => {
  await fetch(`${mock.url}/__contract/reset`, { method: 'POST' });
  const c = client({ accessToken: async () => 'dynamic-token', clientName: 'scratch-test/1.0' });
  await c.call('tokuly.identity.v1.AuthService', 'GetAuthCapabilities', {});
  const hit = await recorded('/tokuly.identity.v1.AuthService/GetAuthCapabilities');
  assert.equal(hit.headers['authorization'], 'Bearer dynamic-token');
  assert.equal(hit.headers['x-tokuly-client'], 'scratch-test/1.0');
});

test('envelope scanner decodes incrementally across chunk boundaries', () => {
  const { EnvelopeScanner } = Core;
  const frame = Buffer.concat([
    Buffer.from([0x00, 0x00, 0x00, 0x00, 0x02]),
    Buffer.from('{}'),
    Buffer.from([0x02, 0x00, 0x00, 0x00, 0x02]),
    Buffer.from('{}'),
  ]);
  const scanner = new EnvelopeScanner();
  const first = scanner.push(frame.subarray(0, 3));
  assert.equal(first.length, 0);
  const rest = scanner.push(frame.subarray(3));
  assert.equal(rest.length, 2);
  assert.equal(rest[0].end, false);
  assert.equal(rest[1].end, true);
});

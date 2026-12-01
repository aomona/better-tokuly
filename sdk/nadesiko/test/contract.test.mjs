/**
 * Tokuly なでしこ SDK — contract tests (no credentials, in-process mock).
 *
 * Mirrors sdk/contract/cases.json against the Tier 3 transport client:
 * request paths, Connect headers, bearer tokens, protoJSON lowerCamelCase,
 * nested/enum/repeated/int64/bytes/Timestamp/oneof passthrough, Connect
 * errors (code/message/details/x-tokuly-error), non-JSON gateway errors,
 * and incremental server-streaming (success + end-frame errors).
 *
 * Run: npm test  (node --test test/*.test.mjs)
 */
import assert from 'node:assert/strict';
import test from 'node:test';
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  TokulyClient,
  TokulyError,
  EnvelopeDecoder,
  encodeEnvelope,
  ENVELOPE_DATA,
} from '../src/client.mjs';
import { METHODS, SERVICES, SERVICE_COUNT, METHOD_COUNT, DESCRIPTOR_SHA256 } from '../src/catalog.mjs';
import { startMockServer, holdSecondFrame, holdGates } from './mock.mjs';

const here = path.dirname(fileURLToPath(import.meta.url));
const RPCS_PATH = path.resolve(here, '..', '..', 'catalog', 'rpcs.json');

function loadExpectedCatalog() {
  return JSON.parse(readFileSync(RPCS_PATH, 'utf8'));
}

function clientFor(url, extra = {}) {
  return new TokulyClient({ baseUrl: url, ...extra });
}

async function recordedRequests(url) {
  const res = await fetch(`${url}/__contract/requests`);
  return (await res.json()).requests;
}

async function resetRequests(url) {
  await fetch(`${url}/__contract/reset`, { method: 'POST' });
}

test('catalog covers the whole API surface described by sdk/catalog/rpcs.json', () => {
  const expected = loadExpectedCatalog();
  const expectedServices = expected.serviceCount ?? expected.services.length;
  const expectedMethods = expected.methodCount
    ?? expected.services.reduce((n, s) => n + s.methods.length, 0);
  assert.equal(SERVICE_COUNT, expectedServices);
  assert.equal(METHOD_COUNT, expectedMethods);
  assert.equal(Object.keys(METHODS).length, expectedMethods);
  assert.equal(SERVICES.length, expectedServices);
  assert.equal(DESCRIPTOR_SHA256, expected.descriptorSha256);
  assert.match(DESCRIPTOR_SHA256, /^[0-9a-f]{64}$/);
  const kinds = { unary: 0, server_streaming: 0 };
  for (const entry of Object.values(METHODS)) {
    assert.ok(entry.service && entry.name && entry.path && entry.kind);
    assert.equal(entry.path, `/${entry.service}/${entry.name}`);
    kinds[entry.kind] += 1;
  }
  const expectedKinds = { unary: 0, server_streaming: 0 };
  for (const service of expected.services) {
    for (const m of service.methods) expectedKinds[m.kind] += 1;
  }
  assert.equal(kinds.unary, expectedKinds.unary);
  assert.equal(kinds.server_streaming, expectedKinds.server_streaming);
});

test('unary: empty request, bearer token, Connect headers, lowerCamelCase response', async () => {
  const { url, close } = await startMockServer();
  try {
    const client = clientFor(url, { accessToken: 'contract-token' });
    const res = await client.call('tokuly.identity.v1.AuthService', 'GetAuthCapabilities', {});
    assert.deepEqual(res, { capabilities: { passkeysAvailable: true } });
    const [recorded] = await recordedRequests(url);
    assert.equal(recorded.method, 'POST');
    assert.equal(recorded.path, '/tokuly.identity.v1.AuthService/GetAuthCapabilities');
    assert.equal(recorded.headers.authorization, 'Bearer contract-token');
    assert.equal(recorded.headers['connect-protocol-version'], '1');
    assert.match(recorded.headers['content-type'], /application\/json/);
    assert.deepEqual(recorded.body, {});
  } finally {
    await close();
  }
});

test('unary: nested message, enum, repeated, Timestamp and oneof pass through as protoJSON', async () => {
  const { url, close } = await startMockServer();
  try {
    const client = clientFor(url);
    const signIn = await client.call('tokuly.identity.v1.AuthService', 'SignIn', {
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
    assert.equal(signIn.accessToken, 'access-token');
    const update = await client.call('tokuly.spaces.v1.SpaceService', 'UpdateSpace', {
      spaceId: 'space-1',
      title: '勉強会',
      tags: ['study', 'friends'],
      setTags: true,
      audience: 'SPACE_AUDIENCE_FRIENDS',
      scheduledAt: '2026-12-01T10:00:00Z',
    });
    assert.deepEqual(update, {});
    const block = await client.call('tokuly.ask.v1.QuestionBoxService', 'BlockSender', { questionId: 'question-1' });
    assert.deepEqual(block, {});
    const [, , recorded] = await recordedRequests(url);
    assert.equal(recorded.path, '/tokuly.ask.v1.QuestionBoxService/BlockSender');
    assert.deepEqual(recorded.body, { questionId: 'question-1' });
  } finally {
    await close();
  }
});

test('unary: int64 stays a string and bytes stay base64 (protoJSON)', async () => {
  const { url, close } = await startMockServer();
  try {
    const client = clientFor(url);
    await client.call('tokuly.social.v1.FollowService', 'UpdateFollowPrefs', {
      userId: 'user-1',
      muted: true,
      muteSeconds: '3600',
      notifyLevel: 'FOLLOW_NOTIFY_LEVEL_ALL',
    });
    await client.call('tokuly.stamp.v1.StampLibraryService', 'CutOutSubject', { image: 'AQID' });
    const requests = await recordedRequests(url);
    assert.equal(requests[0].body.muteSeconds, '3600');
    assert.equal(typeof requests[0].body.muteSeconds, 'string');
    assert.equal(requests[1].body.image, 'AQID');
  } finally {
    await close();
  }
});

test('unary: Connect error keeps status/code/message/details/reason', async () => {
  const { url, close } = await startMockServer();
  try {
    const client = clientFor(url);
    await assert.rejects(client.call('tokuly.identity.v1.AuthService', 'CheckHandle', { handle: 'rate-limited' }), (error) => {
      assert.ok(error instanceof TokulyError);
      assert.equal(error.httpStatus, 429);
      assert.equal(error.code, 'resource_exhausted');
      assert.equal(error.message.includes('too many handle checks'), true);
      assert.equal(error.reason, 'RATE_LIMITED');
      assert.equal(error.path, '/tokuly.identity.v1.AuthService/CheckHandle');
      assert.ok(Array.isArray(error.details) && error.details.length === 1);
      assert.equal(error.details[0].type, 'google.protobuf.StringValue');
      return true;
    });
  } finally {
    await close();
  }
});

test('unary: non-JSON gateway error keeps status and raw body', async () => {
  const { url, close } = await startMockServer();
  try {
    const client = clientFor(url);
    await assert.rejects(client.call('tokuly.identity.v1.AuthService', 'VerifyEmail', { token: 'gateway-error' }), (error) => {
      assert.ok(error instanceof TokulyError);
      assert.equal(error.httpStatus, 502);
      assert.equal(error.rawBody, 'bad gateway');
      return true;
    });
  } finally {
    await close();
  }
});

test('service(): typed-lookup proxy exposes every method of a service', async () => {
  const { url, close } = await startMockServer();
  try {
    const client = clientFor(url, { accessToken: 'contract-token' });
    const auth = client.service('tokuly.identity.v1.AuthService');
    assert.equal(typeof auth.signIn, 'function');
    assert.equal(typeof auth.SignIn, 'function');
    assert.equal(auth.signIn.kind, 'unary');
    assert.equal(auth.signIn.path, '/tokuly.identity.v1.AuthService/SignIn');
    const res = await auth.getAuthCapabilities({});
    assert.equal(res.capabilities.passkeysAvailable, true);
    const geo = client.service('tokuly.geo.v1.LocationService');
    assert.equal(geo.watchFriendLocations.kind, 'server_streaming');
    const seen = [];
    for await (const m of geo.watchFriendLocations({})) seen.push(m?.location?.userId);
    assert.deepEqual(seen, ['user-1', 'user-2']);
    const collected = await geo.watchFriendLocations.collect({});
    assert.equal(collected.length, 2);
  } finally {
    await close();
  }
});

test('streaming: two data frames then a clean end frame', async () => {
  const { url, close } = await startMockServer();
  try {
    const client = clientFor(url);
    const messages = [];
    for await (const m of client.callStream('tokuly.geo.v1.LocationService', 'WatchFriendLocations', {})) {
      messages.push(m);
    }
    assert.deepEqual(messages, [{ location: { userId: 'user-1' } }, { location: { userId: 'user-2' } }]);
    const [recorded] = await recordedRequests(url);
    assert.equal(recorded.streaming, true);
    assert.match(recorded.headers['content-type'], /application\/connect\+json/);
    assert.equal(recorded.headers['connect-protocol-version'], '1');
    assert.deepEqual(recorded.body, {});
  } finally {
    await close();
  }
});

test('streaming: decoding is incremental (first frame yields before the stream ends)', async () => {
  const { url, close } = await startMockServer();
  const release = holdSecondFrame('incremental-proof');
  try {
    const client = new TokulyClient({
      baseUrl: url,
      headers: { 'x-test-hold': 'incremental-proof' },
    });
    const iterator = client.callStream('tokuly.geo.v1.LocationService', 'WatchFriendLocations', {})[Symbol.asyncIterator]();
    const first = await Promise.race([
      iterator.next(),
      new Promise((_, reject) => setTimeout(() => reject(new Error('timed out waiting for the first frame: decoding is not incremental')), 5000)),
    ]);
    assert.equal(first.done, false);
    assert.deepEqual(first.value, { location: { userId: 'user-1' } });
    // The second frame must not have been sent yet: the mock is still holding it.
    assert.equal(holdGates.get('incremental-proof').secondFrameSent, false);
    release();
    const rest = [];
    let result = await iterator.next();
    while (!result.done) {
      rest.push(result.value);
      result = await iterator.next();
    }
    assert.deepEqual(rest, [{ location: { userId: 'user-2' } }]);
  } finally {
    release();
    await close();
  }
});

test('streaming: end-frame error surfaces as TokulyError with code/message', async () => {
  const { url, close } = await startMockServer();
  try {
    const client = clientFor(url);
    const seen = [];
    await assert.rejects(
      (async () => {
        for await (const m of client.callStream('tokuly.geo.v1.LocationService', 'WatchLiveShare', { token: 'expired-token' })) {
          seen.push(m);
        }
      })(),
      (error) => {
        assert.ok(error instanceof TokulyError);
        assert.equal(error.code, 'permission_denied');
        assert.ok(error.message.includes('location sharing is disabled'));
        return true;
      },
    );
    assert.deepEqual(seen, []);
  } finally {
    await close();
  }
});

test('client sends platform, custom headers and supports token providers and timeouts', async () => {
  const { url, close } = await startMockServer();
  try {
    const client = new TokulyClient({
      baseUrl: url,
      accessToken: async () => 'provider-token',
      clientPlatform: 'nadesiko-sdk/0.1.0',
      headers: { 'x-test-custom': 'custom-value' },
    });
    await client.call('tokuly.identity.v1.AuthService', 'GetAuthCapabilities', {});
    const [recorded] = await recordedRequests(url);
    assert.equal(recorded.headers.authorization, 'Bearer provider-token');
    assert.equal(recorded.headers['x-tokuly-client'], 'nadesiko-sdk/0.1.0');
    assert.equal(recorded.headers['x-test-custom'], 'custom-value');

    const slow = new TokulyClient({ baseUrl: url, timeoutMs: 50 });
    await assert.rejects(slow.call('__test', 'delay?ms=500', {}), (error) => {
      assert.ok(!(error instanceof TokulyError), 'timeouts surface as abort errors, not TokulyError');
      assert.match(String(error?.name ?? ''), /Abort|Timeout/i);
      return true;
    });
  } finally {
    await close();
  }
});

test('EnvelopeDecoder reassembles frames split across arbitrary chunk boundaries', () => {
  const decoder = new EnvelopeDecoder();
  const payload = Buffer.from(JSON.stringify({ location: { userId: 'user-1' } }), 'utf8');
  const wire = encodeEnvelope(ENVELOPE_DATA, payload);
  const frames = [];
  for (let i = 0; i < wire.length; i += 1) {
    for (const frame of decoder.push(wire.subarray(i, i + 1))) frames.push(frame);
  }
  assert.equal(frames.length, 1);
  assert.equal(frames[0].flags, ENVELOPE_DATA);
  assert.deepEqual(JSON.parse(frames[0].data.toString('utf8')), { location: { userId: 'user-1' } });
});

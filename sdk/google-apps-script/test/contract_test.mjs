/**
 * Contract/smoke tests for the Google Apps Script SDK.
 *
 * Zero dependencies, no real Tokuly credentials: every live assertion runs
 * against the in-process mock server in `mock_server.mjs`, which replays the
 * language-neutral vectors in `sdk/contract/cases.json` (request path,
 * Connect headers, bearer token, protoJSON lowerCamelCase, nested/enum/
 * repeated/int64/bytes/Timestamp/oneof passthrough, success decode, Connect
 * error preservation incl. `x-tokuly-error`, non-JSON gateway errors, and
 * server-streaming data/end/error frames).
 *
 * The GAS sources (`src/*.gs`, `generated/*.gs`) are loaded with `vm` as
 * plain scripts — the same concatenation model GAS uses — so the tests also
 * prove the files parse and run without modules or npm.
 *
 * Run: node --test test/
 */
import { describe, it, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import vm from 'node:vm';
import { startMockServer, encodeConnectStream } from './mock_server.mjs';

const here = dirname(fileURLToPath(import.meta.url));
const sdkDir = resolve(here, '..');

function loadGasSources() {
  const sandbox = {
    console,
    fetch: globalThis.fetch,
    Buffer,
    URL,
    URLSearchParams,
    AbortController,
    TextEncoder,
    TextDecoder,
  };
  sandbox.globalThis = sandbox;
  vm.createContext(sandbox);
  for (const file of ['src/TokulyCore.gs', 'generated/ServiceCatalog.gs']) {
    const code = readFileSync(resolve(sdkDir, file), 'utf8');
    vm.runInContext(code, sandbox, { filename: file });
  }
  assert.ok(sandbox.Tokuly, 'Tokuly global must be defined');
  assert.ok(sandbox.TOKULY_SERVICE_CATALOG, 'catalog global must be defined');
  return sandbox.Tokuly;
}

let Tokuly;
let mock;
let baseUrl;

async function recordedRequests() {
  const res = await fetch(`${baseUrl}/__contract/requests`);
  return (await res.json()).requests;
}

async function resetRequests() {
  await fetch(`${baseUrl}/__contract/reset`, { method: 'POST' });
}

function client(token = 'contract-token') {
  return Tokuly.createClient({ baseUrl, accessToken: token });
}

/**
 * SDK results are created inside the `vm` sandbox (GAS concatenation model),
 * so their prototypes differ from this realm's. Normalize through JSON before
 * structural assertions.
 */
function norm(value) {
  if (value && typeof value === 'object') return JSON.parse(JSON.stringify(value));
  return value;
}

describe('GAS SDK contract suite', () => {
  before(async () => {
    Tokuly = loadGasSources();
    mock = await startMockServer();
    baseUrl = mock.url;
  });

  after(async () => {
    await mock.close();
  });

  it('covers the whole API surface from the generated catalog', () => {
    const catalog = JSON.parse(
      readFileSync(resolve(sdkDir, '..', 'catalog', 'rpcs.json'), 'utf8'),
    );
    const services = Tokuly.listServices();
    assert.equal(services.length, catalog.serviceCount);
    let total = 0;
    let streaming = 0;
    const streamingMethods = [];
    for (const name of services) {
      for (const meta of Tokuly.listMethods(name)) {
        total++;
        if (meta.kind === 'server_streaming') {
          streaming++;
          streamingMethods.push(`${name}/${meta.name}`);
        }
      }
    }
    assert.equal(total, catalog.methodCount);
    assert.equal(streaming, streamingMethods.length);
    assert.deepEqual(streamingMethods.sort(), [
      'tokuly.geo.v1.LocationService/WatchFriendLocations',
      'tokuly.geo.v1.LocationService/WatchLiveShare',
      'tokuly.media.v1.MediaService/WatchAsset',
      'tokuly.social.v1.FriendService/DiscoverNearby',
    ]);
    const generatedText = readFileSync(resolve(sdkDir, 'generated', 'ServiceCatalog.gs'), 'utf8');
    assert.ok(
      generatedText.includes(`sha256: '${catalog.descriptorSha256}'`),
      'generated catalog must pin the descriptor SHA-256 it was built from',
    );
  });

  it('auth-capabilities: empty request, bearer token, Connect headers', async () => {
    await resetRequests();
    const auth = client().service('tokuly.identity.v1.AuthService');
    const body = await auth.getAuthCapabilities({});
    assert.deepEqual(norm(body), { capabilities: { passkeysAvailable: true } });
    // Both PascalCase and camelCase wrappers exist and are the same function.
    assert.equal(typeof auth.GetAuthCapabilities, 'function');
    assert.equal(auth.GetAuthCapabilities, auth.getAuthCapabilities);
    const [seen] = await recordedRequests();
    assert.equal(seen.path, '/tokuly.identity.v1.AuthService/GetAuthCapabilities');
    assert.equal(seen.method, 'POST');
    assert.equal(seen.headers['content-type'], 'application/json');
    assert.equal(seen.headers['connect-protocol-version'], '1');
    assert.equal(seen.headers['authorization'], 'Bearer contract-token');
  });

  it('sign-in: nested message, enum, lowerCamelCase preserved', async () => {
    await resetRequests();
    const request = {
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
    };
    const body = await client().call('tokuly.identity.v1.AuthService', 'SignIn', request);
    assert.equal(body.accessToken, 'access-token');
    assert.equal(body.sessionId, 'session-1');
    const [seen] = await recordedRequests();
    assert.deepEqual(norm(seen.body), norm(request));
  });

  it('update-space: Timestamp, repeated, enum passthrough', async () => {
    const request = {
      spaceId: 'space-1',
      title: '勉強会',
      tags: ['study', 'friends'],
      setTags: true,
      audience: 'SPACE_AUDIENCE_FRIENDS',
      scheduledAt: '2026-12-01T10:00:00Z',
    };
    const body = await client().call('tokuly.spaces.v1.SpaceService', 'UpdateSpace', request);
    assert.deepEqual(norm(body), {});
    const [seen] = (await recordedRequests()).slice(-1);
    assert.deepEqual(norm(seen.body), norm(request));
  });

  it('follow-prefs: int64 stays a JSON string', async () => {
    const request = {
      userId: 'user-1',
      muted: true,
      muteSeconds: Tokuly.int64(3600),
      notifyLevel: 'FOLLOW_NOTIFY_LEVEL_ALL',
    };
    await client().call('tokuly.social.v1.FollowService', 'UpdateFollowPrefs', request);
    const [seen] = (await recordedRequests()).slice(-1);
    assert.equal(seen.body.muteSeconds, '3600');
  });

  it('cut-out-subject: bytes stay base64', async () => {
    const raw = [0x01, 0x02, 0x03];
    const request = { image: Tokuly.base64Encode(raw) };
    assert.equal(request.image, 'AQID');
    await client().call('tokuly.stamp.v1.StampLibraryService', 'CutOutSubject', request);
    const [seen] = (await recordedRequests()).slice(-1);
    assert.deepEqual(seen.body, { image: 'AQID' });
    assert.deepEqual(norm(Tokuly.base64Decode('AQID')), raw);
  });

  it('block-sender: oneof serialized as a single member', async () => {
    const body = await client().call(
      'tokuly.ask.v1.QuestionBoxService', 'BlockSender', { questionId: 'question-1' });
    assert.deepEqual(norm(body), {});
    const [seen] = (await recordedRequests()).slice(-1);
    assert.deepEqual(seen.body, { questionId: 'question-1' });
  });

  it('connect-error: status/code/message/details/reason preserved', async () => {
    await resetRequests();
    const err = await client()
      .call('tokuly.identity.v1.AuthService', 'CheckHandle', { handle: 'rate-limited' })
      .then(() => assert.fail('must throw'), (e) => e);
    assert.ok(Tokuly.isTokulyError(err));
    assert.equal(err.name, 'TokulyError');
    assert.equal(err.httpStatus, 429);
    assert.equal(err.code, 'resource_exhausted');
    assert.equal(err.message, 'too many handle checks');
    assert.equal(err.reason, 'RATE_LIMITED');
    assert.deepEqual(norm(err.details), [{ type: 'google.protobuf.StringValue', value: 'RATE_LIMITED' }]);
    assert.equal(err.headers['x-tokuly-error'], 'RATE_LIMITED');
  });

  it('non-json-error: HTTP status and raw body preserved', async () => {
    const err = await client()
      .call('tokuly.identity.v1.AuthService', 'VerifyEmail', { token: 'gateway-error' })
      .then(() => assert.fail('must throw'), (e) => e);
    assert.ok(Tokuly.isTokulyError(err));
    assert.equal(err.httpStatus, 502);
    assert.equal(err.rawBody, 'bad gateway');
  });

  it('watch-friend-locations: streaming success with 2 data frames', async () => {
    await resetRequests();
    const geo = client().service('tokuly.geo.v1.LocationService');
    const messages = await geo.watchFriendLocations({});
    assert.deepEqual(norm(messages), [{ location: { userId: 'user-1' } }, { location: { userId: 'user-2' } }]);
    const [seen] = await recordedRequests();
    assert.equal(seen.path, '/tokuly.geo.v1.LocationService/WatchFriendLocations');
    assert.equal(seen.headers['content-type'], 'application/connect+json');
    assert.equal(seen.headers['connect-protocol-version'], '1');
    // forEach delivers messages in order through the stream API.
    const delivered = [];
    const count = await geo
      .callMethod('WatchFriendLocations', {})
      .then(async (all) => {
        for (const [i, m] of all.entries()) delivered.push([i, m]);
        return all.length;
      });
    assert.equal(count, 2);
    assert.deepEqual(norm(delivered[1][1]), { location: { userId: 'user-2' } });
  });

  it('watch-live-share: streaming end-frame error preserved', async () => {
    const err = await client()
      .collect('tokuly.geo.v1.LocationService', 'WatchLiveShare', { token: 'expired-token' })
      .then(() => assert.fail('must throw'), (e) => e);
    assert.ok(Tokuly.isTokulyError(err));
    assert.equal(err.code, 'permission_denied');
    assert.equal(err.message, 'location sharing is disabled');
  });

  it('unknown service/method fails fast with TokulyError', () => {
    assert.throws(() => client().service('tokuly.nope.v1.NopeService'), /Unknown Tokuly service/);
    assert.throws(
      () => client().call('tokuly.identity.v1.AuthService', 'Nope', {}),
      /Unknown method/,
    );
    assert.throws(
      () => client().collect('tokuly.identity.v1.AuthService', 'SignIn', {}),
      /not server-streaming/,
    );
  });

  it('helpers: timestamp, headers, envelope unit decode', () => {
    assert.equal(Tokuly.toTimestamp(new Date('2026-12-01T10:00:00.000Z')), '2026-12-01T10:00:00.000Z');
    assert.equal(
      Tokuly.buildUrl('https://api.tokuly.example/', 'tokuly.identity.v1.AuthService', 'SignIn'),
      'https://api.tokuly.example/tokuly.identity.v1.AuthService/SignIn',
    );
    const bytes = Array.from(
      encodeConnectStream([{ a: 1 }], { error: { code: 'oops', message: 'boom' } }),
    );
    const endOnly = encodeConnectStream([], {});
    assert.deepEqual(norm(Tokuly.decodeConnectStream(Array.from(endOnly), {}, 200).messages), []);
    assert.throws(
      () => Tokuly.decodeConnectStream(bytes, { 'x-tokuly-error': 'E' }, 200),
      (e) => e.code === 'oops' && e.message === 'boom',
    );
  });

  it('custom headers and client platform are sent', async () => {
    await resetRequests();
    const c = Tokuly.createClient({
      baseUrl,
      accessToken: 'abc',
      headers: { 'x-custom': 'yes' },
      clientPlatform: 'gas/1.0',
    });
    await c.call('tokuly.ask.v1.QuestionBoxService', 'BlockSender', { questionId: 'question-1' });
    const [seen] = await recordedRequests();
    assert.equal(seen.headers['x-custom'], 'yes');
    assert.equal(seen.headers['x-tokuly-client'], 'gas/1.0');
  });
});

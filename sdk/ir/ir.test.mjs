import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { readFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import test from 'node:test';
import { fileURLToPath } from 'node:url';

const ir = JSON.parse(await readFile(new URL('./api.json', import.meta.url), 'utf8'));
const root = fileURLToPath(new URL('../..', import.meta.url));

function descriptorJson() {
  const directory = mkdtempSync(join(tmpdir(), 'tokuly-ir-test-'));
  try {
    const output = join(directory, 'descriptors.json');
    execFileSync('buf', [
      'build',
      '--as-file-descriptor-set',
      '--exclude-source-info',
      '-o',
      `${output}#format=json`,
      '.',
    ], { cwd: root, stdio: 'pipe' });
    return JSON.parse(readFileSync(output, 'utf8'));
  } finally {
    rmSync(directory, { recursive: true, force: true });
  }
}

function countMessages(messages) {
  return (messages ?? []).reduce(
    (sum, message) => sum + 1 + countMessages(message.nestedType),
    0,
  );
}

function countNestedEnums(messages) {
  return (messages ?? []).reduce(
    (sum, message) => sum + (message.enumType?.length ?? 0) + countNestedEnums(message.nestedType),
    0,
  );
}

function descriptorCounts(document) {
  const files = (document.file ?? []).filter((file) => file.name?.startsWith('tokuly/'));
  const services = files.flatMap((file) => file.service ?? []);
  const methods = services.flatMap((service) => service.method ?? []);
  return {
    fileCount: files.length,
    messageCount: files.reduce((sum, file) => sum + countMessages(file.messageType), 0),
    enumCount: files.reduce((sum, file) => sum + (file.enumType?.length ?? 0) + countNestedEnums(file.messageType), 0),
    serviceCount: services.length,
    rpcCount: methods.length,
    nonUnaryRpcCount: methods.filter((method) => method.clientStreaming || method.serverStreaming).length,
  };
}

test('IR matches the compiler-generated descriptor counts', () => {
  assert.equal(ir.schemaVersion, 1);
  assert.match(ir.descriptorSha256, /^[0-9a-f]{64}$/);
  assert.deepEqual(ir.summary, descriptorCounts(descriptorJson()));
  const descriptorHash = createHash('sha256')
    .update(readFileSync(new URL('./descriptors.bin', import.meta.url)))
    .digest('hex');
  assert.equal(ir.descriptorSha256, descriptorHash);
  assert.ok(ir.summary.fileCount > 0);
  assert.ok(ir.summary.serviceCount > 0);
  assert.ok(ir.summary.rpcCount > 0);
});

test('IR links every RPC to existing request and response message types', () => {
  const paths = new Set();
  for (const rpc of ir.rpcs) {
    assert.ok(ir.services[rpc.service], rpc.service);
    assert.ok(ir.messages[rpc.requestType], rpc.requestType);
    assert.ok(ir.messages[rpc.responseType], rpc.responseType);
    assert.equal(rpc.path, `/${rpc.fullName}`);
    assert.equal(rpc.serverStreaming, rpc.kind === 'server_streaming' || rpc.kind === 'bidi_streaming');
    assert.equal(rpc.clientStreaming, rpc.kind === 'client_streaming' || rpc.kind === 'bidi_streaming');
    assert.ok(!paths.has(rpc.path), rpc.path);
    paths.add(rpc.path);
  }
  assert.equal(ir.rpcs.length, ir.summary.rpcCount);
});

test('IR exposes protoJSON field names and protobuf scalar kinds', () => {
  const request = ir.messages['tokuly.identity.v1.SignInRequest'];
  assert.ok(request, 'SignInRequest exists');
  const deviceName = request.fields.find((field) => field.name === 'device_name');
  assert.equal(deviceName, undefined, 'nested field is not flattened into the parent');
  const client = request.fields.find((field) => field.name === 'client');
  assert.equal(client.jsonName, 'client');
  assert.equal(client.kind, 'message');
  assert.equal(client.typeName, 'tokuly.identity.v1.ClientInfo');

  const prefs = ir.messages['tokuly.social.v1.UpdateFollowPrefsRequest'];
  assert.ok(prefs, 'UpdateFollowPrefsRequest exists');
  const muteSeconds = prefs.fields.find((field) => field.name === 'mute_seconds');
  assert.equal(muteSeconds.jsonName, 'muteSeconds');
  assert.equal(muteSeconds.kind, 'int64');

  const me = ir.messages['tokuly.identity.v1.Me'];
  assert.ok(me, 'Me exists');
  const features = me.fields.find((field) => field.name === 'features');
  assert.equal(features.kind, 'message');
  assert.equal(features.cardinality, 'repeated');
  assert.equal(features.mapEntry, true);
});

test('IR streaming flags are mutually consistent', () => {
  for (const rpc of ir.rpcs) {
    if (rpc.kind === 'unary') {
      assert.equal(rpc.clientStreaming, false, rpc.path);
      assert.equal(rpc.serverStreaming, false, rpc.path);
    }
  }
  assert.equal(
    ir.rpcs.filter((rpc) => rpc.kind !== 'unary').length,
    ir.summary.nonUnaryRpcCount,
  );
});

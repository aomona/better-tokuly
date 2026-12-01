/**
 * Tokuly なでしこ SDK — なでしこ層の結合試験 (認証不要・地元模擬鯖)。
 * examples/*.nako3 を cnako3 で動かし、日本語の命令からtransportまで
 * 通ること (単発・誤り保持・逐次受信) を確かめる。
 *
 * Run: npm test
 */
import assert from 'node:assert/strict';
import test from 'node:test';
import { execFile } from 'node:child_process';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { startMockServer } from './mock.mjs';

const here = path.dirname(fileURLToPath(import.meta.url));
const sdkRoot = path.resolve(here, '..');
const cnako3 = path.join(sdkRoot, 'node_modules', 'nadesiko3', 'src', 'cnako3.mjs');

function runNako(script, args = []) {
  return new Promise((resolve) => {
    execFile(
      process.execPath,
      [cnako3, path.join(sdkRoot, script), ...args],
      { cwd: sdkRoot, timeout: 60000, maxBuffer: 4 * 1024 * 1024 },
      (error, stdout, stderr) => resolve({ error, stdout: String(stdout), stderr: String(stderr) }),
    );
  });
}

test('hello.nako3: 単発呼出・応答・誤り保持が日本語の文で通る', async () => {
  const { url, close } = await startMockServer();
  try {
    const { error, stdout, stderr } = await runNako('examples/hello.nako3', [url]);
    assert.equal(stderr.trim(), '', `cnako3 stderr:\n${stderr}`);
    assert.equal(error, null, `cnako3 exit: ${error?.message}`);
    assert.match(stdout, /serviceCount/);
    assert.match(stdout, /passkeysAvailable/);
    assert.match(stdout, /true/);
    assert.match(stdout, /resource_exhausted/);
    assert.match(stdout, /RATE_LIMITED/);
    assert.match(stdout, /too many handle checks/);
  } finally {
    await close();
  }
});

test('stream.nako3: 一括受信と逐次受信が通る', async () => {
  const { url, close } = await startMockServer();
  try {
    const { error, stdout, stderr } = await runNako('examples/stream.nako3', [url]);
    assert.equal(stderr.trim(), '', `cnako3 stderr:\n${stderr}`);
    assert.equal(error, null, `cnako3 exit: ${error?.message}`);
    assert.match(stdout, /user-1/);
    assert.match(stdout, /user-2/);
    assert.match(stdout, /おわり/);
  } finally {
    await close();
  }
});

test('generated services.nako3: one function per RPC in sdk/catalog/rpcs.json', async () => {
  const { readFileSync } = await import('node:fs');
  const expected = JSON.parse(
    readFileSync(path.join(sdkRoot, '..', 'catalog', 'rpcs.json'), 'utf8'),
  );
  const expectedMethods = expected.methodCount
    ?? expected.services.reduce((n, s) => n + s.methods.length, 0);
  const generated = readFileSync(path.join(sdkRoot, 'nako', 'generated', 'services.nako3'), 'utf8');
  const functions = generated.match(/^●\(CとREQで\)[A-Za-z0-9_]+とは$/gm) ?? [];
  assert.equal(functions.length, expectedMethods);
  assert.ok(functions.includes('●(CとREQで)identity_AuthService_SignInとは'));
  assert.ok(functions.includes('●(CとREQで)geo_LocationService_WatchFriendLocationsとは'));
  // ClipService の重複 (live/notes) が分野接頭辞で一意になること
  assert.ok(functions.some((f) => f.startsWith('●(CとREQで)live_ClipService_')));
  assert.ok(functions.some((f) => f.startsWith('●(CとREQで)notes_ClipService_')));
});

test('hello.mjs: JSからも同じ流れが通る', async () => {
  const { url, close } = await startMockServer();
  try {
    const done = await new Promise((resolve) => {
      execFile(
        process.execPath,
        [path.join(sdkRoot, 'examples', 'hello.mjs'), url],
        { cwd: sdkRoot, timeout: 60000 },
        (error, stdout, stderr) => resolve({ error, stdout: String(stdout), stderr: String(stderr) }),
      );
    });
    assert.equal(done.error, null);
    assert.match(done.stdout, /passkeysAvailable/);
    assert.match(done.stdout, /RATE_LIMITED/);
  } finally {
    await close();
  }
});

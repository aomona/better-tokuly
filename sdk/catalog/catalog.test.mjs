import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import test from 'node:test';

const document = JSON.parse(await readFile(new URL('./rpcs.json', import.meta.url), 'utf8'));

test('RPC catalog is internally consistent', () => {
  assert.equal(document.version, 2);
  assert.equal(document.serviceCount, document.services.length);
  const methods = document.services.flatMap((service) => service.methods.map((method) => ({ service, method })));
  assert.equal(document.methodCount, methods.length);
  assert.ok(document.serviceCount >= 100, 'catalog covers the full proto surface');
  assert.ok(document.methodCount >= 1000, 'catalog covers all RPCs');

  const serviceNames = new Set();
  const paths = new Set();
  for (const { service, method } of methods) {
    serviceNames.add(service.name);
    assert.equal(method.path, `/${service.name}/${method.name}`);
    assert.match(method.camelName, /^[a-z][A-Za-z0-9]*$/);
    assert.ok(['unary', 'server_streaming', 'client_streaming', 'bidi_streaming'].includes(method.kind));
    assert.ok(method.requestType);
    assert.ok(method.responseType);
    assert.ok(!paths.has(method.path), `duplicate ${method.path}`);
    paths.add(method.path);
  }
  assert.equal(serviceNames.size, document.serviceCount);
});

test('RPC catalog streaming flags are mutually consistent', () => {
  const methods = document.services.flatMap((service) => service.methods);
  for (const method of methods) {
    assert.equal(method.serverStreaming, method.kind === 'server_streaming' || method.kind === 'bidi_streaming', method.path);
    assert.equal(method.clientStreaming, method.kind === 'client_streaming' || method.kind === 'bidi_streaming', method.path);
  }
});

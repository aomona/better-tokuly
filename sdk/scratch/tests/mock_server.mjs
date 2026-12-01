// tests/mock_server.mjs — Minimal language-neutral contract mock for the
// Scratch SDK tests. Serves the real `sdk/contract/cases.json` vectors over
// plain Node http (no dependencies): unary JSON, Connect error JSON,
// non-JSON gateway errors, and Connect envelope-framed server-streaming.
//
// Recorded requests are inspectable at GET /__contract/requests and cleared
// with POST /__contract/reset, mirroring the reference mock server.
import { readFile } from 'node:fs/promises';
import http from 'node:http';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const here = dirname(fileURLToPath(import.meta.url));
const CASES_PATH = join(here, '..', '..', 'contract', 'cases.json');

export async function loadCases(path = CASES_PATH) {
  return JSON.parse(await readFile(path, 'utf8'));
}

export function envelope(flags, payload) {
  const head = Buffer.alloc(5);
  head[0] = flags;
  head.writeUInt32BE(payload.length, 1);
  return Buffer.concat([head, payload]);
}

export function encodeStream(messages, end) {
  const frames = [];
  for (const message of messages || []) {
    frames.push(envelope(0x00, Buffer.from(JSON.stringify(message), 'utf8')));
  }
  frames.push(envelope(0x02, Buffer.from(JSON.stringify(end || {}), 'utf8')));
  return Buffer.concat(frames);
}

function readBody(request) {
  return new Promise((resolve, reject) => {
    const chunks = [];
    request.on('data', (chunk) => chunks.push(chunk));
    request.on('end', () => resolve(Buffer.concat(chunks).toString('utf8')));
    request.on('error', reject);
  });
}

export function createMockServer(document) {
  const requests = [];
  const byPath = new Map();
  for (const item of document.cases || []) {
    byPath.set(item.request.path, item);
  }

  const server = http.createServer(async (request, response) => {
    const url = new URL(request.url || '/', 'http://contract.invalid');
    try {
      if (url.pathname === '/__contract/requests' && request.method === 'GET') {
        response.writeHead(200, { 'content-type': 'application/json' });
        response.end(JSON.stringify({ requests }));
        return;
      }
      if (url.pathname === '/__contract/reset' && request.method === 'POST') {
        requests.length = 0;
        response.writeHead(200, { 'content-type': 'application/json' });
        response.end('{}');
        return;
      }

      const rawBody = await readBody(request);
      let parsed = {};
      try {
        parsed = rawBody === '' ? {} : JSON.parse(rawBody);
      } catch {
        parsed = { __invalid_json: rawBody };
      }
      const entry = {
        method: request.method,
        path: url.pathname,
        headers: { ...request.headers },
        body: parsed,
        rawBody,
      };
      requests.push(entry);

      const item = byPath.get(url.pathname);
      if (!item) {
        response.writeHead(404, { 'content-type': 'application/json' });
        response.end(JSON.stringify({ code: 'not_found', message: `no contract case for ${url.pathname}` }));
        return;
      }

      const res = item.response || {};
      if (Object.hasOwn(res, 'bodyText')) {
        response.writeHead(res.status || 200, res.headers || {});
        response.end(res.bodyText);
        return;
      }
      if (res.stream) {
        const payload = encodeStream(res.stream.messages, res.stream.end);
        response.writeHead(res.status || 200, res.headers || { 'content-type': 'application/connect+json' });
        // Emit frames in two writes so clients must handle chunked delivery.
        const half = Math.max(1, Math.floor(payload.length / 2));
        response.write(payload.subarray(0, half));
        await new Promise((resolve) => setImmediate(resolve));
        response.end(payload.subarray(half));
        return;
      }
      response.writeHead(res.status || 200, res.headers || { 'content-type': 'application/json' });
      response.end(JSON.stringify(res.body ?? {}));
    } catch (error) {
      response.writeHead(500, { 'content-type': 'application/json' });
      response.end(JSON.stringify({ code: 'internal', message: String((error && error.message) || error) }));
    }
  });

  return { server, requests };
}

export async function startMockServer({ port = 0, host = '127.0.0.1' } = {}) {
  const document = await loadCases();
  const { server } = createMockServer(document);
  await new Promise((resolve, reject) => {
    server.once('error', reject);
    server.listen(port, host, resolve);
  });
  const address = server.address();
  return {
    server,
    document,
    url: `http://${host}:${address.port}`,
    close: () => new Promise((resolve, reject) => server.close((error) => (error ? reject(error) : resolve()))),
  };
}

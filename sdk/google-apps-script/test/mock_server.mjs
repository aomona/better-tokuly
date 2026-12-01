/**
 * Minimal Tokuly contract mock server for the GAS SDK tests.
 *
 * Plain node:http only (no dependencies). Implements the semantics of
 * `sdk/contract/cases.json`: routes by request path, disambiguates cases on
 * the same path by deep-equal request body, records every request at
 * `GET /__contract/requests`, and encodes server-streaming responses with
 * real Connect `application/connect+json` envelope framing
 * (flag byte 0x00 = data, 0x02 = end frame, 4-byte big-endian length).
 */
import { createServer } from 'node:http';
import { readFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const here = dirname(fileURLToPath(import.meta.url));
const DEFAULT_CASES = resolve(here, '..', '..', 'contract', 'cases.json');

export function loadCases(path = DEFAULT_CASES) {
  return JSON.parse(readFileSync(path, 'utf8'));
}

export function deepEqual(a, b) {
  if (a === b) return true;
  if (typeof a !== typeof b) return false;
  if (a && b && typeof a === 'object') {
    if (Array.isArray(a) !== Array.isArray(b)) return false;
    if (Array.isArray(a)) {
      if (a.length !== b.length) return false;
      return a.every((v, i) => deepEqual(v, b[i]));
    }
    const ka = Object.keys(a).sort();
    const kb = Object.keys(b).sort();
    if (ka.length !== kb.length) return false;
    return ka.every((k, i) => k === kb[i] && deepEqual(a[k], b[k]));
  }
  // JSON never carries undefined/NaN; treat missing vs null strictly.
  return false;
}

function lowerHeaders(raw) {
  const out = {};
  for (const k of Object.keys(raw)) out[k.toLowerCase()] = raw[k];
  return out;
}

function readBodyText(req) {
  return new Promise((resolvePromise, reject) => {
    const chunks = [];
    req.on('data', (c) => chunks.push(c));
    req.on('end', () => resolvePromise(Buffer.concat(chunks).toString('utf8')));
    req.on('error', reject);
  });
}

function encodeEnvelope(flags, payloadBytes) {
  const header = Buffer.alloc(5);
  header[0] = flags;
  header.writeUInt32BE(payloadBytes.length, 1);
  return Buffer.concat([header, payloadBytes]);
}

export function encodeConnectStream(messages, end) {
  const frames = [];
  for (const message of messages || []) {
    frames.push(encodeEnvelope(0x00, Buffer.from(JSON.stringify(message), 'utf8')));
  }
  frames.push(encodeEnvelope(0x02, Buffer.from(JSON.stringify(end || {}), 'utf8')));
  return Buffer.concat(frames);
}

export function createMockServer(document) {
  const requests = [];
  const byPath = new Map();
  for (const item of document.cases || []) {
    const key = item.request.path;
    if (!byPath.has(key)) byPath.set(key, []);
    byPath.get(key).push(item);
  }

  const server = createServer(async (req, res) => {
    const url = new URL(req.url || '/', 'http://contract.invalid');
    if (url.pathname === '/__contract/requests' && req.method === 'GET') {
      res.writeHead(200, { 'content-type': 'application/json' });
      res.end(JSON.stringify({ requests }));
      return;
    }
    if (url.pathname === '/__contract/reset' && req.method === 'POST') {
      requests.length = 0;
      res.writeHead(200, { 'content-type': 'application/json' });
      res.end('{}');
      return;
    }

    const candidates = byPath.get(url.pathname) || [];
    const rawText = await readBodyText(req);
    let parsedBody = {};
    if (rawText) {
      try {
        parsedBody = JSON.parse(rawText);
      } catch {
        parsedBody = { __unparseable: rawText };
      }
    }
    const headers = lowerHeaders(req.headers);
    requests.push({ method: req.method, path: url.pathname, headers, body: parsedBody, rawBody: rawText });

    let found = candidates.find((c) => deepEqual(c.request.body ?? {}, parsedBody));
    if (!found && candidates.length === 1) found = candidates[0];
    if (!found) {
      res.writeHead(404, { 'content-type': 'application/json' });
      res.end(JSON.stringify({ code: 'not_found', message: `no contract case for ${url.pathname}` }));
      return;
    }

    const response = found.response;
    const responseHeaders = { ...(response.headers || {}) };
    if (Object.hasOwn(response, 'bodyText')) {
      res.writeHead(response.status, responseHeaders);
      res.end(response.bodyText);
      return;
    }
    if (response.stream) {
      const payload = encodeConnectStream(response.stream.messages, response.stream.end);
      if (!responseHeaders['content-type']) responseHeaders['content-type'] = 'application/connect+json';
      res.writeHead(response.status, responseHeaders);
      res.end(payload);
      return;
    }
    res.writeHead(response.status, { 'content-type': 'application/json', ...responseHeaders });
    res.end(JSON.stringify(response.body ?? {}));
  });

  return { server, requests };
}

export function startMockServer({ port = 0, host = '127.0.0.1', casesPath } = {}) {
  const document = loadCases(casesPath);
  const { server } = createMockServer(document);
  return new Promise((resolvePromise, reject) => {
    server.once('error', reject);
    server.listen(port, host, () => {
      const address = server.address();
      resolvePromise({
        document,
        url: `http://${host}:${address.port}`,
        close: () => new Promise((res, rej) => server.close((e) => (e ? rej(e) : res()))),
      });
    });
  });
}

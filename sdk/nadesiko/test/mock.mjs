/**
 * Tokuly なでしこ SDK — dependency-free in-process contract mock.
 *
 * Implements the semantics of sdk/contract/cases.json over plain node:http
 * (no @connectrpc/*, no protobuf runtime): unary JSON, Connect error JSON,
 * non-JSON gateway errors, and Connect streaming envelopes
 * (application/connect+json, incremental frames, end frames with errors).
 *
 * Endpoints:
 *   POST /{service}/{method} ... contract behavior by path (+ optional gates)
 *   GET  /__contract/requests .. recorded requests [{method,path,headers,body,rawBody}]
 *   POST /__contract/reset ..... clear recordings
 *   POST /__test/delay?ms=N .... respond {"ok":true} after N ms (timeout tests)
 */
import http from 'node:http';
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { EnvelopeDecoder, encodeEnvelope, ENVELOPE_DATA, ENVELOPE_END_STREAM } from '../src/client.mjs';

const here = path.dirname(fileURLToPath(import.meta.url));
const CASES_PATH = path.resolve(here, '..', '..', 'contract', 'cases.json');

export function loadCases() {
  return JSON.parse(readFileSync(CASES_PATH, 'utf8'));
}

/** Gates to prove incremental streaming: header `x-test-hold: <id>` pauses before frame 2. */
export const holdGates = new Map(); // id -> {wait: Promise, release: () => void, secondFrameSent: boolean}

export function holdSecondFrame(id) {
  let release;
  const wait = new Promise((resolve) => {
    release = resolve;
  });
  holdGates.set(id, { wait, release, secondFrameSent: false });
  return () => {
    holdGates.get(id)?.release();
  };
}

function deepEqual(a, b) {
  return JSON.stringify(a) === JSON.stringify(b);
}

function readBody(request) {
  return new Promise((resolve, reject) => {
    const chunks = [];
    request.on('data', (c) => chunks.push(c));
    request.on('end', () => resolve(Buffer.concat(chunks)));
    request.on('error', reject);
  });
}

function recordedHeaders(request) {
  const out = {};
  for (const [k, v] of Object.entries(request.headers)) out[k.toLowerCase()] = Array.isArray(v) ? v.join(', ') : v;
  return out;
}

export function createMockServer(document) {
  const requests = [];
  const cases = document.cases ?? [];
  const nonJsonByPath = new Map();
  const streamByPath = new Map();
  const unaryByPath = new Map();
  for (const item of cases) {
    if (Object.hasOwn(item.response, 'bodyText')) nonJsonByPath.set(item.request.path, item);
    else if (item.response.stream) {
      if (!streamByPath.has(item.request.path)) streamByPath.set(item.request.path, []);
      streamByPath.get(item.request.path).push(item);
    } else {
      if (!unaryByPath.has(item.request.path)) unaryByPath.set(item.request.path, []);
      unaryByPath.get(item.request.path).push(item);
    }
  }

  const server = http.createServer(async (request, response) => {
    const url = new URL(request.url ?? '/', 'http://mock.invalid');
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
      if (url.pathname === '/__test/delay' && request.method === 'POST') {
        const ms = Number(url.searchParams.get('ms') ?? '0');
        await readBody(request);
        setTimeout(() => {
          response.writeHead(200, { 'content-type': 'application/json' });
          response.end('{}');
        }, Number.isFinite(ms) ? ms : 0);
        return;
      }

      const rawBody = await readBody(request);
      const headers = recordedHeaders(request);

      // --- non-JSON gateway bypass ---
      const nonJson = nonJsonByPath.get(url.pathname);
      if (nonJson) {
        let parsedBody = {};
        try {
          parsedBody = rawBody.length === 0 ? {} : JSON.parse(rawBody.toString('utf8'));
        } catch {
          parsedBody = {};
        }
        requests.push({ method: request.method, path: url.pathname, headers, body: parsedBody, rawBody: rawBody.toString('utf8') });
        response.writeHead(nonJson.response.status, nonJson.response.headers ?? {});
        response.end(nonJson.response.bodyText);
        return;
      }

      // --- server-streaming (Connect envelopes) ---
      if (streamByPath.has(url.pathname)) {
        const decoder = new EnvelopeDecoder();
        const frames = decoder.push(rawBody);
        const first = frames.find((f) => f.flags === ENVELOPE_DATA);
        let requestJson = null;
        if (first) {
          try {
            requestJson = JSON.parse(first.data.toString('utf8'));
          } catch {
            requestJson = null;
          }
        }
        const found =
          streamByPath.get(url.pathname).find((item) => deepEqual(item.request.body ?? {}, requestJson)) ??
          streamByPath.get(url.pathname)[0];
        requests.push({ method: request.method, path: url.pathname, headers, body: requestJson ?? {}, streaming: true });
        if (!first) {
          const end = Buffer.from(JSON.stringify({ error: { code: 'invalid_argument', message: 'protocol error: incomplete envelope' } }), 'utf8');
          response.writeHead(200, { 'content-type': 'application/connect+json' });
          response.end(encodeEnvelope(ENVELOPE_END_STREAM, end));
          return;
        }
        const stream = found.response.stream ?? { messages: [], end: {} };
        response.writeHead(found.response.status ?? 200, {
          'content-type': 'application/connect+json',
          ...(found.response.headers ?? {}),
        });
        const gateId = headers['x-test-hold'];
        const gate = gateId ? holdGates.get(gateId) : undefined;
        const framesOut = (stream.messages ?? []).map((m) =>
          encodeEnvelope(ENVELOPE_DATA, Buffer.from(JSON.stringify(m), 'utf8')),
        );
        if (framesOut.length > 0) response.write(framesOut[0]);
        if (gate && framesOut.length > 1) {
          gate.wait.then(() => {
            gate.secondFrameSent = true;
            for (const f of framesOut.slice(1)) response.write(f);
            response.end(
              encodeEnvelope(
                ENVELOPE_END_STREAM,
                Buffer.from(JSON.stringify(stream.end ?? {}), 'utf8'),
              ),
            );
          });
        } else {
          for (const f of framesOut.slice(1)) response.write(f);
          response.end(
            encodeEnvelope(ENVELOPE_END_STREAM, Buffer.from(JSON.stringify(stream.end ?? {}), 'utf8')),
          );
        }
        return;
      }

      // --- unary (Connect JSON) ---
      if (unaryByPath.has(url.pathname)) {
        let requestJson = {};
        try {
          requestJson = rawBody.length === 0 ? {} : JSON.parse(rawBody.toString('utf8'));
        } catch {
          requestJson = {};
        }
        requests.push({ method: request.method, path: url.pathname, headers, body: requestJson, rawBody: rawBody.toString('utf8') });
        const found = unaryByPath.get(url.pathname).find((item) => deepEqual(item.request.body ?? {}, requestJson));
        if (!found) {
          response.writeHead(404, { 'content-type': 'application/json' });
          response.end(JSON.stringify({ code: 'not_found', message: `no contract case for ${url.pathname}` }));
          return;
        }
        if (found.response.body?.code) {
          response.writeHead(found.response.status, {
            'content-type': 'application/json',
            ...(found.response.headers ?? {}),
          });
          response.end(
            JSON.stringify({
              code: found.response.body.code,
              message: found.response.body.message ?? '',
              details: found.response.body.details ?? [],
            }),
          );
          return;
        }
        response.writeHead(found.response.status, {
          'content-type': 'application/json',
          ...(found.response.headers ?? {}),
        });
        response.end(JSON.stringify(found.response.body ?? {}));
        return;
      }

      response.writeHead(404, { 'content-type': 'application/json' });
      response.end(JSON.stringify({ code: 'not_found', message: `unknown path ${url.pathname}` }));
    } catch (error) {
      response.writeHead(500, { 'content-type': 'application/json' });
      response.end(JSON.stringify({ code: 'internal', message: String(error?.message ?? error) }));
    }
  });
  return { server, requests };
}

export async function startMockServer({ port = 0, host = '127.0.0.1' } = {}) {
  const document = loadCases();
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

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const portFlag = process.argv.indexOf('--port');
  const port = portFlag >= 0 ? Number(process.argv[portFlag + 1]) : 8080;
  const { url } = await startMockServer({ port });
  console.log(`tokuly-nako contract mock listening at ${url}`);
}

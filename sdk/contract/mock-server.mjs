import { readFile } from 'node:fs/promises';
import http from 'node:http';
import { fileURLToPath } from 'node:url';
import { equals, fromJson, toJson } from '@bufbuild/protobuf';
import { StringValueSchema } from '@bufbuild/protobuf/wkt';
import { Code, ConnectError } from '@connectrpc/connect';
import { connectNodeAdapter } from '@connectrpc/connect-node';
import * as sdk from '../typescript/src/index.ts';

export async function loadCases(path = new URL('./cases.json', import.meta.url)) {
  return JSON.parse(await readFile(path, 'utf8'));
}

function serviceDescriptors() {
  const services = new Map();
  for (const domain of Object.values(sdk)) {
    if (typeof domain !== 'object' || domain === null) continue;
    for (const value of Object.values(domain)) {
      if (typeof value === 'object' && value !== null && value.kind === 'service') {
        services.set(value.typeName, value);
      }
    }
  }
  return services;
}

function findMethod(services, serviceName, methodName) {
  const service = services.get(serviceName);
  if (!service) throw new Error(`unknown service ${serviceName}`);
  const method = Object.values(service.method).find((candidate) => candidate.name === methodName);
  if (!method) throw new Error(`unknown method ${serviceName}/${methodName}`);
  return method;
}

function headersObject(headers) {
  return Object.fromEntries(headers.entries());
}

function pathOf(url) {
  return new URL(url, 'http://contract.invalid').pathname;
}

function connectCode(name) {
  for (const [key, value] of Object.entries(Code)) {
    if (typeof value !== 'number') continue;
    const snake = key.replace(/[A-Z]/g, (letter) => `_${letter.toLowerCase()}`).replace(/^_/, '');
    if (snake === name) return value;
  }
  throw new Error(`unknown Connect error code ${name}`);
}

function outgoingDetails(details = []) {
  return details.map((detail) => {
    if (detail.type === 'google.protobuf.StringValue') {
      return { desc: StringValueSchema, value: { value: detail.value } };
    }
    throw new Error(`unsupported contract detail type ${detail.type}`);
  });
}

function contractError(body, headers = {}) {
  return new ConnectError(
    body.message ?? '',
    connectCode(body.code ?? 'unknown'),
    headers,
    outgoingDetails(body.details),
  );
}

async function readBody(request) {
  const chunks = [];
  for await (const chunk of request) chunks.push(chunk);
  return Buffer.concat(chunks).toString('utf8');
}

function recordUnary(requests, method, request, context) {
  requests.push({
    method: context.requestMethod,
    path: pathOf(context.url),
    headers: headersObject(context.requestHeader),
    body: toJson(method.input, request),
    streaming: method.methodKind !== 'unary',
  });
}

export function createContractServer(document) {
  const requests = [];
  const cases = document.cases ?? [];
  const services = serviceDescriptors();
  const methods = new Map();

  for (const item of cases) {
    const key = `${item.request.service}/${item.request.method}`;
    if (!methods.has(key)) {
      methods.set(key, {
        desc: findMethod(services, item.request.service, item.request.method),
        cases: [],
      });
    }
    methods.get(key).cases.push(item);
  }

  function selectCase(entry, request) {
    return entry.cases.find((item) =>
      equals(entry.desc.input, request, fromJson(entry.desc.input, item.request.body ?? {}))
    );
  }

  function routes(router) {
    for (const entry of methods.values()) {
      if (entry.desc.methodKind === 'unary') {
        router.rpc(entry.desc, (request, context) => {
          recordUnary(requests, entry.desc, request, context);
          const found = selectCase(entry, request);
          if (!found) {
            throw new ConnectError(
              `no contract case for ${entry.desc.parent.typeName}/${entry.desc.name}`,
              Code.NotFound,
            );
          }
          if (found.response.body?.code) {
            throw contractError(found.response.body, found.response.headers ?? {});
          }
          return fromJson(entry.desc.output, found.response.body ?? {});
        });
      } else if (entry.desc.methodKind === 'server_streaming') {
        router.rpc(entry.desc, (request, context) => {
          recordUnary(requests, entry.desc, request, context);
          const found = selectCase(entry, request);
          if (!found) {
            throw new ConnectError(
              `no contract case for ${entry.desc.parent.typeName}/${entry.desc.name}`,
              Code.NotFound,
            );
          }
          const stream = found.response.stream;
          if (!stream) {
            throw new ConnectError('contract case is not streaming', Code.Internal);
          }
          return (async function* () {
            for (const message of stream.messages ?? []) {
              yield fromJson(entry.desc.output, message);
            }
            if (stream.end?.error) {
              throw contractError(stream.end.error, found.response.headers ?? {});
            }
          })();
        });
      }
    }
  }

  const adapter = connectNodeAdapter({ routes });
  const nonJsonCases = cases.filter((item) => Object.hasOwn(item.response, 'bodyText'));

  return http.createServer(async (request, response) => {
    const url = new URL(request.url ?? '/', 'http://contract.invalid');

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

    // A gateway/proxy can violate the Connect protocol. This intentionally small
    // bypass is not a Connect implementation; compliant RPC traffic is handled by
    // connect-node below.
    const nonJson = nonJsonCases.find((item) => item.request.path === url.pathname);
    if (nonJson) {
      const rawBody = await readBody(request);
      requests.push({
        method: request.method,
        path: url.pathname,
        headers: request.headers,
        body: rawBody ? JSON.parse(rawBody) : {},
        rawBody,
        nonCompliantResponse: true,
      });
      response.writeHead(nonJson.response.status, nonJson.response.headers ?? {});
      response.end(nonJson.response.bodyText);
      return;
    }

    adapter(request, response);
  });
}

export async function startContractServer({ port = 0, host = '127.0.0.1' } = {}) {
  const document = await loadCases();
  const server = createContractServer(document);
  await new Promise((resolve, reject) => {
    server.once('error', reject);
    server.listen(port, host, resolve);
  });
  const address = server.address();
  return {
    server,
    document,
    url: `http://${host}:${address.port}`,
    close: () => new Promise((resolve, reject) => server.close((error) => error ? reject(error) : resolve())),
  };
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const portFlag = process.argv.indexOf('--port');
  const port = portFlag >= 0 ? Number(process.argv[portFlag + 1]) : 8080;
  const { url } = await startContractServer({ port });
  console.log(`Tokuly SDK contract mock server listening at ${url}`);
}

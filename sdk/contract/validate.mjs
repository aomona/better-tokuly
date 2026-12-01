import { readFileSync } from 'node:fs';
import { loadCases } from './mock-server.mjs';

const api = JSON.parse(readFileSync(new URL('../ir/api.json', import.meta.url), 'utf8'));

function fail(errors, message) {
  errors.push(message);
}

function keys(value, output = []) {
  if (Array.isArray(value)) {
    for (const item of value) keys(item, output);
  } else if (value && typeof value === 'object') {
    for (const [key, item] of Object.entries(value)) {
      output.push(key);
      keys(item, output);
    }
  }
  return output;
}

function validateMessageKeys(errors, label, typeName, body, what) {
  const message = api.messages[typeName];
  if (!message) {
    fail(errors, `${label}: ${what} type ${typeName} is not in the IR`);
    return;
  }
  const fields = new Map(message.fields.map((field) => [field.jsonName, field]));
  for (const [key, value] of Object.entries(body ?? {})) {
    const field = fields.get(key);
    if (!field) {
      fail(errors, `${label}: ${what}.${key} is not a protoJSON field of ${typeName}`);
      continue;
    }
    if (field.kind === 'enum' && typeof value === 'string') {
      const enumType = api.enums[field.typeName];
      if (enumType && !enumType.values.some((item) => item.name === value)) {
        fail(errors, `${label}: ${what}.${key} uses unknown enum value ${value}`);
      }
    }
  }
}

export function validateContract(document) {
  const errors = [];
  if (!document || typeof document !== 'object') {
    return ['contract document must be an object'];
  }
  if (document.version !== 2) fail(errors, 'version must be 2');
  if (!Array.isArray(document.cases) || document.cases.length === 0) {
    fail(errors, 'cases must be a non-empty array');
    return errors;
  }

  const ids = new Set();
  for (const [index, item] of document.cases.entries()) {
    const label = item.id ?? `case ${index}`;
    if (!item.id || ids.has(item.id)) fail(errors, `${label}: id is missing or duplicated`);
    ids.add(item.id);
    for (const side of ['request', 'response', 'expect']) {
      if (!item[side] || typeof item[side] !== 'object') fail(errors, `${label}: ${side} must be an object`);
    }
    const request = item.request ?? {};
    const service = api.services[request.service];
    if (!service) {
      fail(errors, `${label}: request.service ${request.service} is not in the IR`);
      continue;
    }
    const rpc = service.methods.find((method) => method.name === request.method);
    if (!rpc) {
      fail(errors, `${label}: ${request.service}/${request.method} is not in the IR`);
      continue;
    }
    if (request.path !== rpc.path) {
      fail(errors, `${label}: request.path must match IR path ${rpc.path}`);
    }
    if (rpc.kind === 'server_streaming' && request.contentType !== 'application/connect+json') {
      fail(errors, `${label}: server-streaming cases must use application/connect+json`);
    }
    if (rpc.kind !== 'server_streaming' && item.response.stream) {
      fail(errors, `${label}: unary cases must not have a stream response`);
    }
    validateMessageKeys(errors, label, rpc.requestType, request.body ?? {}, 'request');
    if (!item.response.stream && item.expect?.kind === 'success') {
      validateMessageKeys(errors, label, rpc.responseType, item.response?.body ?? {}, 'response');
    }
    if (item.response.stream) {
      for (const [messageIndex, message] of (item.response.stream.messages ?? []).entries()) {
        validateMessageKeys(errors, `${label} stream message ${messageIndex}`, rpc.responseType, message, 'response');
      }
    }

    for (const key of keys(request.body).concat(keys(item.response?.body))) {
      if (key.includes('_')) fail(errors, `${label}: JSON key ${key} is not protoJSON lowerCamelCase`);
    }

    if (!Number.isInteger(item.response?.status) || item.response.status < 100 || item.response.status > 599) {
      fail(errors, `${label}: response.status must be an HTTP status`);
    }
    if (!Object.hasOwn(item.response ?? {}, 'body') && !Object.hasOwn(item.response ?? {}, 'bodyText') && !Object.hasOwn(item.response ?? {}, 'stream')) {
      fail(errors, `${label}: response must contain body, bodyText or stream`);
    }
    if (!['success', 'error', 'stream', 'streamError'].includes(item.expect?.kind)) {
      fail(errors, `${label}: expect.kind must be success, error, stream or streamError`);
    }
  }
  return errors;
}

if (import.meta.url === `file://${process.argv[1]}`) {
  const errors = validateContract(await loadCases());
  if (errors.length) {
    for (const error of errors) console.error(error);
    process.exit(1);
  }
  console.log('contract cases are valid');
}

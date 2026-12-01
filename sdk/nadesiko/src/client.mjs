/**
 * Tokuly なでしこ SDK — Transport core (Connect JSON / protoJSON).
 *
 * Tier 3 transport client: speaks the Connect protocol over plain HTTP with
 * JSON (protoJSON) bodies. No protobuf runtime is required; request/response
 * values are plain objects using protoJSON lowerCamelCase field names.
 *
 * - Unary:            POST {baseUrl}/{service}/{method}  (content-type: application/json)
 * - Server-streaming: POST {baseUrl}/{service}/{method}  (content-type: application/connect+json,
 *                     single enveloped request frame, incremental enveloped response frames)
 * - Errors preserve HTTP status, Connect code/message/details, response
 *   metadata (headers) including `x-tokuly-error`, and raw non-JSON bodies.
 *
 * This file has zero runtime dependencies and works on Node.js 18+.
 */

export const CONNECT_PROTOCOL_VERSION = '1';
export const CONNECT_UNARY_CONTENT_TYPE = 'application/json';
export const CONNECT_STREAM_CONTENT_TYPE = 'application/connect+json';

// Connect streaming envelope flags (see connect protocol spec).
export const ENVELOPE_DATA = 0x00;
export const ENVELOPE_END_STREAM = 0x02;
export const ENVELOPE_COMPRESSED = 0x01;

import { METHODS as GENERATED_METHODS } from './catalog.mjs';

const KNOWN_METHODS =
  GENERATED_METHODS && typeof GENERATED_METHODS === 'object' ? GENERATED_METHODS : {};

/**
 * Machine-readable Tokuly/Connect error.
 *
 * Never loses information the server sent:
 * - `httpStatus`: HTTP status code of the response.
 * - `code`: Connect error code string (e.g. "resource_exhausted", "unknown").
 * - `message`: human-readable message from the server.
 * - `details`: raw Connect error `details` array (protoJSON, kept as-is).
 * - `reason`: value of the `x-tokuly-error` response header, if present.
 * - `headers`: response headers as a plain object (lower-cased names).
 * - `rawBody`: raw response text when the body is not JSON (gateway errors).
 * - `path`: Connect path that was called.
 */
export class TokulyError extends Error {
  constructor({
    httpStatus,
    code = 'unknown',
    message = '',
    details = [],
    reason,
    headers = {},
    rawBody,
    path,
  } = {}) {
    super(TokulyError.formatMessage({ httpStatus, code, message, reason }));
    this.name = 'TokulyError';
    this.httpStatus = httpStatus;
    this.code = code;
    this.rawMessage = message;
    this.details = details;
    this.reason = reason;
    this.headers = headers;
    this.rawBody = rawBody;
    this.path = path;
  }

  static formatMessage({ httpStatus, code, message, reason }) {
    let out = `[${code ?? 'unknown'}]`;
    if (reason) out += `[${reason}]`;
    if (message) out += ` ${message}`;
    if (httpStatus !== undefined) out += ` (HTTP ${httpStatus})`;
    return out;
  }

  toJSON() {
    return {
      name: this.name,
      httpStatus: this.httpStatus,
      code: this.code,
      message: this.rawMessage,
      details: this.details,
      reason: this.reason,
      headers: this.headers,
      rawBody: this.rawBody,
      path: this.path,
    };
  }
}

/** Encode one Connect streaming envelope: 1 byte flags + 4 byte BE length + payload. */
export function encodeEnvelope(flags, payload) {
  const data = payload instanceof Uint8Array ? payload : Buffer.from(payload);
  const out = Buffer.alloc(5 + data.length);
  out[0] = flags & 0xff;
  out.writeUInt32BE(data.length, 1);
  Buffer.from(data).copy(out, 5);
  return out;
}

/**
 * Incremental decoder for Connect streaming envelopes.
 * Feed arbitrary byte chunks via push(); complete frames are returned.
 * Never buffers the whole stream: frames are emitted as soon as complete.
 */
export class EnvelopeDecoder {
  constructor() {
    this.buffer = Buffer.alloc(0);
  }

  get pendingBytes() {
    return this.buffer.length;
  }

  /**
   * @param {Uint8Array|Buffer} chunk
   * @returns {Array<{flags:number,data:Buffer}>}
   */
  push(chunk) {
    const incoming = Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk);
    this.buffer = this.buffer.length === 0 ? incoming : Buffer.concat([this.buffer, incoming]);
    const frames = [];
    while (this.buffer.length >= 5) {
      const flags = this.buffer[0];
      const length = this.buffer.readUInt32BE(1);
      if (this.buffer.length < 5 + length) break;
      frames.push({ flags, data: this.buffer.subarray(5, 5 + length) });
      this.buffer = this.buffer.subarray(5 + length);
    }
    return frames;
  }
}

function lowerHeaders(headers) {
  const out = {};
  if (!headers) return out;
  if (typeof headers.forEach === 'function') {
    headers.forEach((value, name) => {
      out[String(name).toLowerCase()] = value;
    });
  } else {
    for (const [name, value] of Object.entries(headers)) {
      out[String(name).toLowerCase()] = value;
    }
  }
  return out;
}

function errorFromBody({ status, headers, text, path }) {
  let code = 'unknown';
  let message = '';
  let details = [];
  let rawBody;
  if (text !== undefined && text !== null && text !== '') {
    try {
      const parsed = JSON.parse(text);
      if (parsed && typeof parsed === 'object') {
        if (typeof parsed.code === 'string' && parsed.code !== '') code = parsed.code;
        if (typeof parsed.message === 'string') message = parsed.message;
        if (Array.isArray(parsed.details)) details = parsed.details;
      } else {
        rawBody = text;
      }
    } catch {
      rawBody = text;
    }
  }
  if (!message && rawBody !== undefined) message = rawBody;
  return new TokulyError({
    httpStatus: status,
    code,
    message,
    details,
    reason: headers['x-tokuly-error'],
    headers,
    rawBody,
    path,
  });
}

function endStreamError({ status, headers, payload, path }) {
  let code = 'unknown';
  let message = '';
  let details = [];
  if (payload && typeof payload === 'object' && payload.error && typeof payload.error === 'object') {
    const err = payload.error;
    if (typeof err.code === 'string' && err.code !== '') code = err.code;
    if (typeof err.message === 'string') message = err.message;
    if (Array.isArray(err.details)) details = err.details;
  }
  return new TokulyError({
    httpStatus: status,
    code,
    message,
    details,
    reason: headers['x-tokuly-error'],
    headers,
    path,
  });
}

function trimTrailingSlash(value) {
  return String(value).replace(/\/+$/, '');
}

async function resolveAccessToken(accessToken) {
  if (typeof accessToken === 'function') return (await accessToken()) || undefined;
  return accessToken || undefined;
}

function buildTimeoutSignal(timeoutMs) {
  if (timeoutMs === undefined || timeoutMs === null) return undefined;
  const ms = Number(timeoutMs);
  if (!Number.isFinite(ms) || ms <= 0) return undefined;
  if (typeof AbortSignal.timeout === 'function') return AbortSignal.timeout(ms);
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), ms);
  if (typeof timer.unref === 'function') timer.unref();
  return controller.signal;
}

/**
 * Tier 3 Tokuly client (Connect JSON / protoJSON, no protobuf runtime).
 *
 * Bodies are plain objects with protoJSON (lowerCamelCase) field names.
 * int64 values are strings, bytes values are base64 strings, Timestamps are
 * RFC 3339 strings, enums are NAME strings — passed through untouched.
 */
export class TokulyClient {
  /**
   * @param {object} options
   * @param {string} options.baseUrl - e.g. "https://api.tokuly.example"
   * @param {string|(()=>string|Promise<string>)} [options.accessToken]
   * @param {number} [options.timeoutMs]
   * @param {string} [options.clientPlatform] - sent as `x-tokuly-client`
   * @param {Record<string,string>} [options.headers] - extra headers for every call
   * @param {typeof fetch} [options.fetchImpl] - custom fetch implementation
   */
  constructor(options = {}) {
    if (!options || !options.baseUrl) throw new TypeError('baseUrl is required');
    this.baseUrl = trimTrailingSlash(options.baseUrl);
    this.accessToken = options.accessToken;
    this.timeoutMs = options.timeoutMs;
    this.clientPlatform = options.clientPlatform;
    this.extraHeaders = options.headers ? { ...options.headers } : {};
    this.fetchImpl = options.fetchImpl ?? globalThis.fetch?.bind(globalThis);
    if (typeof this.fetchImpl !== 'function') {
      throw new TypeError('a global fetch() or options.fetchImpl is required');
    }
  }

  setAccessToken(token) {
    this.accessToken = token;
    return this;
  }

  pathFor(service, method) {
    return `/${service}/${method}`;
  }

  urlFor(service, method) {
    return `${this.baseUrl}/${service}/${method}`;
  }

  async buildHeaders(contentType, extra = {}) {
    const headers = {
      'content-type': contentType,
      'connect-protocol-version': CONNECT_PROTOCOL_VERSION,
      ...this.extraHeaders,
      ...extra,
    };
    const token = await resolveAccessToken(this.accessToken);
    if (token) headers.authorization = `Bearer ${token}`;
    if (this.clientPlatform) headers['x-tokuly-client'] = this.clientPlatform;
    return headers;
  }

  /** Unary call. Returns the decoded protoJSON response object. */
  async call(service, method, body = {}, opts = {}) {
    const path = this.pathFor(service, method);
    const headers = await this.buildHeaders(CONNECT_UNARY_CONTENT_TYPE, opts.headers);
    const timeoutSignal = buildTimeoutSignal(opts.timeoutMs ?? this.timeoutMs);
    const response = await this.fetchImpl(this.urlFor(service, method), {
      method: 'POST',
      headers,
      body: JSON.stringify(body ?? {}),
      signal: timeoutSignal ?? opts.signal,
    });
    const responseHeaders = lowerHeaders(response.headers);
    const text = await response.text();
    if (response.ok) {
      if (text === '') return {};
      try {
        const parsed = JSON.parse(text);
        return parsed && typeof parsed === 'object' ? parsed : {};
      } catch {
        throw new TokulyError({
          httpStatus: response.status,
          code: 'unknown',
          message: `invalid JSON response from ${path}`,
          headers: responseHeaders,
          rawBody: text,
          path,
        });
      }
    }
    throw errorFromBody({ status: response.status, headers: responseHeaders, text, path });
  }

  /**
   * Server-streaming call. Async generator yielding decoded protoJSON
   * message objects incrementally (frames are decoded as they arrive;
   * the stream is never buffered whole).
   */
  async *callStream(service, method, body = {}, opts = {}) {
    const path = this.pathFor(service, method);
    const headers = await this.buildHeaders(CONNECT_STREAM_CONTENT_TYPE, opts.headers);
    const timeoutSignal = buildTimeoutSignal(opts.timeoutMs ?? this.timeoutMs);
    const payload = Buffer.from(JSON.stringify(body ?? {}), 'utf8');
    const response = await this.fetchImpl(this.urlFor(service, method), {
      method: 'POST',
      headers,
      body: encodeEnvelope(ENVELOPE_DATA, payload),
      signal: timeoutSignal ?? opts.signal,
    });
    const responseHeaders = lowerHeaders(response.headers);
    if (!response.ok) {
      const text = await response.text().catch(() => '');
      throw errorFromBody({ status: response.status, headers: responseHeaders, text, path });
    }
    const decoder = new EnvelopeDecoder();
    const chunks = readBodyChunks(response);
    let ended = false;
    for await (const chunk of chunks) {
      for (const frame of decoder.push(chunk)) {
        if (frame.flags & ENVELOPE_COMPRESSED) {
          throw new TokulyError({
            httpStatus: response.status,
            code: 'unimplemented',
            message: `compressed envelopes are not supported by this SDK (${path})`,
            headers: responseHeaders,
            path,
          });
        }
        if (frame.flags & ENVELOPE_END_STREAM) {
          ended = true;
          const text = frame.data.toString('utf8').trim();
          const payloadJson = text === '' ? {} : JSON.parse(text);
          const err = endStreamError({
            status: response.status,
            headers: responseHeaders,
            payload: payloadJson,
            path,
          });
          if (payloadJson && payloadJson.error) throw err;
          return;
        }
        const text = frame.data.toString('utf8');
        yield text === '' ? {} : JSON.parse(text);
      }
    }
    if (!ended && decoder.pendingBytes > 0) {
      throw new TokulyError({
        httpStatus: response.status,
        code: 'unknown',
        message: `protocol error: incomplete envelope (${path})`,
        headers: responseHeaders,
        path,
      });
    }
  }

  /** Server-streaming call collected into an array (convenience). */
  async collectStream(service, method, body = {}, opts = {}) {
    const out = [];
    for await (const message of this.callStream(service, method, body, opts)) out.push(message);
    return out;
  }

  /**
   * Idiomatic per-service client for any catalog service.
   * Unary methods are async functions; server-streaming methods return
   * async generators (with a `.collect()` helper attached).
   */
  service(serviceName) {
    const methods = {};
    const prefix = `${serviceName}/`;
    for (const [key, entry] of Object.entries(KNOWN_METHODS)) {
      if (!key.startsWith(prefix)) continue;
      const invoke =
        entry.kind === 'server_streaming'
          ? (body, opts) => this.callStream(serviceName, entry.name, body, opts)
          : (body, opts) => this.call(serviceName, entry.name, body, opts);
      if (entry.kind === 'server_streaming') {
        invoke.collect = (body, opts) => this.collectStream(serviceName, entry.name, body, opts);
      }
      invoke.kind = entry.kind;
      invoke.path = entry.path;
      invoke.requestType = entry.requestType;
      invoke.responseType = entry.responseType;
      methods[entry.name] = invoke;
      methods[entry.camelName] = invoke;
    }
    const client = this;
    return new Proxy(methods, {
      get(target, prop) {
        if (typeof prop !== 'string') return target[prop];
        if (prop in target) return target[prop];
        if (prop === '__serviceName') return serviceName;
        if (prop === '__client') return client;
        // Forward-compatible escape hatch: unknown methods default to unary.
        return (body, opts) => client.call(serviceName, prop, body, opts);
      },
    });
  }
}

async function* readBodyChunks(response) {
  const body = response.body;
  if (body && typeof body.getReader === 'function') {
    const reader = body.getReader();
    try {
      for (;;) {
        const { done, value } = await reader.read();
        if (done) return;
        if (value) yield value;
      }
    } finally {
      try {
        reader.releaseLock();
      } catch {
        /* ignore */
      }
    }
  } else if (body && typeof body[Symbol.asyncIterator] === 'function') {
    for await (const chunk of body) yield chunk;
  } else if (body !== undefined && body !== null) {
    yield body;
  }
}


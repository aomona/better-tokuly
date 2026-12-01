// src/tokuly_core.js — Dependency-free Tokuly Connect JSON core.
//
// Runs anywhere `fetch` exists: browsers, Scratch/TurboWarp extension
// sandboxes, and Node >= 18. No protobuf runtime is bundled on purpose:
// Scratch 3.0 extensions load as plain scripts and cannot ship npm
// dependencies, so this Tier 3 binding speaks Connect JSON (protoJSON
// lowerCamelCase field names) and carries request/response bodies as plain
// JavaScript objects. Message shape validation therefore stays shallow
// (plain-object / envelope checks); deep schema validation is documented as
// a Tier 3 limitation in the README.
//
// UMD: `require()` in Node, `globalThis.TokulyCore` in browsers.
(function (root, factory) {
  if (typeof module === 'object' && typeof module.exports === 'object') {
    module.exports = factory();
  } else {
    root.TokulyCore = factory();
  }
})(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  'use strict';

  var VERSION = '0.1.0';
  var CONNECT_PROTOCOL_VERSION = '1';
  var DEFAULT_TIMEOUT_MS = 30000;
  var UNARY_CONTENT_TYPE = 'application/json';
  var STREAM_CONTENT_TYPE = 'application/connect+json';

  function isPlainObject(value) {
    if (value === null || typeof value !== 'object') return false;
    var proto = Object.getPrototypeOf(value);
    return proto === Object.prototype || proto === null;
  }

  function lowerKeys(headers) {
    var out = {};
    if (!headers) return out;
    var set = function (name, value) {
      out[String(name).toLowerCase()] = value === undefined ? '' : String(value);
    };
    if (typeof headers.forEach === 'function' && typeof headers.get !== 'function') {
      // Plain object iteration is handled below; Headers instances land here.
      headers.forEach(function (value, name) {
        set(name, value);
      });
    } else if (typeof headers.entries === 'function') {
      for (var pair of headers.entries()) set(pair[0], pair[1]);
    } else {
      for (var name of Object.keys(headers)) set(name, headers[name]);
    }
    return out;
  }

  // TokulyError preserves everything the shared SDK spec requires:
  // HTTP status, Connect code/message/details, response headers,
  // `x-tokuly-error` machine-readable reason, and non-JSON raw bodies.
  function TokulyError(options) {
    options = options || {};
    var message = options.message || options.code || 'unknown Tokuly error';
    if (options.httpStatus && options.code) {
      message = '[' + options.code + '] ' + message;
    }
    var err = new Error(message);
    err.name = 'TokulyError';
    err.httpStatus = options.httpStatus === undefined ? 0 : options.httpStatus;
    err.code = options.code || 'unknown';
    err.details = Array.isArray(options.details) ? options.details : [];
    err.headers = options.headers || {};
    err.reason = options.reason === undefined ? null : options.reason;
    err.rawBody = options.rawBody === undefined ? null : options.rawBody;
    err.path = options.path || '';
    err.tokuly = true;
    return err;
  }

  function findMethod(catalog, serviceName, methodName) {
    if (!catalog || !Array.isArray(catalog.services)) return null;
    for (var i = 0; i < catalog.services.length; i++) {
      var service = catalog.services[i];
      if (service.name !== serviceName) continue;
      var methods = service.methods || [];
      for (var j = 0; j < methods.length; j++) {
        if (methods[j].name === methodName) return methods[j];
      }
      return { name: methodName, missing: true, service: serviceName };
    }
    return null;
  }

  function resolveCatalog(options) {
    if (options && options.catalog) return options.catalog;
    if (typeof globalThis !== 'undefined' && globalThis.TokulyCatalog) return globalThis.TokulyCatalog;
    return null;
  }

  // Incremental Connect envelope scanner (streaming `application/connect+json`).
  // Envelope: 1 flag byte + 4-byte big-endian length + payload.
  // Flag 0x02 marks the end-stream frame whose JSON payload is
  // `{ "metadata": {...}, "error": { code, message, details? }? }`.
  // Frames are emitted as { type: 'data'|'end', payload } without buffering
  // the whole stream: callers feed chunks and drain complete frames.
  function EnvelopeScanner() {
    this.buffer = new Uint8Array(0);
  }

  EnvelopeScanner.prototype.push = function (chunk) {
    var next = new Uint8Array(this.buffer.length + chunk.length);
    next.set(this.buffer, 0);
    next.set(chunk, this.buffer.length);
    this.buffer = next;
    var frames = [];
    while (this.buffer.length >= 5) {
      var flags = this.buffer[0];
      var length =
        this.buffer[1] * 16777216 + this.buffer[2] * 65536 + this.buffer[3] * 256 + this.buffer[4];
      if (this.buffer.length < 5 + length) break;
      var payload = this.buffer.slice(5, 5 + length);
      this.buffer = this.buffer.slice(5 + length);
      frames.push({ flags: flags, end: (flags & 0x02) !== 0, payload: payload });
    }
    return frames;
  };

  var textDecoder = typeof TextDecoder !== 'undefined' ? new TextDecoder() : null;

  function decodeUtf8(bytes) {
    if (textDecoder) return textDecoder.decode(bytes);
    var binary = '';
    for (var i = 0; i < bytes.length; i++) binary += String.fromCharCode(bytes[i]);
    try {
      return decodeURIComponent(escape(binary));
    } catch (e) {
      return binary;
    }
  }

  function parseJsonObject(text, what) {
    var value;
    try {
      value = JSON.parse(text === '' ? '{}' : text);
    } catch (e) {
      throw TokulyError({
        code: 'internal',
        message: 'invalid JSON in ' + what + ': ' + (e && e.message ? e.message : e),
        rawBody: text,
      });
    }
    if (!isPlainObject(value)) {
      throw TokulyError({ code: 'internal', message: 'expected a JSON object in ' + what, rawBody: text });
    }
    return value;
  }

  function errorFromBody(body, info) {
    info = info || {};
    return TokulyError({
      httpStatus: info.httpStatus === undefined ? 0 : info.httpStatus,
      code: typeof body.code === 'string' && body.code !== '' ? body.code : 'unknown',
      message:
        typeof body.message === 'string' && body.message !== ''
          ? body.message
          : 'request failed with HTTP ' + info.httpStatus,
      details: Array.isArray(body.details) ? body.details : [],
      headers: info.headers || {},
      reason:
        info.headers && info.headers['x-tokuly-error'] ? info.headers['x-tokuly-error'] : null,
      rawBody: null,
      path: info.path || '',
    });
  }

  function errorFromRawText(text, info) {
    info = info || {};
    return TokulyError({
      httpStatus: info.httpStatus === undefined ? 0 : info.httpStatus,
      code: 'unknown',
      message: 'non-JSON error response (HTTP ' + info.httpStatus + ')',
      details: [],
      headers: info.headers || {},
      reason:
        info.headers && info.headers['x-tokuly-error'] ? info.headers['x-tokuly-error'] : null,
      rawBody: text,
      path: info.path || '',
    });
  }

  function TokulyClient(options) {
    options = options || {};
    if (!options.baseUrl || typeof options.baseUrl !== 'string') {
      throw new TypeError('TokulyClient requires options.baseUrl');
    }
    this.baseUrl = options.baseUrl.replace(/\/+$/, '');
    this.accessToken = options.accessToken;
    this.clientName = options.clientName || 'tokuly-scratch-sdk/0.1.0';
    this.timeoutMs =
      options.timeoutMs === undefined || options.timeoutMs === null
        ? DEFAULT_TIMEOUT_MS
        : Number(options.timeoutMs);
    this.extraHeaders = options.headers ? Object.assign({}, options.headers) : {};
    this.fetchImpl =
      options.fetch ||
      (typeof globalThis !== 'undefined' && typeof globalThis.fetch === 'function'
        ? globalThis.fetch.bind(globalThis)
        : null);
    if (!this.fetchImpl) throw new TypeError('TokulyClient requires a fetch implementation');
    this.catalog = resolveCatalog(options);
  }

  TokulyClient.prototype.describe = function (serviceName, methodName) {
    if (!this.catalog) return { service: serviceName, name: methodName, path: '/' + serviceName + '/' + methodName, kind: 'unary', catalog: false };
    var found = findMethod(this.catalog, serviceName, methodName);
    if (!found) {
      throw TokulyError({
        code: 'unimplemented',
        message: 'unknown service ' + serviceName,
        path: '/' + serviceName + '/' + methodName,
      });
    }
    if (found.missing) {
      throw TokulyError({
        code: 'unimplemented',
        message: 'unknown method ' + serviceName + '/' + methodName,
        path: '/' + serviceName + '/' + methodName,
      });
    }
    return found;
  };

  TokulyClient.prototype._requestHeaders = function (contentType, token) {
    var headers = {
      'content-type': contentType,
      'connect-protocol-version': CONNECT_PROTOCOL_VERSION,
    };
    if (token) headers.authorization = 'Bearer ' + token;
    if (this.clientName) headers['x-tokuly-client'] = this.clientName;
    for (var name of Object.keys(this.extraHeaders)) headers[name] = this.extraHeaders[name];
    return headers;
  };

  TokulyClient.prototype._resolveToken = async function () {
    if (typeof this.accessToken === 'function') {
      var value = await this.accessToken();
      return value || undefined;
    }
    return this.accessToken || undefined;
  };

  TokulyClient.prototype._withTimeout = function () {
    if (!this.timeoutMs || this.timeoutMs <= 0) {
      return { signal: undefined, cancel: function () {} };
    }
    if (typeof AbortController === 'undefined') {
      return { signal: undefined, cancel: function () {} };
    }
    var controller = new AbortController();
    var timer = setTimeout(function () {
      controller.abort();
    }, this.timeoutMs);
    if (timer && typeof timer.unref === 'function') timer.unref();
    return {
      signal: controller.signal,
      cancel: function () {
        clearTimeout(timer);
      },
    };
  };

  // Unary RPC over Connect JSON. `body` uses protoJSON lowerCamelCase names
  // and is sent through untouched (no case conversion, no defaults injected).
  TokulyClient.prototype.call = async function (serviceName, methodName, body) {
    var target = this.describe(serviceName, methodName);
    if (body === undefined || body === null) body = {};
    if (!isPlainObject(body)) {
      throw new TypeError('request body must be a plain JSON object (protoJSON lowerCamelCase)');
    }
    var path = target.path || '/' + serviceName + '/' + methodName;
    var token = await this._resolveToken();
    var timeout = this._withTimeout();
    var response;
    try {
      response = await this.fetchImpl(this.baseUrl + path, {
        method: 'POST',
        headers: this._requestHeaders(UNARY_CONTENT_TYPE, token),
        body: JSON.stringify(body),
        signal: timeout.signal,
      });
    } catch (e) {
      timeout.cancel();
      if (e && (e.name === 'AbortError' || e.name === 'TimeoutError')) {
        throw TokulyError({
          code: 'deadline_exceeded',
          message: 'request to ' + path + ' timed out',
          path: path,
        });
      }
      throw e;
    }
    timeout.cancel();
    var headers = lowerKeys(response.headers);
    var text = '';
    try {
      text = await response.text();
    } catch (e) {
      throw TokulyError({
        httpStatus: response.status || 0,
        code: 'unavailable',
        message: 'could not read response body',
        headers: headers,
        path: path,
      });
    }
    var ctype = headers['content-type'] || '';
    var parsed = null;
    var looksJson = ctype.indexOf('json') !== -1 || (text !== '' && (text[0] === '{' || text[0] === '['));
    if (text !== '' && looksJson) {
      try {
        parsed = JSON.parse(text);
      } catch (e) {
        parsed = null;
      }
    }
    var status = response.status || 0;
    var ok = typeof response.ok === 'boolean' ? response.ok : status >= 200 && status < 300;
    if (!ok) {
      if (parsed && isPlainObject(parsed)) throw errorFromBody(parsed, { httpStatus: status, headers: headers, path: path });
      throw errorFromRawText(text, { httpStatus: status, headers: headers, path: path });
    }
    if (parsed === null) {
      if (text === '') return {};
      if (looksJson) throw errorFromRawText(text, { httpStatus: status, headers: headers, path: path });
      return {};
    }
    if (isPlainObject(parsed) && typeof parsed.code === 'string' && parsed.code !== '') {
      throw errorFromBody(parsed, { httpStatus: status, headers: headers, path: path });
    }
    return parsed;
  };

  // Server-streaming RPC over Connect JSON envelope framing. Messages are
  // yielded incrementally as frames arrive; nothing buffers the whole stream.
  // An end frame carrying `error` raises TokulyError with the Connect code,
  // message, details, and headers preserved.
  TokulyClient.prototype.stream = async function* (serviceName, methodName, body, opts) {
    opts = opts || {};
    var target = this.describe(serviceName, methodName);
    if (target.catalog !== false && target.kind && target.kind !== 'server_streaming') {
      throw TokulyError({
        code: 'unimplemented',
        message: serviceName + '/' + methodName + ' is not a server-streaming RPC',
        path: target.path,
      });
    }
    if (body === undefined || body === null) body = {};
    if (!isPlainObject(body)) {
      throw new TypeError('request body must be a plain JSON object (protoJSON lowerCamelCase)');
    }
    var path = target.path || '/' + serviceName + '/' + methodName;
    var token = await this._resolveToken();
    var outerSignal = opts.signal;
    var timeout = this._withTimeout();
    var signal = timeout.signal || outerSignal;
    if (timeout.signal && outerSignal) {
      if (outerSignal.aborted) timeout.cancel();
      else if (typeof outerSignal.addEventListener === 'function') {
        outerSignal.addEventListener('abort', function onAbort() {
          timeout.cancel();
          if (typeof outerSignal.removeEventListener === 'function') {
            outerSignal.removeEventListener('abort', onAbort);
          }
        });
      }
    }
    var response;
    try {
      response = await this.fetchImpl(this.baseUrl + path, {
        method: 'POST',
        headers: this._requestHeaders(opts.contentType || STREAM_CONTENT_TYPE, token),
        body: JSON.stringify(body),
        signal: signal,
      });
    } catch (e) {
      timeout.cancel();
      if (e && (e.name === 'AbortError' || e.name === 'TimeoutError')) {
        if (opts.stopped && opts.stopped()) return;
        throw TokulyError({
          code: 'deadline_exceeded',
          message: 'request to ' + path + ' timed out',
          path: path,
        });
      }
      throw e;
    }
    var headers = lowerKeys(response.headers);
    var status = response.status || 0;
    var ok = typeof response.ok === 'boolean' ? response.ok : status >= 200 && status < 300;
    if (!ok) {
      timeout.cancel();
      var text = '';
      try {
        text = await response.text();
      } catch (e) {
        text = '';
      }
      var parsed = null;
      try {
        parsed = text === '' ? null : JSON.parse(text);
      } catch (e) {
        parsed = null;
      }
      if (parsed && isPlainObject(parsed)) throw errorFromBody(parsed, { httpStatus: status, headers: headers, path: path });
      throw errorFromRawText(text, { httpStatus: status, headers: headers, path: path });
    }
    var ctype = headers['content-type'] || '';
    if (ctype.indexOf('application/connect+') === -1 && ctype.indexOf('application/vnd.connect+') === -1) {
      timeout.cancel();
      throw TokulyError({
        httpStatus: status,
        code: 'internal',
        message: 'expected a Connect streaming response, got content-type: ' + (ctype || '(missing)'),
        headers: headers,
        path: path,
      });
    }
    if (!response.body || typeof response.body[Symbol.asyncIterator] !== 'function') {
      timeout.cancel();
      throw TokulyError({
        httpStatus: status,
        code: 'internal',
        message: 'streaming response body is not readable in this runtime',
        headers: headers,
        path: path,
      });
    }
    var scanner = new EnvelopeScanner();
    var ended = false;
    try {
      for await (var chunk of response.body) {
        var bytes = chunk instanceof Uint8Array ? chunk : new Uint8Array(chunk);
        var frames = scanner.push(bytes);
        for (var i = 0; i < frames.length; i++) {
          var frame = frames[i];
          var payloadText = decodeUtf8(frame.payload);
          if (frame.end) {
            ended = true;
            var endPayload = parseJsonObject(payloadText, 'stream end frame');
            if (endPayload.error !== undefined && endPayload.error !== null) {
              var endError = isPlainObject(endPayload.error) ? endPayload.error : { message: String(endPayload.error) };
              throw errorFromBody(endError, { httpStatus: status, headers: headers, path: path });
            }
          } else {
            yield parseJsonObject(payloadText, 'stream message frame');
          }
        }
        if (ended) break;
      }
    } catch (e) {
      timeout.cancel();
      if (e && (e.name === 'AbortError' || e.name === 'TimeoutError') && opts.stopped && opts.stopped()) return;
      throw e;
    }
    timeout.cancel();
  };

  // Scratch-friendly helper: runs stream() with callbacks. Returns
  // `{ stop, done }`; `stop()` cancels without surfacing an error.
  TokulyClient.prototype.startStream = function (serviceName, methodName, body, handlers) {
    handlers = handlers || {};
    var self = this;
    var stopped = false;
    var controller = typeof AbortController !== 'undefined' ? new AbortController() : null;
    var done = (async function () {
      try {
        var gen = self.stream(serviceName, methodName, body, {
          signal: controller ? controller.signal : undefined,
          stopped: function () {
            return stopped;
          },
        });
        for await (var message of gen) {
          if (stopped) break;
          if (typeof handlers.onMessage === 'function') {
            try {
              handlers.onMessage(message);
            } catch (e) {
              if (typeof handlers.onError === 'function') handlers.onError(e);
              return;
            }
          }
        }
        if (!stopped && typeof handlers.onEnd === 'function') handlers.onEnd();
      } catch (e) {
        if (stopped) {
          if (typeof handlers.onEnd === 'function') {
            try {
              handlers.onEnd();
            } catch (ignored) {}
          }
          return;
        }
        if (typeof handlers.onError === 'function') handlers.onError(e);
      }
    })();
    return {
      stop: function () {
        stopped = true;
        if (controller) {
          try {
            controller.abort();
          } catch (e) {}
        }
      },
      done: done,
      isStopped: function () {
        return stopped;
      },
    };
  };

  return {
    VERSION: VERSION,
    CONNECT_PROTOCOL_VERSION: CONNECT_PROTOCOL_VERSION,
    DEFAULT_TIMEOUT_MS: DEFAULT_TIMEOUT_MS,
    UNARY_CONTENT_TYPE: UNARY_CONTENT_TYPE,
    STREAM_CONTENT_TYPE: STREAM_CONTENT_TYPE,
    TokulyClient: TokulyClient,
    TokulyError: TokulyError,
    EnvelopeScanner: EnvelopeScanner,
  };
});

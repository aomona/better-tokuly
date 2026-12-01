/**
 * Tokuly SDK for Google Apps Script — core transport/runtime (Tier 3).
 *
 * Google Apps Script has no npm, no protobuf runtime, and UrlFetchApp buffers
 * entire HTTP responses, so this SDK is a descriptor-driven protoJSON client:
 * requests and responses are plain JavaScript objects that follow protobuf
 * JSON mapping (lowerCamelCase field names, int64 as string, bytes as base64,
 * Timestamp as RFC3339, enum values as names). Service/method coverage comes
 * from the generated catalog in `generated/ServiceCatalog.gs`, which is
 * produced from `sdk/catalog/rpcs.json` (compiler-validated descriptors).
 *
 * In Google Apps Script every call is synchronous (UrlFetchApp). When the
 * same sources run outside GAS (e.g. Node.js tests), calls return Promises
 * backed by the global `fetch`. `await` works in both worlds.
 *
 * Files share one global scope in GAS, so this file only touches the `Tokuly`
 * global and reads `TOKULY_SERVICE_CATALOG` lazily (no load-order dependency).
 */

var Tokuly = Tokuly || {};

(function (Tokuly) {
  'use strict';

  Tokuly.VERSION = '0.1.0';
  Tokuly.CONNECT_PROTOCOL_VERSION = '1';
  Tokuly.UNARY_CONTENT_TYPE = 'application/json';
  Tokuly.STREAM_CONTENT_TYPE = 'application/connect+json';
  Tokuly.ERROR_HEADER = 'x-tokuly-error';
  Tokuly.CLIENT_HEADER = 'x-tokuly-client';

  // Method tuple indexes used by generated/ServiceCatalog.gs.
  // Each method is [name, camelName, kind, requestType, responseType].
  var IDX_NAME = 0;
  var IDX_CAMEL = 1;
  var IDX_KIND = 2;
  var IDX_REQ = 3;
  var IDX_RES = 4;

  var KIND_UNARY = 'unary';
  var KIND_SERVER_STREAMING = 'server_streaming';

  // Connect streaming envelope: 1 flag byte + 4-byte big-endian length.
  var ENVELOPE_HEADER_LEN = 5;
  var ENVELOPE_FLAG_END_STREAM = 0x02;

  // ---------------------------------------------------------------- error

  /**
   * Error thrown for every failed RPC. Preserves the full Connect error
   * surface: HTTP status, Connect code/message/details, response headers
   * (metadata), the machine-readable `x-tokuly-error` reason, and the raw
   * body when the server did not return JSON.
   */
  function TokulyError(message, fields) {
    fields = fields || {};
    var err = new Error(message || fields.code || 'unknown');
    err.name = 'TokulyError';
    err.isTokulyError = true;
    err.httpStatus = fields.httpStatus || 0;
    err.code = fields.code || 'unknown';
    err.reason = fields.reason || '';
    err.details = fields.details || [];
    err.headers = fields.headers || {};
    if (fields.rawBody !== undefined) err.rawBody = fields.rawBody;
    return err;
  }
  Tokuly.TokulyError = TokulyError;

  function isTokulyError(value) {
    return !!(value && (value.isTokulyError || value.name === 'TokulyError'));
  }
  Tokuly.isTokulyError = isTokulyError;

  // -------------------------------------------------------------- headers

  function normalizeHeaders(headers) {
    var out = {};
    if (!headers) return out;
    var keys;
    if (typeof headers.forEach === 'function' && typeof headers.get === 'function') {
      // WHATWG Headers instance.
      headers.forEach(function (value, name) { out[String(name).toLowerCase()] = value; });
      return out;
    }
    keys = Object.keys(headers);
    for (var i = 0; i < keys.length; i++) {
      out[keys[i].toLowerCase()] = headers[keys[i]];
    }
    return out;
  }
  Tokuly.normalizeHeaders = normalizeHeaders;

  function getHeader(headers, name) {
    if (!headers) return undefined;
    var want = String(name).toLowerCase();
    if (typeof headers.get === 'function') {
      var direct = headers.get(name);
      if (direct !== null && direct !== undefined) return direct;
    }
    var normalized = normalizeHeaders(headers);
    return normalized[want];
  }
  Tokuly.getHeader = getHeader;

  function trimTrailingSlashes(value) {
    return String(value).replace(/\/+$/, '');
  }

  function buildUrl(baseUrl, serviceName, methodName) {
    return trimTrailingSlashes(baseUrl) + '/' + serviceName + '/' + methodName;
  }
  Tokuly.buildUrl = buildUrl;

  function resolveAccessTokenSync(accessToken) {
    if (typeof accessToken === 'function') return accessToken();
    return accessToken || undefined;
  }

  function buildRequestHeaders(config, token, contentType) {
    var headers = {};
    headers['content-type'] = contentType;
    headers['connect-protocol-version'] = Tokuly.CONNECT_PROTOCOL_VERSION;
    if (config.headers) {
      var extra = normalizeHeaders(config.headers);
      for (var name in extra) {
        if (Object.prototype.hasOwnProperty.call(extra, name)) headers[name] = extra[name];
      }
    }
    if (token) headers['authorization'] = 'Bearer ' + token;
    if (config.clientPlatform) headers[Tokuly.CLIENT_HEADER] = config.clientPlatform;
    return headers;
  }
  Tokuly.buildRequestHeaders = buildRequestHeaders;

  // -------------------------------------------------------------- catalog

  var catalogCache = null;

  function getCatalog() {
    if (catalogCache) return catalogCache;
    var raw = null;
    if (typeof TOKULY_SERVICE_CATALOG !== 'undefined' && TOKULY_SERVICE_CATALOG) {
      raw = TOKULY_SERVICE_CATALOG;
    } else if (typeof Tokuly.__catalog === 'object' && Tokuly.__catalog) {
      raw = Tokuly.__catalog;
    }
    if (!raw) {
      throw TokulyError('Tokuly service catalog is not loaded.', { code: 'unknown' });
    }
    var services = {};
    var totalMethods = 0;
    for (var i = 0; i < raw.services.length; i++) {
      var entry = raw.services[i];
      var methods = {};
      for (var j = 0; j < entry.methods.length; j++) {
        var tuple = entry.methods[j];
        var meta = {
          name: tuple[IDX_NAME],
          camelName: tuple[IDX_CAMEL],
          kind: tuple[IDX_KIND],
          requestType: tuple[IDX_REQ],
          responseType: tuple[IDX_RES],
          serviceName: entry.name,
          path: '/' + entry.name + '/' + tuple[IDX_NAME]
        };
        methods[meta.name] = meta;
        methods[meta.camelName] = meta;
        totalMethods++;
      }
      services[entry.name] = { name: entry.name, methods: methods };
    }
    catalogCache = {
      sha256: raw.sha256,
      serviceCount: raw.services.length,
      methodCount: totalMethods,
      services: services
    };
    return catalogCache;
  }
  Tokuly.__getCatalog = getCatalog;
  Tokuly.__resetCatalogCache = function () { catalogCache = null; };

  /** Registers a catalog object (used by Node tests; GAS reads the global). */
  Tokuly.__setCatalog = function (raw) {
    Tokuly.__catalog = raw;
    catalogCache = null;
  };

  function findMethod(serviceName, methodName) {
    var catalog = getCatalog();
    var service = catalog.services[serviceName];
    if (!service) {
      throw TokulyError('Unknown Tokuly service: ' + serviceName, { code: 'unknown' });
    }
    var meta = service.methods[methodName];
    if (!meta) {
      throw TokulyError(
        'Unknown method ' + serviceName + '/' + methodName, { code: 'unknown' });
    }
    return meta;
  }
  Tokuly.findMethod = findMethod;

  function listServices() {
    return Object.keys(getCatalog().services).sort();
  }
  Tokuly.listServices = listServices;

  function listMethods(serviceName) {
    var catalog = getCatalog();
    var service = catalog.services[serviceName];
    if (!service) throw TokulyError('Unknown Tokuly service: ' + serviceName, { code: 'unknown' });
    var seen = {};
    var out = [];
    for (var key in service.methods) {
      if (!Object.prototype.hasOwnProperty.call(service.methods, key)) continue;
      var meta = service.methods[key];
      if (seen[meta.name]) continue;
      seen[meta.name] = true;
      out.push(meta);
    }
    out.sort(function (a, b) { return a.name < b.name ? -1 : a.name > b.name ? 1 : 0; });
    return out;
  }
  Tokuly.listMethods = listMethods;

  // -------------------------------------------------- bytes / protoJSON

  function toUnsigned(bytes) {
    var out = new Array(bytes.length);
    for (var i = 0; i < bytes.length; i++) {
      var b = bytes[i];
      out[i] = b < 0 ? b + 256 : b & 0xff;
    }
    return out;
  }

  function utf8Decode(bytes) {
    var unsigned = toUnsigned(bytes);
    if (typeof Buffer !== 'undefined' && typeof Buffer.from === 'function') {
      return Buffer.from(unsigned).toString('utf8');
    }
    if (typeof Utilities !== 'undefined' && Utilities.newBlob) {
      var signed = unsigned.map(function (b) { return b > 127 ? b - 256 : b; });
      return Utilities.newBlob(signed).getDataAsString('UTF-8');
    }
    if (typeof TextDecoder !== 'undefined') {
      return new TextDecoder('utf-8').decode(new Uint8Array(unsigned));
    }
    throw TokulyError('No UTF-8 decoder available in this runtime.', { code: 'unknown' });
  }
  Tokuly.utf8Decode = utf8Decode;

  /**
   * Encodes bytes (array of 0-255) to base64 for protoJSON `bytes` fields.
   */
  function base64Encode(bytes) {
    var unsigned = toUnsigned(bytes);
    if (typeof Buffer !== 'undefined' && typeof Buffer.from === 'function') {
      return Buffer.from(unsigned).toString('base64');
    }
    if (typeof Utilities !== 'undefined' && Utilities.base64Encode) {
      var signed = unsigned.map(function (b) { return b > 127 ? b - 256 : b; });
      return Utilities.base64Encode(signed);
    }
    throw TokulyError('No base64 encoder available in this runtime.', { code: 'unknown' });
  }
  Tokuly.base64Encode = base64Encode;

  /**
   * Decodes a protoJSON base64 `bytes` field to an array of 0-255 numbers.
   */
  function base64Decode(text) {
    if (typeof Buffer !== 'undefined' && typeof Buffer.from === 'function') {
      return Array.prototype.slice.call(Buffer.from(String(text), 'base64'));
    }
    if (typeof Utilities !== 'undefined' && Utilities.base64Decode) {
      return toUnsigned(Utilities.base64Decode(String(text)));
    }
    throw TokulyError('No base64 decoder available in this runtime.', { code: 'unknown' });
  }
  Tokuly.base64Decode = base64Decode;

  /**
   * Formats a Date as an RFC3339 string for protoJSON `Timestamp` fields.
   */
  function toTimestamp(date) {
    var d = date instanceof Date ? date : new Date(date);
    if (isNaN(d.getTime())) throw TokulyError('Invalid Date for Timestamp field.', { code: 'unknown' });
    return d.toISOString();
  }
  Tokuly.toTimestamp = toTimestamp;

  /**
   * Formats a value for protoJSON `int64`/`uint64` fields, which must be
   * encoded as JSON strings to avoid precision loss.
   */
  function int64(value) {
    return String(value);
  }
  Tokuly.int64 = int64;

  // ------------------------------------------------------ error building

  function parseJsonSafely(text) {
    if (text === undefined || text === null || text === '') return undefined;
    try {
      return JSON.parse(text);
    } catch (e) {
      return undefined;
    }
  }

  function buildUnaryError(status, headers, bodyText) {
    var normalized = normalizeHeaders(headers);
    var reason = normalized[Tokuly.ERROR_HEADER] || '';
    var parsed = parseJsonSafely(bodyText);
    if (parsed && typeof parsed === 'object') {
      return TokulyError(parsed.message || ('request failed with status ' + status), {
        httpStatus: status,
        code: parsed.code || 'unknown',
        message: parsed.message,
        reason: reason,
        details: Array.isArray(parsed.details) ? parsed.details : [],
        headers: normalized
      });
    }
    return TokulyError('request failed with status ' + status, {
      httpStatus: status,
      code: 'unknown',
      reason: reason,
      details: [],
      headers: normalized,
      rawBody: bodyText === undefined || bodyText === null ? '' : String(bodyText)
    });
  }
  Tokuly.buildUnaryError = buildUnaryError;

  // ------------------------------------------------- streaming envelopes

  /**
   * Decodes a Connect `application/connect+json` streaming body. The body is
   * a sequence of length-prefixed envelopes: flag byte 0x00 carries a
   * protoJSON message, flag byte 0x02 carries the end frame
   * (`{}` or `{"error": {...}, "metadata": {...}}`).
   *
   * Returns `{ messages: [...], end: <object|null> }`. Throws TokulyError
   * when the end frame carries a Connect error.
   */
  function decodeConnectStream(bytes, responseHeaders, httpStatus) {
    var unsigned = toUnsigned(bytes || []);
    var headers = normalizeHeaders(responseHeaders);
    var messages = [];
    var offset = 0;
    var end = null;
    var framed = false;

    if (unsigned.length >= ENVELOPE_HEADER_LEN) {
      try {
        while (offset < unsigned.length) {
          if (unsigned.length - offset < ENVELOPE_HEADER_LEN) {
            throw new Error('truncated envelope header');
          }
          var flags = unsigned[offset];
          var length = (unsigned[offset + 1] * 16777216) +
            (unsigned[offset + 2] * 65536) +
            (unsigned[offset + 3] * 256) +
            unsigned[offset + 4];
          if (length < 0 || offset + ENVELOPE_HEADER_LEN + length > unsigned.length) {
            throw new Error('truncated envelope payload');
          }
          var payload = unsigned.slice(offset + ENVELOPE_HEADER_LEN,
            offset + ENVELOPE_HEADER_LEN + length);
          var text = utf8Decode(payload);
          var json = JSON.parse(text);
          if (flags & ENVELOPE_FLAG_END_STREAM) {
            end = json || {};
          } else {
            messages.push(json);
          }
          framed = true;
          offset += ENVELOPE_HEADER_LEN + length;
        }
      } catch (e) {
        if (!framed || offset === 0) {
          // Not envelope-framed at all: fall through to the JSON fallback.
          framed = false;
        } else {
          throw TokulyError('Malformed Connect streaming body: ' + e.message, {
            httpStatus: httpStatus || 200,
            code: 'unknown',
            headers: headers,
            rawBody: safePreview_(unsigned)
          });
        }
      }
    }

    if (!framed) {
      // Best-effort fallback for buffering proxies: a JSON array of messages
      // or a single JSON message object.
      var whole = parseJsonSafely(utf8Decode(unsigned));
      if (Array.isArray(whole)) {
        messages = whole;
        end = {};
      } else if (whole && typeof whole === 'object') {
        messages = [whole];
        end = {};
      } else {
        throw TokulyError('Malformed Connect streaming body: not framed envelopes or JSON.', {
          httpStatus: httpStatus || 200,
          code: 'unknown',
          headers: headers,
          rawBody: safePreview_(unsigned)
        });
      }
    }

    if (end && end.error) {
      var details = Array.isArray(end.error.details) ? end.error.details : [];
      throw TokulyError(end.error.message || 'stream failed', {
        httpStatus: httpStatus || 200,
        code: end.error.code || 'unknown',
        message: end.error.message,
        reason: headers[Tokuly.ERROR_HEADER] || '',
        details: details,
        headers: headers
      });
    }
    return { messages: messages, end: end || {} };
  }
  Tokuly.decodeConnectStream = decodeConnectStream;

  function safePreview_(bytes) {
    try {
      var text = utf8Decode(bytes.slice(0, 512));
      return text.length > 512 ? text.slice(0, 512) : text;
    } catch (e) {
      return '';
    }
  }

  // ------------------------------------------------------------ transport

  function gasFetch(url, headers, bodyText) {
    var headerCopy = {};
    for (var name in headers) {
      if (Object.prototype.hasOwnProperty.call(headers, name) &&
          name !== 'content-type' && name !== 'content-length') {
        headerCopy[name] = headers[name];
      }
    }
    var params = {
      method: 'post',
      contentType: headers['content-type'],
      headers: headerCopy,
      payload: bodyText,
      muteHttpExceptions: true,
      followRedirects: true
    };
    var response = UrlFetchApp.fetch(url, params);
    return {
      status: response.getResponseCode(),
      headers: normalizeHeaders(response.getAllHeaders()),
      text: response.getContentText(),
      bytes: toUnsigned(response.getContent())
    };
  }

  function nodeFetch(url, headers, bodyText, timeoutMs, signal) {
    var fetchFn = (typeof fetch !== 'undefined') ? fetch : null;
    if (!fetchFn) {
      throw TokulyError('No HTTP transport available (need UrlFetchApp or fetch).',
        { code: 'unknown' });
    }
    var controller = null;
    var timer = null;
    var finalSignal = signal || null;
    if (timeoutMs && !finalSignal && typeof AbortController !== 'undefined') {
      controller = new AbortController();
      finalSignal = controller.signal;
      timer = setTimeout(function () { controller.abort(); }, timeoutMs);
    }
    var options = { method: 'POST', headers: headers, body: bodyText };
    if (finalSignal) options.signal = finalSignal;
    return fetchFn(url, options).then(function (res) {
      var headerObj = {};
      res.headers.forEach(function (value, name) { headerObj[name] = value; });
      if (typeof Buffer !== 'undefined') {
        return res.arrayBuffer().then(function (ab) {
          var buf = Buffer.from(ab);
          if (timer) clearTimeout(timer);
          return {
            status: res.status,
            headers: headerObj,
            text: buf.toString('utf8'),
            bytes: buf
          };
        });
      }
      return res.text().then(function (text) {
        if (timer) clearTimeout(timer);
        return { status: res.status, headers: headerObj, text: text, bytes: null };
      });
    }, function (networkError) {
      if (timer) clearTimeout(timer);
      if (networkError && networkError.name === 'AbortError') {
        throw TokulyError('request timed out', { code: 'deadline_exceeded' });
      }
      throw TokulyError('network error: ' + (networkError && networkError.message),
        { code: 'unavailable' });
    });
  }

  function performHttp(client, url, headers, bodyText, opts) {
    opts = opts || {};
    var timeoutMs = opts.timeoutMs !== undefined ? opts.timeoutMs : client.timeoutMs;
    var signal = opts.signal || null;
    if (typeof UrlFetchApp !== 'undefined' && !client.__forceAsync && !opts.forceAsync) {
      if (signal) {
        throw TokulyError('Cancellation via AbortSignal is not supported in GAS.',
          { code: 'unimplemented' });
      }
      return { sync: true, response: gasFetch(url, headers, bodyText) };
    }
    return {
      sync: false,
      promise: nodeFetch(url, headers, bodyText, timeoutMs, signal)
    };
  }

  function finishUnary(httpResponse) {
    if (httpResponse.status >= 200 && httpResponse.status < 300) {
      var parsed = parseJsonSafely(httpResponse.text);
      return parsed === undefined ? {} : parsed;
    }
    throw buildUnaryError(httpResponse.status, httpResponse.headers, httpResponse.text);
  }

  function finishStream(httpResponse) {
    if (httpResponse.status < 200 || httpResponse.status >= 300) {
      throw buildUnaryError(httpResponse.status, httpResponse.headers, httpResponse.text);
    }
    var bytes = httpResponse.bytes;
    if (!bytes && typeof httpResponse.text === 'string') {
      bytes = utf8Encode_(httpResponse.text);
    }
    var decoded = decodeConnectStream(bytes || [], httpResponse.headers, httpResponse.status);
    return { messages: decoded.messages, headers: normalizeHeaders(httpResponse.headers) };
  }

  function utf8Encode_(text) {
    if (typeof Buffer !== 'undefined' && typeof Buffer.from === 'function') {
      return Array.prototype.slice.call(Buffer.from(String(text), 'utf8'));
    }
    if (typeof TextEncoder !== 'undefined') {
      return Array.prototype.slice.call(new TextEncoder().encode(String(text)));
    }
    var out = [];
    var s = String(text);
    for (var i = 0; i < s.length; i++) out.push(s.charCodeAt(i) & 0xff);
    return out;
  }
  Tokuly.__utf8Encode = utf8Encode_;

  // --------------------------------------------------------------- client

  /**
   * Creates a Tokuly client.
   *
   * Options:
   * - baseUrl (required): e.g. `https://api.tokuly.example`.
   * - accessToken: bearer string or `function(): string`. In GAS the function
   *   must return synchronously; async providers only work outside GAS.
   * - headers: extra headers sent on every request.
   * - clientPlatform: value for `x-tokuly-client` (e.g. `gas/1.0`).
   * - timeoutMs: request timeout. Applied in Node/fetch runtimes; GAS
   *   UrlFetchApp has no timeout knob, so it is ignored there.
   * - forceAsync: test hook forcing the fetch adapter even under GAS.
   */
  function createClient(options) {
    return new TokulyClient(options);
  }
  Tokuly.createClient = createClient;

  function TokulyClient(options) {
    options = options || {};
    if (!options.baseUrl) throw new TypeError('Tokuly.createClient: baseUrl is required');
    this.baseUrl = trimTrailingSlashes(options.baseUrl);
    this.accessToken = options.accessToken;
    this.headers = options.headers || {};
    this.clientPlatform = options.clientPlatform || '';
    this.timeoutMs = options.timeoutMs;
    this.__forceAsync = !!options.forceAsync;
  }
  Tokuly.TokulyClient = TokulyClient;

  TokulyClient.prototype.__invocation = function (serviceName, methodName, request, opts, streaming) {
    var meta = findMethod(serviceName, methodName);
    var self = this;
    var tokenOrPromise = resolveAccessTokenSync(this.accessToken);
    var build = function (token) {
      var url = buildUrl(self.baseUrl, meta.serviceName, meta.name);
      var headers = buildRequestHeaders(
        { headers: self.headers, clientPlatform: self.clientPlatform },
        token,
        streaming ? Tokuly.STREAM_CONTENT_TYPE : Tokuly.UNARY_CONTENT_TYPE);
      var bodyText = JSON.stringify(request === undefined || request === null ? {} : request);
      return { meta: meta, url: url, headers: headers, bodyText: bodyText };
    };
    return { meta: meta, tokenOrPromise: tokenOrPromise, build: build, opts: opts || {} };
  };

  function isPromise(value) {
    return !!(value && typeof value.then === 'function');
  }

  TokulyClient.prototype.callDetailed = function (serviceName, methodName, request, opts) {
    var inv = this.__invocation(serviceName, methodName, request, opts, false);
    if (isPromise(inv.tokenOrPromise)) {
      return inv.tokenOrPromise.then(function (token) {
        var built = inv.build(token);
        var sent = performHttp(this, built.url, built.headers, built.bodyText, inv.opts);
        if (sent.sync) {
          return { body: finishUnary(sent.response), headers: sent.response.headers, status: sent.response.status };
        }
        return sent.promise.then(function (res) {
          return { body: finishUnary(res), headers: res.headers, status: res.status };
        });
      }.bind(this));
    }
    var built = inv.build(inv.tokenOrPromise);
    var sent = performHttp(this, built.url, built.headers, built.bodyText, inv.opts);
    if (sent.sync) {
      return {
        body: finishUnary(sent.response),
        headers: sent.response.headers,
        status: sent.response.status
      };
    }
    return sent.promise.then(function (res) {
      return { body: finishUnary(res), headers: res.headers, status: res.status };
    });
  };

  /** Performs a unary RPC and returns the decoded protoJSON body. */
  TokulyClient.prototype.call = function (serviceName, methodName, request, opts) {
    var detailed = this.callDetailed(serviceName, methodName, request, opts);
    if (isPromise(detailed)) {
      return detailed.then(function (res) { return res.body; });
    }
    return detailed.body;
  };

  TokulyClient.prototype.collectDetailed = function (serviceName, methodName, request, opts) {
    var inv = this.__invocation(serviceName, methodName, request, opts, true);
    if (inv.meta.kind !== KIND_SERVER_STREAMING) {
      throw TokulyError(inv.meta.serviceName + '/' + inv.meta.name + ' is not server-streaming.',
        { code: 'unknown' });
    }
    if (isPromise(inv.tokenOrPromise)) {
      return inv.tokenOrPromise.then(function (token) {
        var built = inv.build(token);
        var sent = performHttp(this, built.url, built.headers, built.bodyText, inv.opts);
        if (sent.sync) return finishStream(sent.response);
        return sent.promise.then(finishStream);
      }.bind(this));
    }
    var built = inv.build(inv.tokenOrPromise);
    var sent = performHttp(this, built.url, built.headers, built.bodyText, inv.opts);
    if (sent.sync) return finishStream(sent.response);
    return sent.promise.then(finishStream);
  };

  /**
   * Performs a server-streaming RPC and returns every message as an array.
   * UrlFetchApp buffers the whole body, so delivery is never incremental in
   * GAS; use `forEach` for a callback-style stream API.
   */
  TokulyClient.prototype.collect = function (serviceName, methodName, request, opts) {
    var detailed = this.collectDetailed(serviceName, methodName, request, opts);
    if (isPromise(detailed)) {
      return detailed.then(function (res) { return res.messages; });
    }
    return detailed.messages;
  };

  /** Streaming RPC with a per-message callback. Returns the message count. */
  TokulyClient.prototype.forEach = function (serviceName, methodName, request, onMessage, opts) {
    if (typeof onMessage !== 'function') throw new TypeError('onMessage callback is required');
    var collected = this.collect(serviceName, methodName, request, opts);
    var deliver = function (messages) {
      for (var i = 0; i < messages.length; i++) onMessage(messages[i], i);
      return messages.length;
    };
    if (isPromise(collected)) {
      return collected.then(deliver);
    }
    return deliver(collected);
  };

  /**
   * Returns a service object whose properties are the RPC wrappers, keyed by
   * both `MethodName` and `methodName`. Unary wrappers return the response
   * body; server-streaming wrappers return the collected message array.
   */
  TokulyClient.prototype.service = function (serviceName) {
    var catalog = getCatalog();
    if (!catalog.services[serviceName]) {
      throw TokulyError('Unknown Tokuly service: ' + serviceName, { code: 'unknown' });
    }
    var self = this;
    var obj = {
      __serviceName: serviceName,
      callMethod: function (methodName, request, opts) {
        var meta = findMethod(serviceName, methodName);
        if (meta.kind === KIND_SERVER_STREAMING) {
          return self.collect(meta.serviceName, meta.name, request, opts);
        }
        return self.call(meta.serviceName, meta.name, request, opts);
      },
      collectMethod: function (methodName, request, opts) {
        var meta = findMethod(serviceName, methodName);
        return self.collect(meta.serviceName, meta.name, request, opts);
      }
    };
    var methods = listMethods(serviceName);
    for (var i = 0; i < methods.length; i++) {
      (function (meta) {
        var fn;
        if (meta.kind === KIND_SERVER_STREAMING) {
          fn = function (request, opts) {
            return self.collect(meta.serviceName, meta.name, request, opts);
          };
        } else {
          fn = function (request, opts) {
            return self.call(meta.serviceName, meta.name, request, opts);
          };
        }
        fn.__meta = meta;
        obj[meta.name] = fn;
        obj[meta.camelName] = fn;
      })(methods[i]);
    }
    return obj;
  };

  Tokuly.isAsyncEnvironment = function () {
    return typeof UrlFetchApp === 'undefined';
  };

})(Tokuly);

// Node.js export shim (ignored by Google Apps Script, which has no `module`).
if (typeof module !== 'undefined' && module.exports) {
  module.exports = Tokuly;
}

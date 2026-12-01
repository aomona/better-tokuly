// src/tokuly.js — Tokuly Scratch 3.0 extension (plain script, no modules).
//
// Loading: this file needs `TokulyCore` and `TokulyCatalog` on globalThis.
// Load `../generated/tokuly_catalog.js` + `tokuly_core.js` first, or simply
// load the single-file bundle `../dist/tokuly.scratch.js` as the extension URL
// in Scratch / TurboWarp ("Add extension from URL").
//
// Block model (Tier 3): Scratch cannot show a hand-written opcode per RPC, so the
// extension exposes generic service/method blocks backed by the *generated*
// catalog. Every unary RPC is callable through the reporter block and every
// server-streaming RPC through the watch blocks; unknown names are rejected
// client-side with a machine-readable error instead of silently disappearing.
//
// Works without `Scratch` present too: the class is published as
// `globalThis.TokulyScratchExtension` for tests and embedding hosts.
(function () {
  'use strict';

  var EXTENSION_ID = 'tokuly';
  var DEFAULT_BASE_URL = 'http://localhost:8080';

  function core() {
    var root = typeof globalThis !== 'undefined' ? globalThis : this;
    if (!root.TokulyCore) {
      throw new Error('TokulyCore is missing: load tokuly_core.js (or dist/tokuly.scratch.js) before the extension.');
    }
    return root.TokulyCore;
  }

  function catalog() {
    var root = typeof globalThis !== 'undefined' ? globalThis : this;
    return root.TokulyCatalog || null;
  }

  function shortServiceName(fullName) {
    var parts = String(fullName).split('.');
    return parts[parts.length - 1];
  }

  function serviceMenuItems() {
    var cat = catalog();
    if (!cat || !Array.isArray(cat.services)) return [{ text: '(catalog not loaded)', value: '' }];
    return cat.services.map(function (service) {
      return { text: shortServiceName(service.name), value: service.name };
    });
  }

  function stringify(value) {
    try {
      return JSON.stringify(value);
    } catch (e) {
      return String(value);
    }
  }

  function lookupPath(value, path) {
    var current = value;
    var segments = String(path || '').split('.');
    for (var i = 0; i < segments.length; i++) {
      var key = segments[i];
      if (key === '') continue;
      if (current === null || current === undefined) return undefined;
      if (Array.isArray(current) && /^[0-9]+$/.test(key)) {
        current = current[Number(key)];
      } else if (typeof current === 'object') {
        current = current[key];
      } else {
        return undefined;
      }
    }
    return current;
  }

  function describeValue(value) {
    if (value === undefined) return '';
    if (value === null) return 'null';
    if (typeof value === 'object') return stringify(value);
    return String(value);
  }

  function TokulyScratchExtension(runtime) {
    this._runtime = runtime || null;
    var Core = core();
    this._Core = Core;
    this._client = new Core.TokulyClient({
      baseUrl: DEFAULT_BASE_URL,
      catalog: catalog(),
      clientName: 'tokuly-scratch-sdk/' + Core.VERSION,
    });
    this._lastResponse = null;
    this._lastError = null;
    this._lastStatus = 0;
    this._latestMessage = null;
    this._messageCount = 0;
    this._stream = null;
    this._streamLabel = '';
  }

  TokulyScratchExtension.EXTENSION_ID = EXTENSION_ID;
  TokulyScratchExtension.DEFAULT_BASE_URL = DEFAULT_BASE_URL;

  TokulyScratchExtension.prototype.getInfo = function () {
    var Scratch = (typeof globalThis !== 'undefined' && globalThis.Scratch) || null;
    var BlockType = (Scratch && Scratch.BlockType) || {
      COMMAND: 'command',
      REPORTER: 'reporter',
      BOOLEAN: 'Boolean',
      HAT: 'hat',
    };
    var ArgumentType = (Scratch && Scratch.ArgumentType) || { STRING: 'string', NUMBER: 'number' };
    return {
      id: EXTENSION_ID,
      name: 'Tokuly',
      color1: '#4C97FF',
      color2: '#3373CC',
      menuIconURI: 'data:image/svg+xml,' + encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" width="40" height="40"><circle cx="20" cy="20" r="16" fill="#4C97FF"/><text x="20" y="27" font-size="18" text-anchor="middle" fill="white">T</text></svg>'),
      blockIconURI: 'data:image/svg+xml,' + encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" width="40" height="40"><circle cx="20" cy="20" r="16" fill="#FFFFFF"/></svg>'),
      blocks: [
        {
          opcode: 'setServer',
          blockType: BlockType.COMMAND,
          text: 'set Tokuly server to [URL]',
          arguments: { URL: { type: ArgumentType.STRING, defaultValue: DEFAULT_BASE_URL } },
        },
        {
          opcode: 'setToken',
          blockType: BlockType.COMMAND,
          text: 'set Tokuly token to [TOKEN]',
          arguments: { TOKEN: { type: ArgumentType.STRING, defaultValue: '' } },
        },
        {
          opcode: 'setClientName',
          blockType: BlockType.COMMAND,
          text: 'set Tokuly client name to [NAME]',
          arguments: { NAME: { type: ArgumentType.STRING, defaultValue: 'tokuly-scratch-sdk' } },
        },
        {
          opcode: 'setTimeout',
          blockType: BlockType.COMMAND,
          text: 'set Tokuly timeout to [SECONDS] seconds',
          arguments: { SECONDS: { type: ArgumentType.NUMBER, defaultValue: 30 } },
        },
        {
          opcode: 'callRpc',
          blockType: BlockType.REPORTER,
          text: 'call Tokuly [SERVICE] [METHOD] with [BODY]',
          arguments: {
            SERVICE: { type: ArgumentType.STRING, menu: 'service', defaultValue: 'tokuly.identity.v1.AuthService' },
            METHOD: { type: ArgumentType.STRING, defaultValue: 'GetAuthCapabilities' },
            BODY: { type: ArgumentType.STRING, defaultValue: '{}' },
          },
        },
        {
          opcode: 'lastResponse',
          blockType: BlockType.REPORTER,
          text: 'last Tokuly response',
        },
        {
          opcode: 'responseField',
          blockType: BlockType.REPORTER,
          text: 'field [PATH] of last Tokuly response',
          arguments: { PATH: { type: ArgumentType.STRING, defaultValue: 'accessToken' } },
        },
        {
          opcode: 'lastError',
          blockType: BlockType.REPORTER,
          text: 'last Tokuly error',
        },
        {
          opcode: 'lastErrorCode',
          blockType: BlockType.REPORTER,
          text: 'last Tokuly error code',
        },
        {
          opcode: 'lastErrorReason',
          blockType: BlockType.REPORTER,
          text: 'last Tokuly error reason',
        },
        {
          opcode: 'lastStatus',
          blockType: BlockType.REPORTER,
          text: 'last Tokuly HTTP status',
        },
        {
          opcode: 'hasError',
          blockType: BlockType.BOOLEAN,
          text: 'Tokuly has error?',
        },
        {
          opcode: 'startStream',
          blockType: BlockType.COMMAND,
          text: 'watch Tokuly [SERVICE] [METHOD] with [BODY]',
          arguments: {
            SERVICE: { type: ArgumentType.STRING, menu: 'service', defaultValue: 'tokuly.geo.v1.LocationService' },
            METHOD: { type: ArgumentType.STRING, defaultValue: 'WatchFriendLocations' },
            BODY: { type: ArgumentType.STRING, defaultValue: '{}' },
          },
        },
        {
          opcode: 'whenMessage',
          blockType: BlockType.HAT,
          text: 'when Tokuly message arrives',
          isEdgeActivated: false,
        },
        {
          opcode: 'latestMessage',
          blockType: BlockType.REPORTER,
          text: 'latest Tokuly message',
        },
        {
          opcode: 'messageCount',
          blockType: BlockType.REPORTER,
          text: 'Tokuly message count',
        },
        {
          opcode: 'isStreaming',
          blockType: BlockType.BOOLEAN,
          text: 'Tokuly is watching?',
        },
        {
          opcode: 'stopStream',
          blockType: BlockType.COMMAND,
          text: 'stop watching Tokuly',
        },
      ],
      menus: {
        service: { acceptReporters: true, items: serviceMenuItems() },
      },
    };
  };

  // ---- configuration blocks ----

  TokulyScratchExtension.prototype.setServer = function (args) {
    var url = String((args && args.URL) || '').trim() || DEFAULT_BASE_URL;
    this._client.baseUrl = url.replace(/\/+$/, '');
  };

  TokulyScratchExtension.prototype.setToken = function (args) {
    var token = args && args.TOKEN !== undefined ? String(args.TOKEN) : '';
    this._client.accessToken = token !== '' ? token : undefined;
  };

  TokulyScratchExtension.prototype.setClientName = function (args) {
    var name = args && args.NAME !== undefined ? String(args.NAME) : '';
    this._client.clientName = name;
  };

  TokulyScratchExtension.prototype.setTimeout = function (args) {
    var seconds = Number(args && args.SECONDS);
    if (!isFinite(seconds) || seconds < 0) seconds = 0;
    this._client.timeoutMs = seconds * 1000;
  };

  // ---- internal state helpers ----

  TokulyScratchExtension.prototype._recordSuccess = function (response, status) {
    this._lastResponse = response === undefined ? null : response;
    this._lastError = null;
    this._lastStatus = status === undefined ? 200 : status;
  };

  TokulyScratchExtension.prototype._recordError = function (error, status) {
    var Core = this._Core;
    if (error && error.tokuly === true) {
      this._lastError = error;
      this._lastStatus = error.httpStatus || status || 0;
    } else if (error instanceof Error) {
      this._lastError = new Core.TokulyError({
        code: 'unknown',
        message: error.message || String(error),
        httpStatus: status || 0,
      });
      this._lastStatus = status || 0;
    } else {
      this._lastError = new Core.TokulyError({
        code: 'unknown',
        message: String(error),
        httpStatus: status || 0,
      });
      this._lastStatus = status || 0;
    }
  };

  TokulyScratchExtension.prototype._parseBody = function (raw) {
    var text = raw === undefined || raw === null ? '{}' : String(raw);
    if (text.trim() === '') return {};
    try {
      var value = JSON.parse(text);
      if (value === null || typeof value !== 'object' || Array.isArray(value)) {
        throw new Error('request body must be a JSON object');
      }
      return value;
    } catch (e) {
      var Core = this._Core;
      throw new Core.TokulyError({
        code: 'invalid_argument',
        message: 'request body is not a JSON object: ' + (e && e.message ? e.message : e),
      });
    }
  };

  TokulyScratchExtension.prototype._fireMessageHat = function () {
    try {
      if (this._runtime && typeof this._runtime.startHats === 'function') {
        this._runtime.startHats('tokuly_whenMessage');
      }
    } catch (e) {
      // Headless runtimes (tests) may not implement hats; message state is
      // still observable through latestMessage / messageCount reporters.
    }
  };

  // ---- unary blocks ----

  TokulyScratchExtension.prototype.callRpc = async function (args) {
    var service = String((args && args.SERVICE) || '').trim();
    var method = String((args && args.METHOD) || '').trim();
    var body;
    try {
      body = this._parseBody(args && args.BODY);
    } catch (e) {
      this._recordError(e, 0);
      return '';
    }
    try {
      var response = await this._client.call(service, method, body);
      this._recordSuccess(response, 200);
      return stringify(response !== undefined ? response : {});
    } catch (e) {
      this._recordError(e, 0);
      return '';
    }
  };

  TokulyScratchExtension.prototype.lastResponse = function () {
    if (this._lastResponse === null || this._lastResponse === undefined) return '';
    return stringify(this._lastResponse);
  };

  TokulyScratchExtension.prototype.responseField = function (args) {
    if (this._lastResponse === null || this._lastResponse === undefined) return '';
    var found = lookupPath(this._lastResponse, args && args.PATH);
    return describeValue(found);
  };

  TokulyScratchExtension.prototype.lastError = function () {
    if (!this._lastError) return '';
    var code = this._lastError.code || 'unknown';
    var message = this._lastError.message || '';
    return code + (message ? ': ' + message.replace(/^\[[^\]]+\]\s*/, '') : '');
  };

  TokulyScratchExtension.prototype.lastErrorCode = function () {
    return this._lastError ? this._lastError.code || 'unknown' : '';
  };

  TokulyScratchExtension.prototype.lastErrorReason = function () {
    return this._lastError && this._lastError.reason ? this._lastError.reason : '';
  };

  TokulyScratchExtension.prototype.lastStatus = function () {
    return this._lastStatus || 0;
  };

  TokulyScratchExtension.prototype.hasError = function () {
    return this._lastError !== null;
  };

  // ---- streaming blocks ----

  TokulyScratchExtension.prototype.startStream = function (args) {
    var service = String((args && args.SERVICE) || '').trim();
    var method = String((args && args.METHOD) || '').trim();
    var body;
    try {
      body = this._parseBody(args && args.BODY);
    } catch (e) {
      this._recordError(e, 0);
      return;
    }
    this.stopStream();
    var self = this;
    this._streamLabel = service + '/' + method;
    this._stream = this._client.startStream(service, method, body, {
      onMessage: function (message) {
        self._latestMessage = message;
        self._messageCount += 1;
        self._lastStatus = 200;
        self._fireMessageHat();
      },
      onError: function (error) {
        self._recordError(error, 0);
        self._stream = null;
      },
      onEnd: function () {
        self._stream = null;
      },
    });
  };

  TokulyScratchExtension.prototype.whenMessage = function () {
    // Hat predicate: real triggering happens through startHats; returning
    // false keeps the hat purely event-driven.
    return false;
  };

  TokulyScratchExtension.prototype.latestMessage = function () {
    if (this._latestMessage === null || this._latestMessage === undefined) return '';
    return stringify(this._latestMessage);
  };

  TokulyScratchExtension.prototype.messageCount = function () {
    return this._messageCount || 0;
  };

  TokulyScratchExtension.prototype.isStreaming = function () {
    return this._stream !== null && !this._stream.isStopped();
  };

  TokulyScratchExtension.prototype.stopStream = function () {
    if (this._stream) {
      try {
        this._stream.stop();
      } catch (e) {}
      this._stream = null;
    }
  };

  var root = typeof globalThis !== 'undefined' ? globalThis : this;
  root.TokulyScratchExtension = TokulyScratchExtension;
  // Self-register when loaded as a real Scratch/TurboWarp extension.
  try {
    if (root.Scratch && root.Scratch.extensions && typeof root.Scratch.extensions.register === 'function') {
      root.Scratch.extensions.register(new TokulyScratchExtension());
    }
  } catch (e) {
    // Non-Scratch hosts (tests, bundlers) just use the exported class.
  }
})();

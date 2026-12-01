/**
 * Tokuly なでしこ SDK — なでしこ3 プラグイン (cnako / Node.js用)。
 *
 * transport本体は ../src/client.mjs (依存なし・Connect JSON-secondary)。
 * このプラグインは日本語の命令をtransportに橋渡しする薄い層である。
 * 要求・応答はprotoJSONの辞書 (lowerCamelCase) でやり取りする。
 * int64は文字列、bytesはbase64文字列、時刻はRFC3339文字列、列挙は名前文字列のまま扱う。
 */
import { TokulyClient, TokulyError } from '../src/client.mjs';
import {
  DESCRIPTOR_SHA256,
  SERVICE_COUNT,
  METHOD_COUNT,
  UNARY_COUNT,
  SERVER_STREAMING_COUNT,
  SERVICES,
  METHODS,
} from '../src/catalog.mjs';

const lastErrors = new WeakMap();

function toPlain(value) {
  // なでしこ辞書・配列はそのままJSON化できる素朴な値として扱う。
  return value === undefined ? {} : value;
}

function clientOf(value, sys) {
  if (value instanceof TokulyClient) return value;
  throw new Error('トクリュの接続相手(C)が接続で作ったものではない。先に「URL」へトクリュ接続すること。');
}

function rememberError(client, error) {
  lastErrors.set(client, error instanceof TokulyError ? error.toJSON() : {
    name: 'TokulyError',
    httpStatus: undefined,
    code: 'unknown',
    message: String(error?.message ?? error),
    details: [],
    reason: undefined,
    headers: {},
    rawBody: undefined,
    path: undefined,
  });
}

function raiseWithMemory(client, error) {
  rememberError(client, error);
  const info = lastErrors.get(client);
  const e = new Error(
    `[${info.code ?? 'unknown'}]${info.reason ? `[${info.reason}]` : ''}` +
    `${info.message ? ` ${info.message}` : ''}` +
    `${info.httpStatus !== undefined ? ` (HTTP ${info.httpStatus})` : ''}` +
    ` — 詳しくは「Cのトクリュ誤情報」で確認すること。`,
  );
  e.tokulyError = info;
  throw e;
}

function streamHandleOf(value) {
  if (value && typeof value === 'object' && value.__tokulyStream === true && value.iterator) {
    return value;
  }
  throw new Error('トクリュの受信取っ手(H)が受信開始で作ったものではない。');
}

export default {
  'meta': {
    type: 'const',
    value: {
      pluginName: 'tokuly-nadesiko',
      description: 'Tokuly API用Connect JSONクライアント (Tier 3 transport bindings)',
      pluginVersion: '0.1.0',
      nakoRuntime: ['cnako'],
      nakoVersion: '3.8.0',
    },
  },

  // @トクリュ接続
  'トクリュ接続': {
    type: 'func',
    josi: [['へ']],
    asyncFn: true,
    fn: async function (baseUrl, sys) {
      const client = new TokulyClient({ baseUrl: String(baseUrl) });
      sys.__setSysVar?.('トクリュ現接続', client);
      return client;
    },
  },

  // @トクリュ詳細接続
  'トクリュ詳細接続': {
    type: 'func',
    josi: [['で']],
    asyncFn: true,
    fn: async function (options, sys) {
      const o = toPlain(options) ?? {};
      const client = new TokulyClient({
        baseUrl: String(o.baseUrl ?? o['baseUrl']),
        accessToken: o.token ?? o.accessToken,
        timeoutMs: o.timeoutMs,
        clientPlatform: o.clientPlatform,
        headers: o.headers,
      });
      sys.__setSysVar?.('トクリュ現接続', client);
      return client;
    },
  },

  // @トクリュ認証設定
  'トクリュ認証設定': {
    type: 'func',
    josi: [['を'], ['へ']],
    fn: function (token, client, sys) {
      clientOf(client, sys).setAccessToken(token ? String(token) : undefined);
      return client;
    },
  },

  // @トクリュ呼出 (単発)
  'トクリュ呼出': {
    type: 'func',
    josi: [['を'], ['で'], ['へ']],
    asyncFn: true,
    fn: async function (servicePath, request, client, sys) {
      const c = clientOf(client, sys);
      const [service, method] = String(servicePath).split('/');
      if (!service || !method) {
        throw new Error(`呼び先は「服務/方式」の形で指定すること。例:「tokuly.identity.v1.AuthService/SignIn」 (受けた値:${servicePath})`);
      }
      try {
        const res = await c.call(service, method, toPlain(request));
        lastErrors.delete(c);
        return res;
      } catch (error) {
        raiseWithMemory(c, error);
      }
    },
  },

  // @トクリュ一括受信 (逐次を全部集める簡易版)
  'トクリュ一括受信': {
    type: 'func',
    josi: [['を'], ['で'], ['へ']],
    asyncFn: true,
    fn: async function (servicePath, request, client, sys) {
      const c = clientOf(client, sys);
      const [service, method] = String(servicePath).split('/');
      if (!service || !method) {
        throw new Error(`受信先は「服務/方式」の形で指定すること。 (受けた値:${servicePath})`);
      }
      try {
        const res = await c.collectStream(service, method, toPlain(request));
        lastErrors.delete(c);
        return res;
      } catch (error) {
        raiseWithMemory(c, error);
      }
    },
  },

  // @トクリュ受信開始 (逐次・少しずつ受ける)
  'トクリュ受信開始': {
    type: 'func',
    josi: [['を'], ['で'], ['へ']],
    asyncFn: true,
    fn: async function (servicePath, request, client, sys) {
      const c = clientOf(client, sys);
      const [service, method] = String(servicePath).split('/');
      if (!service || !method) {
        throw new Error(`受信先は「服務/方式」の形で指定すること。 (受けた値:${servicePath})`);
      }
      const iterator = c.callStream(service, method, toPlain(request))[Symbol.asyncIterator]();
      return { __tokulyStream: true, client: c, path: String(servicePath), iterator, finished: false };
    },
  },

  // @トクリュ次受信 (終わりは「終端」という文字で返す)
  'トクリュ次受信': {
    type: 'func',
    josi: [['から']],
    asyncFn: true,
    fn: async function (handle, sys) {
      const h = streamHandleOf(handle);
      if (h.finished) return '終端';
      try {
        const { done, value } = await h.iterator.next();
        if (done) {
          h.finished = true;
          lastErrors.delete(h.client);
          return '終端';
        }
        return value;
      } catch (error) {
        h.finished = true;
        raiseWithMemory(h.client, error);
      }
    },
  },

  // @トクリュ受信終了
  'トクリュ受信終了': {
    type: 'func',
    josi: [['の']],
    asyncFn: true,
    fn: async function (handle, sys) {
      const h = streamHandleOf(handle);
      try {
        await h.iterator.return?.();
      } catch {
        /* 閉じるときの誤りは呑む */
      }
      h.finished = true;
      return true;
    },
  },

  // @トクリュ誤情報
  'トクリュ誤情報': {
    type: 'func',
    josi: [['の']],
    fn: function (client, sys) {
      const c = clientOf(client, sys);
      return lastErrors.get(c) ?? {};
    },
  },

  // @トクリュ対応版
  'トクリュ対応版': {
    type: 'func',
    josi: [],
    fn: function (sys) {
      return {
        descriptorSha256: DESCRIPTOR_SHA256,
        serviceCount: SERVICE_COUNT,
        methodCount: METHOD_COUNT,
        unaryCount: UNARY_COUNT,
        serverStreamingCount: SERVER_STREAMING_COUNT,
      };
    },
  },

  // @トクリュ服務一覧
  'トクリュ服務一覧': {
    type: 'func',
    josi: [],
    fn: function (sys) {
      return SERVICES.map((s) => s.name);
    },
  },

  // @トクリュ方式一覧
  'トクリュ方式一覧': {
    type: 'func',
    josi: [['の']],
    fn: function (serviceName, sys) {
      const prefix = `${String(serviceName)}/`;
      const out = [];
      for (const [key, entry] of Object.entries(METHODS)) {
        if (key.startsWith(prefix)) {
          out.push({
            name: entry.name,
            camelName: entry.camelName,
            path: entry.path,
            kind: entry.kind,
            requestType: entry.requestType,
            responseType: entry.responseType,
          });
        }
      }
      if (out.length === 0) throw new Error(`知らない服務名: ${serviceName}`);
      return out;
    },
  },
};

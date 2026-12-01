export const CLIENT_HEADER = "x-tokuly-client";
export const CLIENT_VALUE = "tokuly-mobile-exact/0.1.0";
export const ERROR_HEADER = "x-tokuly-error";
export const HANDOFF_VERIFIER_HEADER = "x-tokuly-handoff-verifier";
export const APP_VERSION = "0.1.0";
export const DEFAULT_LOCALE = "ja";

export type NormalizeServerResult = { ok: true; url: string } | { ok: false; reason: string };

const LOOPBACK_HOST_RE = /^(localhost|127\.0\.0\.1|\[::1\])(?::\d{1,5})?(?:\/.*)?$/i;

/** Normalizes a user-provided Tokuly server URL into an http(s) base without trailing slash. */
export function normalizeServerUrl(input: string): NormalizeServerResult {
  const trimmed = input.trim();
  if (!trimmed) {
    return { ok: false, reason: "サーバーURLを入力してください。" };
  }
  const hasScheme = /^[a-zA-Z][a-zA-Z0-9+.-]*:\/\//.test(trimmed);
  const withScheme = hasScheme
    ? trimmed
    : `${LOOPBACK_HOST_RE.test(trimmed) ? "http" : "https"}://${trimmed}`;

  let parsed: URL;
  try {
    parsed = new URL(withScheme);
  } catch {
    return { ok: false, reason: "有効なURL形式で入力してください。" };
  }

  if (parsed.protocol !== "http:" && parsed.protocol !== "https:") {
    return { ok: false, reason: "http または https のURLを指定してください。" };
  }
  if (parsed.username || parsed.password) {
    return { ok: false, reason: "URLにユーザー名やパスワードを含めることはできません。" };
  }
  if (!parsed.hostname) {
    return { ok: false, reason: "ホスト名を含む有効なURLを入力してください。" };
  }

  const pathname = parsed.pathname.replace(/\/+$/, "");
  return { ok: true, url: `${parsed.origin}${pathname}` };
}

/** Converts an HTTP(S) server base URL and path into a WS(S) endpoint URL. */
export function wsUrlFor(httpBaseUrl: string, endpointPath = "/ws"): string {
  const base = httpBaseUrl.replace(/\/+$/, "");
  const cleanPath = endpointPath.startsWith("/") ? endpointPath : `/${endpointPath}`;
  return base.replace(/^http/, "ws") + cleanPath;
}

/** Resolves a server-returned realtime endpoint (absolute ws(s) or relative path) against baseUrl. */
export function resolveRealtimeUrl(httpBaseUrl: string, candidate: string): string {
  const trimmed = candidate.trim();
  if (!trimmed) return wsUrlFor(httpBaseUrl, "/ws");
  if (/^wss?:\/\//i.test(trimmed)) return trimmed;
  if (/^https?:\/\//i.test(trimmed)) return trimmed.replace(/^http/, "ws");
  return wsUrlFor(httpBaseUrl, trimmed);
}

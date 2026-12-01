import type { NativeModule, Storage, Store } from "../../../app.contract.d.ts";
import { AuthService } from "../../../gen/tokuly/identity/v1/identity_pb.ts";
import { HANDOFF_VERIFIER_HEADER, normalizeServerUrl } from "../config.ts";
import { isBakeError, RpcError, toUserErrorMessage } from "../errors.ts";
import {
  type AuthContext,
  activeAuthContext,
  callAuthedUnary,
  formatRelativeDate,
  timestampToEpochMs,
} from "../feature-helpers.ts";
import { registerForget } from "../lifecycle.ts";
import { nativeBridgeStatus, verifyHandoffTargetUrl } from "../native.ts";

export interface WebPresetItem {
  key: string;
  title: string;
  subtitle: string;
  path: string;
  minorAllowed: boolean;
  disabled: boolean;
  guardReason: string;
}

export interface WebAuditEntry {
  id: string;
  kind: string;
  kindLabel: string;
  target: string;
  detail: string;
  ok: boolean;
  atMs: number;
  atLabel: string;
}

export interface WebPreparedSession {
  ok: boolean;
  path: string;
  targetUrl: string;
  handoffUrl: string;
  serverOrigin: string;
  verifierHeaderName: string;
  verifierPreview: string;
  mode: string;
  modeLabel: string;
  expiresAtMs: number;
  expiresAtLabel: string;
  createdAtMs: number;
  createdAtLabel: string;
  error: string;
}

export interface WebHandoffState {
  serverUrl: string;
  serverOrigin: string;
  originValid: boolean;
  originMessage: string;
  isMinor: boolean;
  bridgePhase: string;
  bridgeModulesLoaded: boolean;
  webDataModuleName: string;
  webDataClearSupported: boolean;
  webDataStatusLabel: string;
  lastClearedAtMs: number;
  lastClearedAtLabel: string;
  clearCount: number;
  presets: WebPresetItem[];
  hasPrepared: boolean;
  prepared: WebPreparedSession;
  auditEntries: WebAuditEntry[];
  error: string;
}

export interface WebOriginCheckResult {
  ok: boolean;
  normalizedUrl: string;
  targetPath: string;
  serverOrigin: string;
  minorBlocked: boolean;
  reason: string;
}

export interface WebClearDataResult {
  ok: boolean;
  clearedAtMs: number;
  clearedAtLabel: string;
  clearCount: number;
  bridgePhase: string;
  nativeCleared: boolean;
  message: string;
  error: string;
}

export interface WebDeepLinkResult {
  ok: boolean;
  inputUrl: string;
  normalizedPath: string;
  routePath: string;
  handoffPath: string;
  kind: string;
  kindLabel: string;
  targetOrigin: string;
  sameOrigin: boolean;
  opensWebHandoff: boolean;
  blockedByMinor: boolean;
  error: string;
}

export interface WebRuntimeSnapshot {
  accountKey: string;
  hasPrepared: boolean;
  preparedPath: string;
  preparedHandoffUrl: string;
  clearCount: number;
  lastClearedAtMs: number;
  auditCount: number;
}

const MAX_AUDIT_ENTRIES = 20;
const EXPLICIT_SCHEME_NO_SLASHES_RE = /^[a-zA-Z][a-zA-Z0-9+.-]*:(?!\/\/)/;

function hasControlChar(value: string): boolean {
  for (let i = 0; i < value.length; i += 1) {
    const code = value.charCodeAt(i);
    if (code <= 0x1f || code === 0x7f) {
      return true;
    }
  }
  return false;
}

const WEB_ERROR_MESSAGES_JA: Record<string, string> = {
  INVALID_VERIFIER: "検証コードの形式が正しくありません。やり直してください。",
  INVALID_PATH: "指定されたWebパスは引き継ぎに対応していません。",
  NOT_AVAILABLE: "このセッションからはWeb引き継ぎを利用できません。",
  RATE_LIMITED: "リクエストが多すぎます。しばらくしてからやり直してください。",
  UNAUTHENTICATED: "セッションの有効期限が切れました。再ログインしてください。",
};

const WEB_ONLY_PREFIXES = new Set([
  "activity",
  "admin",
  "announcements",
  "bookmarks",
  "circles",
  "clip",
  "developers",
  "party",
  "recap",
  "studio",
]);

const MINOR_BLOCKED_WEB_PATH_RE =
  /^\/(?:me\/)?wallet(?:\/|$)|^\/(?:payouts|earnings|billing|admin)(?:\/|$)|^\/settings\/billing(?:\/|$)/i;

const SHA256_K = new Uint32Array([
  0x428a2f98, 0x71374491, 0xb5c0fbcf, 0xe9b5dba5, 0x3956c25b, 0x59f111f1, 0x923f82a4, 0xab1c5ed5,
  0xd807aa98, 0x12835b01, 0x243185be, 0x550c7dc3, 0x72be5d74, 0x80deb1fe, 0x9bdc06a7, 0xc19bf174,
  0xe49b69c1, 0xefbe4786, 0x0fc19dc6, 0x240ca1cc, 0x2de92c6f, 0x4a7484aa, 0x5cb0a9dc, 0x76f988da,
  0x983e5152, 0xa831c66d, 0xb00327c8, 0xbf597fc7, 0xc6e00bf3, 0xd5a79147, 0x06ca6351, 0x14292967,
  0x27b70a85, 0x2e1b2138, 0x4d2c6dfc, 0x53380d13, 0x650a7354, 0x766a0abb, 0x81c2c92e, 0x92722c85,
  0xa2bfe8a1, 0xa81a664b, 0xc24b8b70, 0xc76c51a3, 0xd192e819, 0xd6990624, 0xf40e3585, 0x106aa070,
  0x19a4c116, 0x1e376c08, 0x2748774c, 0x34b0bcb5, 0x391c0cb3, 0x4ed8aa4a, 0x5b9cca4f, 0x682e6ff3,
  0x748f82ee, 0x78a5636f, 0x84c87814, 0x8cc70208, 0x90befffa, 0xa4506ceb, 0xbef9a3f7, 0xc67178f2,
]);

interface WebRuntimeState {
  accountKey: string;
  prepared: WebPreparedSession | null;
  lastClearedAtMs: number;
  clearCount: number;
  auditSeq: number;
  auditEntries: WebAuditEntry[];
}

const runtimeState: WebRuntimeState = {
  accountKey: "",
  prepared: null,
  lastClearedAtMs: 0,
  clearCount: 0,
  auditSeq: 0,
  auditEntries: [],
};

function resetWebRuntimeState(): void {
  runtimeState.accountKey = "";
  runtimeState.prepared = null;
  runtimeState.lastClearedAtMs = 0;
  runtimeState.clearCount = 0;
  runtimeState.auditSeq = 0;
  runtimeState.auditEntries = [];
}

registerForget("web", () => {
  resetWebRuntimeState();
});

export function getWebRuntimeSnapshotForTests(): WebRuntimeSnapshot {
  return {
    accountKey: runtimeState.accountKey,
    hasPrepared: runtimeState.prepared !== null,
    preparedPath: runtimeState.prepared?.path ?? "",
    preparedHandoffUrl: runtimeState.prepared?.handoffUrl ?? "",
    clearCount: runtimeState.clearCount,
    lastClearedAtMs: runtimeState.lastClearedAtMs,
    auditCount: runtimeState.auditEntries.length,
  };
}

function emptyPreparedSession(error = ""): WebPreparedSession {
  return {
    ok: false,
    path: "",
    targetUrl: "",
    handoffUrl: "",
    serverOrigin: "",
    verifierHeaderName: HANDOFF_VERIFIER_HEADER,
    verifierPreview: "",
    mode: "",
    modeLabel: "",
    expiresAtMs: 0,
    expiresAtLabel: "",
    createdAtMs: 0,
    createdAtLabel: "",
    error,
  };
}

function safeAuthContext(store: Store): AuthContext | null {
  try {
    return activeAuthContext(store);
  } catch (error) {
    if (isBakeError(error)) throw error;
    return null;
  }
}

function accountKeyForContext(ctx: AuthContext | null): string {
  if (!ctx) return "";
  return `${ctx.serverUrl}:${ctx.accountId}:${ctx.authGen}`;
}

function syncRuntimeAccount(ctx: AuthContext | null): string {
  const nextKey = accountKeyForContext(ctx);
  if (runtimeState.accountKey !== nextKey) {
    resetWebRuntimeState();
    runtimeState.accountKey = nextKey;
  }
  return nextKey;
}

function recordAudit(
  kind: "handoff" | "clear" | "link" | "rejected",
  target: string,
  detail: string,
  ok: boolean,
  nowMs: number,
): void {
  runtimeState.auditSeq += 1;
  const safeMs = Number.isFinite(nowMs) && nowMs > 0 ? Math.trunc(nowMs) : 0;
  const kindLabel =
    kind === "handoff"
      ? "引き継ぎ準備"
      : kind === "clear"
        ? "Webデータ消去"
        : kind === "link"
          ? "リンク解決"
          : "セキュリティブロック";
  const entry: WebAuditEntry = {
    id: `web_audit_${runtimeState.auditSeq}`,
    kind,
    kindLabel,
    target,
    detail,
    ok,
    atMs: safeMs,
    atLabel: formatRelativeDate(safeMs),
  };
  runtimeState.auditEntries = [entry, ...runtimeState.auditEntries].slice(0, MAX_AUDIT_ENTRIES);
}

function bytesToHex(bytes: Uint8Array): string {
  let out = "";
  for (const byte of bytes) {
    out += byte.toString(16).padStart(2, "0");
  }
  return out;
}

function generateVerifier(): string {
  const bytes = new Uint8Array(32);
  if (typeof globalThis.crypto?.getRandomValues === "function") {
    globalThis.crypto.getRandomValues(bytes);
  } else {
    for (let i = 0; i < bytes.length; i += 1) {
      bytes[i] = Math.floor(Math.random() * 256);
    }
  }
  return bytesToHex(bytes);
}

/** Computes RFC 6234 SHA-256 hex digest portably without Node/Buffer or secure-context assumptions. */
export function sha256HexPortable(input: string): string {
  const utf8 = new TextEncoder().encode(input);
  const bitLen = utf8.length * 8;
  const paddedLen = Math.ceil((utf8.length + 9) / 64) * 64;
  const padded = new Uint8Array(paddedLen);
  padded.set(utf8);
  padded[utf8.length] = 0x80;
  const view = new DataView(padded.buffer);
  const hi = Math.floor(bitLen / 0x1_0000_0000);
  const lo = bitLen >>> 0;
  view.setUint32(paddedLen - 8, hi, false);
  view.setUint32(paddedLen - 4, lo, false);

  const h = new Uint32Array([
    0x6a09e667, 0xbb67ae85, 0x3c6ef372, 0xa54ff53a, 0x510e527f, 0x9b05688c, 0x1f83d9ab, 0x5be0cd19,
  ]);
  const w = new Uint32Array(64);
  const rotr = (v: number, n: number) => (v >>> n) | (v << (32 - n));

  for (let offset = 0; offset < paddedLen; offset += 64) {
    for (let i = 0; i < 16; i += 1) {
      w[i] = view.getUint32(offset + i * 4, false);
    }
    for (let i = 16; i < 64; i += 1) {
      const s0 = rotr(w[i - 15]!, 7) ^ rotr(w[i - 15]!, 18) ^ (w[i - 15]! >>> 3);
      const s1 = rotr(w[i - 2]!, 17) ^ rotr(w[i - 2]!, 19) ^ (w[i - 2]! >>> 10);
      w[i] = (w[i - 16]! + s0 + w[i - 7]! + s1) >>> 0;
    }

    let a = h[0]!;
    let b = h[1]!;
    let c = h[2]!;
    let d = h[3]!;
    let e = h[4]!;
    let f = h[5]!;
    let g = h[6]!;
    let hh = h[7]!;

    for (let i = 0; i < 64; i += 1) {
      const s1 = rotr(e, 6) ^ rotr(e, 11) ^ rotr(e, 25);
      const ch = (e & f) ^ (~e & g);
      const temp1 = (hh + s1 + ch + SHA256_K[i]! + w[i]!) >>> 0;
      const s0 = rotr(a, 2) ^ rotr(a, 13) ^ rotr(a, 22);
      const maj = (a & b) ^ (a & c) ^ (b & c);
      const temp2 = (s0 + maj) >>> 0;
      hh = g;
      g = f;
      f = e;
      e = (d + temp1) >>> 0;
      d = c;
      c = b;
      b = a;
      a = (temp1 + temp2) >>> 0;
    }

    h[0] = (h[0]! + a) >>> 0;
    h[1] = (h[1]! + b) >>> 0;
    h[2] = (h[2]! + c) >>> 0;
    h[3] = (h[3]! + d) >>> 0;
    h[4] = (h[4]! + e) >>> 0;
    h[5] = (h[5]! + f) >>> 0;
    h[6] = (h[6]! + g) >>> 0;
    h[7] = (h[7]! + hh) >>> 0;
  }

  let hex = "";
  for (const word of h) {
    hex += word.toString(16).padStart(8, "0");
  }
  return hex;
}

function toWebErrorMessage(error: unknown): string {
  if (error instanceof RpcError && error.tokulyCode) {
    const mapped = WEB_ERROR_MESSAGES_JA[error.tokulyCode];
    if (mapped) return mapped;
  }
  return toUserErrorMessage(error);
}

function isOptionalEndpointMissing(error: unknown): boolean {
  return (
    error instanceof RpcError &&
    !error.tokulyCode &&
    (error.code === "not_found" || error.code === "unimplemented" || error.status === 404)
  );
}

function resolveActiveServerInfo(
  ctx: AuthContext | null,
  serverUrlArg: string,
): { ok: true; url: string; origin: string } | { ok: false; reason: string } {
  const raw = ctx?.serverUrl || serverUrlArg || "";
  const normalized = normalizeServerUrl(raw);
  if (!normalized.ok) {
    return { ok: false, reason: normalized.reason };
  }
  try {
    const parsed = new URL(normalized.url);
    return { ok: true, url: normalized.url, origin: parsed.origin };
  } catch {
    return { ok: false, reason: "サーバーURLが有効ではありません。" };
  }
}

function extractRawPathPart(trimmed: string): string {
  const withoutQueryHash = trimmed.split(/[?#]/)[0] ?? "";
  if (/^https?:\/\//i.test(withoutQueryHash)) {
    const afterScheme = withoutQueryHash.replace(/^https?:\/\//i, "");
    const slashIdx = afterScheme.indexOf("/");
    return slashIdx < 0 ? "/" : afterScheme.slice(slashIdx);
  }
  if (/^tokuly:\/\//i.test(withoutQueryHash)) {
    const afterScheme = withoutQueryHash.slice("tokuly://".length).replace(/^\/+/, "");
    return `/${afterScheme}`;
  }
  return withoutQueryHash;
}

function hasPathTraversal(pathname: string): boolean {
  if (pathname.includes("\\")) return true;
  let decoded = pathname;
  try {
    decoded = decodeURIComponent(pathname);
  } catch {
    return true;
  }
  if (decoded.includes("\\") || hasControlChar(decoded)) {
    return true;
  }
  const segments = pathname.split("/");
  const decodedSegments = decoded.split("/");
  return (
    segments.some((seg) => seg === "." || seg === "..") ||
    decodedSegments.some((seg) => seg === "." || seg === "..")
  );
}

function isMinorBlockedWebPath(pathname: string): boolean {
  return MINOR_BLOCKED_WEB_PATH_RE.test(pathname);
}

function validateSameOriginHandoffTarget(
  activeServerUrl: string,
  candidateUrl: string,
  isMinor: boolean,
): WebOriginCheckResult {
  const server = normalizeServerUrl(activeServerUrl);
  if (!server.ok) {
    return {
      ok: false,
      normalizedUrl: "",
      targetPath: "",
      serverOrigin: "",
      minorBlocked: false,
      reason: "サーバーURLが未設定です。",
    };
  }

  let serverOrigin = "";
  try {
    serverOrigin = new URL(server.url).origin;
  } catch {
    return {
      ok: false,
      normalizedUrl: "",
      targetPath: "",
      serverOrigin: "",
      minorBlocked: false,
      reason: "サーバーURLが有効ではありません。",
    };
  }

  const trimmed = candidateUrl.trim();
  if (!trimmed) {
    return {
      ok: false,
      normalizedUrl: "",
      targetPath: "",
      serverOrigin,
      minorBlocked: false,
      reason: "遷移先のパスまたはURLを入力してください。",
    };
  }
  if (
    hasControlChar(trimmed) ||
    trimmed.startsWith("//") ||
    trimmed.includes("\\") ||
    EXPLICIT_SCHEME_NO_SLASHES_RE.test(trimmed) ||
    hasPathTraversal(extractRawPathPart(trimmed))
  ) {
    return {
      ok: false,
      normalizedUrl: "",
      targetPath: "",
      serverOrigin,
      minorBlocked: false,
      reason: "不正な形式または許可されていないスキームのURLです。",
    };
  }

  const checked = verifyHandoffTargetUrl(server.url, trimmed);
  if (!checked.ok) {
    return {
      ok: false,
      normalizedUrl: "",
      targetPath: "",
      serverOrigin,
      minorBlocked: false,
      reason: checked.reason,
    };
  }

  let parsed: URL;
  try {
    parsed = new URL(checked.url);
  } catch {
    return {
      ok: false,
      normalizedUrl: "",
      targetPath: "",
      serverOrigin,
      minorBlocked: false,
      reason: "有効なURLではありません。",
    };
  }

  if (parsed.username || parsed.password) {
    return {
      ok: false,
      normalizedUrl: "",
      targetPath: "",
      serverOrigin,
      minorBlocked: false,
      reason: "URLに認証情報を含めることはできません。",
    };
  }
  if (parsed.origin !== serverOrigin) {
    return {
      ok: false,
      normalizedUrl: "",
      targetPath: "",
      serverOrigin,
      minorBlocked: false,
      reason: "別オリジンへの引き継ぎは許可されていません。",
    };
  }
  if (hasPathTraversal(parsed.pathname)) {
    return {
      ok: false,
      normalizedUrl: "",
      targetPath: "",
      serverOrigin,
      minorBlocked: false,
      reason: "不正なパスセグメントが含まれています。",
    };
  }

  const targetPath = `${parsed.pathname}${parsed.search}${parsed.hash}` || "/";
  if (isMinor && isMinorBlockedWebPath(parsed.pathname)) {
    return {
      ok: false,
      normalizedUrl: checked.url,
      targetPath,
      serverOrigin,
      minorBlocked: true,
      reason: "18歳未満のアカウントではウォレット・収益関連のWeb画面は開けません。",
    };
  }

  return {
    ok: true,
    normalizedUrl: checked.url,
    targetPath,
    serverOrigin,
    minorBlocked: false,
    reason: "",
  };
}

function buildPresets(isMinor: boolean): WebPresetItem[] {
  return [
    {
      key: "settings",
      title: "アカウント設定",
      subtitle: "Web上のアカウント・連携設定",
      path: "/settings",
      minorAllowed: true,
      disabled: false,
      guardReason: "",
    },
    {
      key: "notifications",
      title: "通知ダッシュボード",
      subtitle: "Web通知履歴とフィルター",
      path: "/notifications",
      minorAllowed: true,
      disabled: false,
      guardReason: "",
    },
    {
      key: "studio",
      title: "クリエイタースタジオ",
      subtitle: "動画・配信のWeb管理ツール",
      path: "/studio",
      minorAllowed: true,
      disabled: false,
      guardReason: "",
    },
    {
      key: "wallet",
      title: "ウォレット・収益管理",
      subtitle: "コイン・支払い・収益レポート",
      path: "/wallet",
      minorAllowed: false,
      disabled: isMinor,
      guardReason: isMinor ? "18歳未満のアカウントでは利用できません。" : "",
    },
  ];
}

function normalizeRoutePath(pathname: string): string {
  if (pathname === "/") return "/";
  return pathname.replace(/\/+$/, "") || "/";
}

function cleanSegment(raw: string): string {
  try {
    return decodeURIComponent(raw).trim();
  } catch {
    return raw.trim();
  }
}

interface InternalRouteMatch {
  routePath: string;
  handoffPath: string;
  kind: string;
  kindLabel: string;
  opensWebHandoff: boolean;
  minorBlocked: boolean;
}

function mapInternalPath(
  pathname: string,
  search: string,
  hash: string,
  isMinor: boolean,
): InternalRouteMatch | null {
  const norm = normalizeRoutePath(pathname);
  const fullSuffix = `${search}${hash}`;
  const wrap = (
    routePath: string,
    kind: string,
    kindLabel: string,
    options: { opensWebHandoff?: boolean; handoffPath?: string; minorBlocked?: boolean } = {},
  ): InternalRouteMatch => ({
    routePath: options.opensWebHandoff ? routePath : `${routePath}${fullSuffix}`,
    handoffPath: options.handoffPath ?? (options.opensWebHandoff ? `${norm}${fullSuffix}` : ""),
    kind,
    kindLabel,
    opensWebHandoff: Boolean(options.opensWebHandoff),
    minorBlocked: Boolean(options.minorBlocked),
  });

  if (norm === "/" || norm === "/map") return wrap("/", "map", "マップ");
  if (norm === "/map/layers") return wrap("/map/layers", "map_layers", "マップレイヤー");
  if (norm === "/map/gatherings") return wrap("/map/gatherings", "map_gatherings", "集合");
  if (norm === "/map/trips") return wrap("/map/trips", "map_trips", "おでかけ");
  if (norm === "/map/sos") return wrap("/map/sos", "map_sos", "SOS");
  if (norm === "/map/bump") return wrap("/map/bump", "map_bump", "Bump");
  let m = /^\/map\/gatherings\/([^/]+)$/.exec(norm);
  if (m) return wrap(`/map/gatherings/${m[1]!}`, "map_gathering", "集合詳細");
  m = /^\/map\/trips\/([^/]+)$/.exec(norm);
  if (m) return wrap(`/map/trips/${m[1]!}`, "map_trip", "おでかけ詳細");

  if (norm === "/open") return wrap("/open", "open", "リンクを開く");
  if (norm === "/feed") return wrap("/feed", "feed", "フィード");

  if (norm === "/notes") return wrap("/notes", "notes", "ノート一覧");
  if (norm === "/notes/new") return wrap("/notes/new", "note_new", "ノート作成");
  if (norm === "/notes/lists" || norm === "/notelists")
    return wrap("/notelists", "notelists", "ノートリスト");
  m = /^\/(?:notes\/lists|notelists)\/([^/]+)$/.exec(norm);
  if (m) return wrap(`/notelists/${m[1]!}`, "notelist", "ノートリスト詳細");
  m = /^\/notes\/([^/]+)$/.exec(norm);
  if (m && m[1] !== "channels" && m[1] !== "antennas" && m[1] !== "lists") {
    return wrap(`/notes/${m[1]!}`, "note", "ノート");
  }

  if (norm === "/stories") return wrap("/stories", "stories", "ストーリー");
  if (norm === "/stories/new") return wrap("/stories/new", "story_new", "ストーリー作成");
  m = /^\/stories\/([^/]+)$/.exec(norm);
  if (m) return wrap(`/stories/${m[1]!}`, "story", "ストーリー詳細");

  if (norm === "/shorts") return wrap("/shorts", "shorts", "ショート");
  if (norm === "/shorts/new") return wrap("/shorts/new", "short_new", "ショート投稿");
  m = /^\/shorts\/([^/]+)$/.exec(norm);
  if (m) return wrap(`/shorts/${m[1]!}`, "short", "ショート詳細");

  if (norm === "/video" || norm === "/watch") return wrap("/video", "video", "ビデオ");
  if (norm === "/video/new" || norm === "/studio/upload")
    return wrap("/video/new", "video_new", "動画アップロード");
  m = /^\/video\/parties\/([^/]+)$/.exec(norm);
  if (m) return wrap(`/video/parties/${m[1]!}`, "video_party", "ウォッチパーティ");
  m = /^\/(?:video|watch)\/([^/]+)$/.exec(norm);
  if (m) return wrap(`/video/${m[1]!}`, "video_detail", "動画");

  if (norm === "/clips") return wrap("/clips", "clips", "クリップ");
  m = /^\/clips\/([^/]+)$/.exec(norm);
  if (m) return wrap(`/clips/${m[1]!}`, "clip", "クリップ詳細");

  if (norm === "/channels" || norm === "/c") return wrap("/channels", "channels", "チャンネル");
  m = /^\/(?:channels|c)\/([^/]+)$/.exec(norm);
  if (m) return wrap(`/channels/${m[1]!}`, "channel", "チャンネル詳細");

  if (norm === "/live") return wrap("/live", "live", "ライブ一覧");
  if (norm === "/live/go" || norm === "/studio/live/new")
    return wrap("/live/go", "live_go", "配信開始");
  m = /^\/live\/([^/]+)$/.exec(norm);
  if (m) return wrap(`/live/${m[1]!}`, "live_room", "ライブ配信");

  if (norm === "/news") return wrap("/news", "news", "ニュース");
  m = /^\/news\/(?:articles\/)?([^/]+)$/.exec(norm);
  if (m) return wrap(`/news/${m[1]!}`, "news_detail", "ニュース記事");

  if (norm === "/search") return wrap("/search", "search", "検索");
  if (norm === "/search/trends") return wrap("/search/trends", "search_trends", "トレンド");

  m = /^\/engagement\/comments\/([^/]+)$/.exec(norm);
  if (m) return wrap(`/engagement/comments/${m[1]!}`, "comments", "コメント");
  m = /^\/engagement\/([^/]+)\/([^/]+)$/.exec(norm);
  if (m) return wrap(`/engagement/${m[1]!}/${m[2]!}`, "engagement", "エンゲージメント");

  if (norm === "/chat") return wrap("/chat", "chat", "チャット");
  if (norm === "/chat/new") return wrap("/chat/new", "chat_new", "新しいチャット");
  m = /^\/chat\/([^/]+)\/info$/.exec(norm);
  if (m) return wrap(`/chat/${m[1]!}/info`, "chat_info", "チャット情報");
  m = /^\/chat\/([^/]+)\/media$/.exec(norm);
  if (m) return wrap(`/chat/${m[1]!}/media`, "chat_media", "共有メディア");
  m = /^\/chat\/([^/]+)$/.exec(norm);
  if (m) return wrap(`/chat/${m[1]!}`, "chat_room", "チャットルーム");

  if (norm === "/calls") return wrap("/calls", "calls", "通話履歴");
  m = /^\/calls\/active\/([^/]+)$/.exec(norm);
  if (m) return wrap(`/calls/active/${m[1]!}`, "call_active", "通話中");
  m = /^\/calls\/([^/]+)$/.exec(norm);
  if (m) return wrap(`/calls/${m[1]!}`, "call_detail", "通話詳細");

  if (norm === "/spaces") return wrap("/spaces", "spaces", "スペース");
  if (norm === "/spaces/new") return wrap("/spaces/new", "space_new", "スペース作成");
  m = /^\/(?:spaces\/hangouts|hangouts|spaces)\/([^/]+)$/.exec(norm);
  if (m) return wrap(`/spaces/${m[1]!}`, "space", "スペース詳細");

  if (norm === "/ask") return wrap("/ask", "ask", "質問箱");
  if (norm === "/ask/new") return wrap("/ask/new", "ask_new", "質問を作成");
  if (norm === "/ask/inbox") return wrap("/ask/inbox", "ask_inbox", "受信質問");
  m = /^\/ask\/(?:q\/)?([^/]+)$/.exec(norm);
  if (m) return wrap(`/ask/${m[1]!}`, "ask_detail", "質問詳細");

  if (norm === "/friends") return wrap("/friends", "friends", "ともだち");
  if (norm === "/friends/requests")
    return wrap("/friends/requests", "friends_requests", "ともだちリクエスト");
  if (norm === "/friends/add" || /^\/invite\/([^/]+)$/.test(norm))
    return wrap("/friends/add", "friends_add", "ともだち追加");
  if (norm === "/friends/suggestions")
    return wrap("/friends/suggestions", "friends_suggestions", "おすすめ");
  if (norm === "/friends/qr") return wrap("/friends/qr", "friends_qr", "QRコード");

  if (norm === "/profile/edit") return wrap("/profile/edit", "profile_edit", "プロフィール編集");
  if (norm === "/profile/book") return wrap("/profile/book", "profile_book", "プロフィールブック");
  if (norm === "/follows") return wrap("/follows", "follows", "フォロー・フォロワー");

  m = /^\/u\/([^/]+)\/friends$/.exec(norm);
  if (m)
    return wrap(
      `/u/${cleanSegment(m[1]!).replace(/^@+/, "")}/friends`,
      "user_friends",
      "ともだち一覧",
    );
  m = /^\/u\/([^/]+)\/media$/.exec(norm);
  if (m)
    return wrap(
      `/u/${cleanSegment(m[1]!).replace(/^@+/, "")}/media`,
      "user_media",
      "ユーザーメディア",
    );
  m = /^\/(?:u\/|@)([^/]+)$/.exec(norm);
  if (m) return wrap(`/u/${cleanSegment(m[1]!).replace(/^@+/, "")}`, "profile", "プロフィール");

  if (norm === "/community" || norm === "/communities")
    return wrap("/community", "community", "コミュニティ");
  if (norm === "/community/new") return wrap("/community/new", "community_new", "コミュニティ作成");
  m = /^\/community\/([^/]+)\/mod$/.exec(norm);
  if (m) return wrap(`/community/${m[1]!}/mod`, "community_mod", "モデレーション");
  m = /^\/(?:community|communities|g)\/([^/]+)$/.exec(norm);
  if (m) return wrap(`/community/${m[1]!}`, "community_detail", "コミュニティ詳細");

  if (norm === "/federation") return wrap("/federation", "federation", "連合");
  if (norm === "/federation/relays")
    return wrap("/federation/relays", "federation_relays", "リレー");
  if (norm === "/federation/domain")
    return wrap("/federation/domain", "federation_domain", "ドメインルール");

  if (norm === "/emoji") return wrap("/emoji", "emoji", "絵文字");
  if (norm === "/emoji/new") return wrap("/emoji/new", "emoji_new", "絵文字提案");
  if (norm === "/emoji/packs") return wrap("/emoji/packs", "emoji_packs", "絵文字パック");
  m = /^\/emoji\/([^/]+)$/.exec(norm);
  if (m) return wrap(`/emoji/${m[1]!}`, "emoji_detail", "絵文字詳細");

  if (norm === "/places") return wrap("/places", "places", "プレイス");
  if (norm === "/places/new") return wrap("/places/new", "place_new", "プレイス登録");
  if (norm === "/places/nearby") return wrap("/places/nearby", "places_nearby", "近くのプレイス");
  m = /^\/places\/([^/]+)$/.exec(norm);
  if (m) return wrap(`/places/${m[1]!}`, "place_detail", "プレイス詳細");

  if (norm === "/footprints") return wrap("/footprints", "footprints", "あしあと");
  if (norm === "/footprints/fog") return wrap("/footprints/fog", "footprints_fog", "フォグマップ");
  if (norm === "/footprints/heatmap")
    return wrap("/footprints/heatmap", "footprints_heatmap", "ヒートマップ");
  m = /^\/footprints\/([^/]+)$/.exec(norm);
  if (m) return wrap(`/footprints/${m[1]!}`, "footprint_detail", "あしあと詳細");

  if (norm === "/plans") return wrap("/plans", "plans", "プラン");
  if (norm === "/plans/new") return wrap("/plans/new", "plan_new", "プラン作成");
  if (norm === "/plans/free") return wrap("/plans/free", "plans_free", "空き時間ボード");
  m = /^\/plans\/([^/]+)$/.exec(norm);
  if (m) return wrap(`/plans/${m[1]!}`, "plan_detail", "プラン詳細");

  if (norm === "/quest") return wrap("/quest", "quest", "クエスト");
  if (norm === "/quest/missions") return wrap("/quest/missions", "quest_missions", "ミッション");
  if (norm === "/quest/badges") return wrap("/quest/badges", "quest_badges", "バッジ");
  if (norm === "/quest/leaderboard")
    return wrap("/quest/leaderboard", "quest_leaderboard", "ランキング");
  m = /^\/quest\/([^/]+)$/.exec(norm);
  if (m) return wrap(`/quest/${m[1]!}`, "quest_detail", "クエスト詳細");

  if (norm === "/school") return wrap("/school", "school", "スクール");
  if (norm === "/school/timetable") return wrap("/school/timetable", "school_timetable", "時間割");
  if (norm === "/school/study") return wrap("/school/study", "school_study", "自習タイマー");
  if (norm === "/school/campus") return wrap("/school/campus", "school_campus", "キャンパス");
  m = /^\/school\/rooms\/([^/]+)$/.exec(norm);
  if (m) return wrap(`/school/rooms/${m[1]!}`, "school_room", "自習室");

  if (norm === "/stamps") return wrap("/stamps", "stamps", "スタンプ");
  if (norm === "/stamps/passport") return wrap("/stamps/passport", "stamps_passport", "パスポート");
  if (norm === "/stamps/rallies")
    return wrap("/stamps/rallies", "stamps_rallies", "スタンプラリー");
  if (norm === "/stamps/scan") return wrap("/stamps/scan", "stamps_scan", "スタンプスキャン");
  m = /^\/stamps\/([^/]+)$/.exec(norm);
  if (m) return wrap(`/stamps/${m[1]!}`, "stamp_detail", "スタンプ詳細");

  if (norm === "/moments") return wrap("/moments", "moments", "モーメント");
  if (norm === "/moments/new") return wrap("/moments/new", "moment_new", "モーメント投稿");
  if (norm === "/moments/memories")
    return wrap("/moments/memories", "moments_memories", "メモリー");
  m = /^\/moments\/([^/]+)$/.exec(norm);
  if (m) return wrap(`/moments/${m[1]!}`, "moment_detail", "モーメント詳細");

  if (norm === "/miniapps") return wrap("/miniapps", "miniapps", "ミニアプリ");
  if (norm === "/miniapps/store")
    return wrap("/miniapps/store", "miniapps_store", "ミニアプリストア");
  if (norm === "/miniapps/perms")
    return wrap("/miniapps/perms", "miniapps_perms", "ミニアプリ権限");
  m = /^\/miniapps\/([^/]+)$/.exec(norm);
  if (m) return wrap(`/miniapps/${m[1]!}`, "miniapp_detail", "ミニアプリ詳細");

  if (norm === "/notifications") return wrap("/notifications", "notifications", "通知");
  if (norm === "/notifications/settings")
    return wrap("/notifications/settings", "notifications_settings", "通知設定");
  m = /^\/notifications\/([^/]+)$/.exec(norm);
  if (m) return wrap(`/notifications/${m[1]!}`, "notification_detail", "通知詳細");

  if (norm === "/history") return wrap("/history", "history", "ヒストリー");
  if (norm === "/history/on-this-day")
    return wrap("/history/on-this-day", "history_otd", "過去の今日");
  if (norm === "/history/recap") return wrap("/history/recap", "history_recap", "ふりかえり");
  m = /^\/history\/(\d{4})$/.exec(norm);
  if (m) return wrap(`/history/${m[1]!}`, "history_year", "年別ヒストリー");

  if (norm === "/me") return wrap("/me", "me", "マイページ");
  if (norm === "/me/accounts") return wrap("/me/accounts", "accounts", "アカウント切替");
  if (norm === "/me/accounts/add")
    return wrap("/me/accounts/add", "accounts_add", "アカウント追加");
  if (norm === "/me/accounts/server")
    return wrap("/me/accounts/server", "accounts_server", "サーバー変更");
  if (norm === "/me/licenses" || norm === "/licenses")
    return wrap("/me/licenses", "licenses", "ライセンス");

  if (norm === "/me/settings" || norm === "/settings")
    return wrap("/me/settings", "settings", "設定");
  if (norm === "/me/settings/privacy" || norm === "/settings/privacy")
    return wrap("/me/settings/privacy", "settings_privacy", "プライバシー設定");
  if (norm === "/me/settings/security" || norm === "/settings/security")
    return wrap("/me/settings/security", "settings_security", "セキュリティ設定");
  if (norm === "/me/settings/appearance" || norm === "/settings/appearance")
    return wrap("/me/settings/appearance", "settings_appearance", "表示設定");
  if (norm === "/me/settings/notifications" || norm === "/settings/notifications")
    return wrap("/me/settings/notifications", "settings_notifications", "通知設定");
  if (norm === "/me/settings/location" || norm === "/settings/location")
    return wrap("/me/settings/location", "settings_location", "位置設定");
  if (norm === "/me/settings/account" || norm === "/settings/account")
    return wrap("/me/settings/account", "settings_account", "アカウント設定");
  if (norm === "/me/settings/delete" || norm === "/settings/delete")
    return wrap("/me/settings/delete", "settings_delete", "アカウント削除");
  if (norm === "/me/settings/export" || norm === "/settings/export")
    return wrap("/me/settings/export", "settings_export", "データエクスポート");

  if (norm === "/me/wallet" || norm === "/wallet") {
    return wrap("/me/wallet", "wallet", "ウォレット", { minorBlocked: isMinor });
  }
  if (norm === "/me/wallet/pass" || norm === "/wallet/pass") {
    return wrap("/me/wallet/pass", "wallet_pass", "パス", { minorBlocked: isMinor });
  }
  if (norm === "/me/wallet/history" || norm === "/wallet/history") {
    return wrap("/me/wallet/history", "wallet_history", "取引履歴", { minorBlocked: isMinor });
  }
  if (norm === "/me/wallet/payouts" || norm === "/wallet/payouts" || norm === "/payouts") {
    return wrap("/me/wallet/payouts", "wallet_payouts", "収益・出金", { minorBlocked: isMinor });
  }
  if (norm === "/me/wallet/gifts" || norm === "/wallet/gifts") {
    return wrap("/me/wallet/gifts", "wallet_gifts", "ギフト", { minorBlocked: isMinor });
  }
  if (norm.startsWith("/me/wallet/") || norm.startsWith("/wallet/")) {
    return wrap("/me/wallet", "wallet", "ウォレット", { minorBlocked: isMinor });
  }

  if (norm === "/me/media") return wrap("/me/media", "media", "メディア");
  if (norm === "/me/media/capture") return wrap("/me/media/capture", "media_capture", "撮影");
  if (norm === "/me/media/trim") return wrap("/me/media/trim", "media_trim", "トリム");
  if (norm === "/me/media/upload") return wrap("/me/media/upload", "media_upload", "アップロード");

  if (norm === "/me/web") return wrap("/me/web", "web_handoff", "Web引き継ぎ");
  if (norm === "/me/web/view") return wrap("/me/web/view", "web_view", "Web引き継ぎビュー");

  const firstSeg = norm.slice(1).split("/")[0]?.toLowerCase() ?? "";
  if (WEB_ONLY_PREFIXES.has(firstSeg) || norm.startsWith("/settings/")) {
    return wrap("/me/web", "web_handoff", "Webダッシュボード", {
      opensWebHandoff: true,
      handoffPath: `${norm}${fullSuffix}`,
      minorBlocked: isMinor && isMinorBlockedWebPath(norm),
    });
  }

  return null;
}

function resolveDeepLinkInternal(
  rawInput: string,
  isMinor: boolean,
  activeServerOrigin: string,
  depth: number,
): WebDeepLinkResult {
  const trimmed = rawInput.trim();
  const reject = (
    error: string,
    extra: Partial<
      Pick<WebDeepLinkResult, "targetOrigin" | "blockedByMinor" | "normalizedPath">
    > = {},
  ): WebDeepLinkResult => ({
    ok: false,
    inputUrl: rawInput,
    normalizedPath: extra.normalizedPath ?? "",
    routePath: "",
    handoffPath: "",
    kind: extra.blockedByMinor ? "minor_blocked" : "rejected",
    kindLabel: extra.blockedByMinor ? "未成年制限" : "拒否",
    targetOrigin: extra.targetOrigin ?? "",
    sameOrigin: false,
    opensWebHandoff: false,
    blockedByMinor: Boolean(extra.blockedByMinor),
    error,
  });

  if (!trimmed) {
    return reject("URLまたはディープリンクを入力してください。");
  }
  if (hasControlChar(trimmed) || trimmed.includes("\\")) {
    return reject("不正な文字を含むリンクは開けません。");
  }
  if (trimmed.startsWith("//")) {
    return reject("プロトコル相対URL（//）はセキュリティ上許可されていません。");
  }
  if (hasPathTraversal(extractRawPathPart(trimmed))) {
    return reject("不正なパストラバーサルが含まれています。");
  }

  let parsedPathname = "";
  let parsedSearch = "";
  let parsedHash = "";
  let parsedParams: URLSearchParams | null = null;
  let targetOrigin = "";
  let sameOrigin = false;

  if (/^tokuly:\/\//i.test(trimmed)) {
    const rest = trimmed.slice("tokuly://".length);
    if (!rest || rest.startsWith("//")) {
      return reject("有効な tokuly:// リンクではありません。");
    }
    const cleanRest = rest.replace(/^\/+/, "");
    if (!cleanRest) {
      return reject("有効な tokuly:// パスを指定してください。");
    }
    const slashIdx = cleanRest.indexOf("/");
    const authSegment =
      slashIdx < 0 ? (cleanRest.split(/[?#]/)[0] ?? "") : cleanRest.slice(0, slashIdx);
    if (authSegment.includes("@")) {
      return reject("リンクにユーザー情報を含めることはできません。");
    }
    try {
      const virtual = new URL(`https://tokuly.invalid/${cleanRest}`);
      parsedPathname = virtual.pathname;
      parsedSearch = virtual.search;
      parsedHash = virtual.hash;
      parsedParams = virtual.searchParams;
      targetOrigin = "tokuly://";
      sameOrigin = true;
    } catch {
      return reject("有効な tokuly:// リンク形式ではありません。");
    }
  } else if (/^https?:\/\//i.test(trimmed)) {
    let parsed: URL;
    try {
      parsed = new URL(trimmed);
    } catch {
      return reject("有効なURL形式ではありません。");
    }
    if (parsed.username || parsed.password) {
      return reject("URLにユーザー名やパスワードを含めることはできません。");
    }
    if (!activeServerOrigin) {
      return reject("アクティブサーバーが未設定のためオリジンを検証できません。", {
        targetOrigin: parsed.origin,
      });
    }
    if (parsed.origin !== activeServerOrigin) {
      return reject(`別オリジン (${parsed.origin}) のリンクはアプリ内ルートへ開けません。`, {
        targetOrigin: parsed.origin,
      });
    }
    parsedPathname = parsed.pathname;
    parsedSearch = parsed.search;
    parsedHash = parsed.hash;
    parsedParams = parsed.searchParams;
    targetOrigin = parsed.origin;
    sameOrigin = true;
  } else if (trimmed.startsWith("/")) {
    try {
      const virtual = new URL(trimmed, "https://tokuly.invalid");
      parsedPathname = virtual.pathname;
      parsedSearch = virtual.search;
      parsedHash = virtual.hash;
      parsedParams = virtual.searchParams;
      targetOrigin = activeServerOrigin || "relative";
      sameOrigin = true;
    } catch {
      return reject("有効なアプリ内パスではありません。");
    }
  } else {
    return reject(
      "tokuly:// またはアクティブサーバーと同一オリジンの https:// URL のみ対応しています。",
    );
  }

  if (hasPathTraversal(parsedPathname)) {
    return reject("不正なパストラバーサルが含まれています。", { targetOrigin });
  }

  if (normalizeRoutePath(parsedPathname) === "/open" && parsedParams?.has("u")) {
    if (depth >= 1) {
      return reject("リンクの二重ラップは許可されていません。", { targetOrigin });
    }
    const nested = parsedParams.get("u") ?? "";
    return resolveDeepLinkInternal(nested, isMinor, activeServerOrigin, depth + 1);
  }

  const matched = mapInternalPath(parsedPathname, parsedSearch, parsedHash, isMinor);
  if (!matched) {
    return reject(`対応するアプリ内ルートが見つかりません (${parsedPathname})。`, {
      targetOrigin,
      normalizedPath: parsedPathname,
    });
  }

  if (matched.minorBlocked) {
    return reject("18歳未満のアカウントではウォレット・収益関連のリンクを開けません。", {
      targetOrigin,
      normalizedPath: `${parsedPathname}${parsedSearch}${parsedHash}`,
      blockedByMinor: true,
    });
  }

  return {
    ok: true,
    inputUrl: rawInput,
    normalizedPath: `${normalizeRoutePath(parsedPathname)}${parsedSearch}${parsedHash}`,
    routePath: matched.routePath,
    handoffPath: matched.handoffPath,
    kind: matched.kind,
    kindLabel: matched.kindLabel,
    targetOrigin,
    sameOrigin,
    opensWebHandoff: matched.opensWebHandoff,
    blockedByMinor: false,
    error: "",
  };
}

/** Loads Web Handoff state, origin diagnostics, Phase 3 bridge status, presets, and audit history. */
export function webLoadHandoffState(
  args: [number, boolean, string],
  store: Store,
): WebHandoffState {
  const [_authGen, argIsMinor, serverUrlArg] = args;
  const ctx = safeAuthContext(store);
  syncRuntimeAccount(ctx);

  const serverInfo = resolveActiveServerInfo(ctx, serverUrlArg);
  const bridge = nativeBridgeStatus();
  const isMinor = Boolean(argIsMinor);
  const originCheck = serverInfo.ok
    ? validateSameOriginHandoffTarget(serverInfo.url, "/settings", isMinor)
    : null;

  const webDataClearSupported = Boolean(bridge.customModulesLoaded);
  const webDataStatusLabel = webDataClearSupported
    ? "ネイティブ tokuly-web-data 消去モジュールが有効です"
    : `セーフモード (${bridge.phase}): セッション状態とWeb引き継ぎ履歴をメモリ上で隔離・消去します`;

  return {
    serverUrl: serverInfo.ok ? serverInfo.url : "",
    serverOrigin: serverInfo.ok ? serverInfo.origin : "",
    originValid: Boolean(originCheck?.ok),
    originMessage: serverInfo.ok ? "同一オリジンのみ許可されています" : serverInfo.reason,
    isMinor,
    bridgePhase: bridge.phase,
    bridgeModulesLoaded: Boolean(bridge.customModulesLoaded),
    webDataModuleName: "tokuly-web-data",
    webDataClearSupported,
    webDataStatusLabel,
    lastClearedAtMs: runtimeState.lastClearedAtMs,
    lastClearedAtLabel: formatRelativeDate(runtimeState.lastClearedAtMs),
    clearCount: runtimeState.clearCount,
    presets: buildPresets(isMinor),
    hasPrepared: runtimeState.prepared !== null,
    prepared: runtimeState.prepared ?? emptyPreparedSession(),
    auditEntries: runtimeState.auditEntries,
    error: serverInfo.ok ? "" : serverInfo.reason,
  };
}

/** Synchronously validates a candidate Web handoff URL against the active server origin and minor guard. */
export function webValidateOrigin(
  args: [number, string, string, boolean],
  store: Store,
): WebOriginCheckResult {
  const [_authGen, serverUrlArg, candidateUrl, isMinor] = args;
  const ctx = safeAuthContext(store);
  const serverInfo = resolveActiveServerInfo(ctx, serverUrlArg);
  if (!serverInfo.ok) {
    return {
      ok: false,
      normalizedUrl: "",
      targetPath: "",
      serverOrigin: "",
      minorBlocked: false,
      reason: serverInfo.reason,
    };
  }
  return validateSameOriginHandoffTarget(serverInfo.url, candidateUrl, Boolean(isMinor));
}

/** Prepares an authenticated, PKCE-bound, strictly same-origin Web handoff target. */
export async function webPrepareHandoff(
  args: [string, boolean, string, number],
  store: Store,
): Promise<WebPreparedSession> {
  const [candidateUrl, argIsMinor, serverUrlArg, nowMs] = args;
  const ctx = safeAuthContext(store);
  if (!ctx) {
    return emptyPreparedSession("ログインが必要です。");
  }
  syncRuntimeAccount(ctx);

  const isMinor = Boolean(argIsMinor);
  const safeNowMs = Number.isFinite(nowMs) && nowMs > 0 ? Math.trunc(nowMs) : 0;
  const serverInfo = resolveActiveServerInfo(ctx, serverUrlArg);
  if (!serverInfo.ok) {
    recordAudit("rejected", candidateUrl.trim(), serverInfo.reason, false, safeNowMs);
    return emptyPreparedSession(serverInfo.reason);
  }

  const check = validateSameOriginHandoffTarget(serverInfo.url, candidateUrl, isMinor);
  if (!check.ok) {
    recordAudit("rejected", candidateUrl.trim() || "(empty)", check.reason, false, safeNowMs);
    return emptyPreparedSession(check.reason);
  }

  const verifier = generateVerifier();
  const verifierHash = sha256HexPortable(verifier);
  const verifierPreview = `${verifier.slice(0, 6)}...${verifier.slice(-4)}`;

  try {
    const response = await callAuthedUnary(store, AuthService.method.createWebHandoff, {
      path: check.targetPath,
      verifierHash,
    });

    const currentCtx = safeAuthContext(store);
    if (
      !currentCtx ||
      currentCtx.accountId !== ctx.accountId ||
      currentCtx.serverUrl !== ctx.serverUrl ||
      currentCtx.authGen !== ctx.authGen
    ) {
      return emptyPreparedSession("アカウントが切り替わったためWeb引き継ぎを破棄しました。");
    }

    const handoffCheck = verifyHandoffTargetUrl(serverInfo.url, response.url);
    if (!handoffCheck.ok) {
      recordAudit(
        "rejected",
        response.url,
        "サーバー応答のURLが同一オリジンではありません。",
        false,
        safeNowMs,
      );
      return emptyPreparedSession("サーバーから返された引き継ぎURLが同一オリジンではありません。");
    }

    const expiresAtMs =
      timestampToEpochMs(response.expiresAt) || (safeNowMs > 0 ? safeNowMs + 60_000 : 0);
    const prepared: WebPreparedSession = {
      ok: true,
      path: check.targetPath,
      targetUrl: check.normalizedUrl,
      handoffUrl: handoffCheck.url,
      serverOrigin: serverInfo.origin,
      verifierHeaderName: HANDOFF_VERIFIER_HEADER,
      verifierPreview,
      mode: "server_handoff",
      modeLabel: "サーバー署名済みワンタイム引き継ぎ",
      expiresAtMs,
      expiresAtLabel: formatRelativeDate(expiresAtMs),
      createdAtMs: safeNowMs,
      createdAtLabel: formatRelativeDate(safeNowMs),
      error: "",
    };
    runtimeState.prepared = prepared;
    recordAudit(
      "handoff",
      check.targetPath,
      "CreateWebHandoff でワンタイムURLを発行しました。",
      true,
      safeNowMs,
    );
    return prepared;
  } catch (error) {
    if (isBakeError(error)) throw error;

    if (isOptionalEndpointMissing(error)) {
      const currentCtx = safeAuthContext(store);
      if (
        !currentCtx ||
        currentCtx.accountId !== ctx.accountId ||
        currentCtx.serverUrl !== ctx.serverUrl ||
        currentCtx.authGen !== ctx.authGen
      ) {
        return emptyPreparedSession("アカウントが切り替わったためWeb引き継ぎを破棄しました。");
      }

      const expiresAtMs = safeNowMs > 0 ? safeNowMs + 60_000 : 0;
      const prepared: WebPreparedSession = {
        ok: true,
        path: check.targetPath,
        targetUrl: check.normalizedUrl,
        handoffUrl: check.normalizedUrl,
        serverOrigin: serverInfo.origin,
        verifierHeaderName: HANDOFF_VERIFIER_HEADER,
        verifierPreview,
        mode: "same_origin_direct",
        modeLabel: "同一オリジン直接遷移（セーフモード）",
        expiresAtMs,
        expiresAtLabel: formatRelativeDate(expiresAtMs),
        createdAtMs: safeNowMs,
        createdAtLabel: formatRelativeDate(safeNowMs),
        error: "",
      };
      runtimeState.prepared = prepared;
      recordAudit(
        "handoff",
        check.targetPath,
        "同一オリジン検証を完了しました（Phase 1-2 モック互換モード）。",
        true,
        safeNowMs,
      );
      return prepared;
    }

    const msg = toWebErrorMessage(error);
    recordAudit("rejected", check.targetPath, msg, false, safeNowMs);
    return emptyPreparedSession(msg);
  }
}

/** Clears local WebView cookie/data state (recording clear audit in Phase 1-2, invoking native bridge in Phase 3). */
export async function webClearWebData(
  args: [number],
  store: Store,
  _storage?: Storage,
  native?: NativeModule | null,
): Promise<WebClearDataResult> {
  const [nowMs] = args;
  const ctx = safeAuthContext(store);
  syncRuntimeAccount(ctx);

  const safeNowMs = Number.isFinite(nowMs) && nowMs > 0 ? Math.trunc(nowMs) : 0;
  const bridge = nativeBridgeStatus();
  let nativeCleared = false;

  if (bridge.customModulesLoaded && native?.available) {
    try {
      await native.later({ module: "tokuly-web-data", method: "clearAll" });
      nativeCleared = true;
    } catch (error) {
      if (isBakeError(error)) throw error;
      nativeCleared = false;
    }
  }

  runtimeState.prepared = null;
  runtimeState.clearCount += 1;
  runtimeState.lastClearedAtMs = safeNowMs;

  const message = nativeCleared
    ? "ネイティブのWebViewデータとCookieを消去しました。"
    : "Web引き継ぎセッションとローカルWebキャッシュ状態を消去しました。";

  recordAudit("clear", "tokuly-web-data", message, true, safeNowMs);

  return {
    ok: true,
    clearedAtMs: safeNowMs,
    clearedAtLabel: formatRelativeDate(safeNowMs),
    clearCount: runtimeState.clearCount,
    bridgePhase: bridge.phase,
    nativeCleared,
    message,
    error: "",
  };
}

/** Parses and validates `tokuly://` deep links or same-origin `https://` URLs into internal app routes. */
export function webResolveDeepLink(
  args: [string, boolean, string, number],
  store: Store,
): WebDeepLinkResult {
  const [rawInput, argIsMinor, serverUrlArg, nowMs] = args;
  const ctx = safeAuthContext(store);
  const safeNowMs = Number.isFinite(nowMs) && nowMs > 0 ? Math.trunc(nowMs) : 0;
  if (safeNowMs > 0) {
    syncRuntimeAccount(ctx);
  }

  const serverInfo = resolveActiveServerInfo(ctx, serverUrlArg);
  const activeOrigin = serverInfo.ok ? serverInfo.origin : "";
  const result = resolveDeepLinkInternal(rawInput, Boolean(argIsMinor), activeOrigin, 0);

  if (safeNowMs > 0) {
    if (result.ok) {
      recordAudit(
        "link",
        result.routePath,
        `${result.kindLabel}: ${rawInput.trim()}`,
        true,
        safeNowMs,
      );
    } else {
      recordAudit("rejected", rawInput.trim() || "(empty)", result.error, false, safeNowMs);
    }
  }

  return result;
}

export const webHandlers = {
  webLoadHandoffState,
  webValidateOrigin,
  webPrepareHandoff,
  webClearWebData,
  webResolveDeepLink,
} as const;

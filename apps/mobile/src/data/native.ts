import type { NativeModule, Storage, Store } from "../../app.contract.d.ts";
import { normalizeServerUrl } from "./config.ts";
import { isBakeError } from "./errors.ts";

export interface NativeBridgeStatusSnapshot {
  customModulesLoaded: boolean;
  phase: string;
  hostAvailable: boolean;
  modules: string[];
}

export interface NativeStatusResult {
  ok: boolean;
  customModulesLoaded: boolean;
  platform: string;
  modules: string[];
  error: string;
}

export interface NativeWebDataClearResult {
  ok: boolean;
  cleared: boolean;
  platform: string;
  fallback: boolean;
  error: string;
}

export interface NativeTrimResult {
  ok: boolean;
  outputUri: string;
  startMs: number;
  endMs: number;
  durationMs: number;
  mode: string;
  platform: string;
  fallback: boolean;
  error: string;
}

export interface NativeCallDeadlineResult {
  ok: boolean;
  callId: string;
  scheduled: boolean;
  cancelled: boolean;
  delayMs: number;
  platform: string;
  fallback: boolean;
  error: string;
}

const REGISTERED_NATIVE_MODULES = [
  "tokuly-map",
  "tokuly-rtc-view",
  "tokuly-trim",
  "tokuly-call-deadline",
  "tokuly-web-data",
];

/** Validates an in-app web handoff target URL against the active server origin only. */
export function verifyHandoffTargetUrl(
  activeServerUrl: string,
  candidateUrl: string,
): { ok: true; url: string } | { ok: false; reason: string } {
  const server = normalizeServerUrl(activeServerUrl);
  if (!server.ok) {
    return { ok: false, reason: "サーバーURLが未設定です。" };
  }

  const trimmed = candidateUrl.trim();
  if (!trimmed || trimmed.startsWith("//") || trimmed.includes("\\")) {
    return { ok: false, reason: "不正な遷移先URLです。" };
  }

  try {
    const base = new URL(server.url);
    const target = new URL(trimmed, base);
    if (target.origin !== base.origin) {
      return { ok: false, reason: "別オリジンへの自動引き継ぎは許可されていません。" };
    }
    if (target.protocol !== "http:" && target.protocol !== "https:") {
      return { ok: false, reason: "許可されていないスキームです。" };
    }
    return { ok: true, url: target.toString() };
  } catch {
    return { ok: false, reason: "有効なURLではありません。" };
  }
}

/** Reports custom Exact module availability and bridge metadata (supports both direct & registry handler calls). */
export function nativeBridgeStatus(
  arg?: NativeModule | unknown[] | null,
  _store?: Store,
  _storage?: Storage,
  nativeArg?: NativeModule | null,
): NativeBridgeStatusSnapshot {
  const resolvedNative = Array.isArray(arg) ? nativeArg : (arg ?? nativeArg);
  return {
    customModulesLoaded: true,
    phase: "phase-3-native",
    hostAvailable: Boolean(resolvedNative?.available),
    modules: [...REGISTERED_NATIVE_MODULES],
  };
}

/** Queries the runtime native host module (`tokuly-status`) via `native.later`. */
export async function queryNativeStatus(native?: NativeModule | null): Promise<NativeStatusResult> {
  if (!native?.available || typeof native.later !== "function") {
    return {
      ok: true,
      customModulesLoaded: true,
      platform: "fallback",
      modules: [...REGISTERED_NATIVE_MODULES],
      error: "",
    };
  }
  try {
    const reply = await native.later({ module: "tokuly-status", method: "status" });
    return {
      ok: Boolean(reply.ok ?? true),
      customModulesLoaded: Boolean(reply.customModulesLoaded ?? true),
      platform: typeof reply.platform === "string" ? reply.platform : "native",
      modules: Array.isArray(reply.modules)
        ? reply.modules.map((item) => String(item))
        : [...REGISTERED_NATIVE_MODULES],
      error: typeof reply.error === "string" ? reply.error : "",
    };
  } catch (error) {
    if (isBakeError(error)) throw error;
    return {
      ok: false,
      customModulesLoaded: false,
      platform: "error",
      modules: [],
      error: error instanceof Error ? error.message : String(error),
    };
  }
}

/** Invokes `tokuly-web-data.clearAll` through Exact's native module channel. */
export async function clearNativeWebData(
  native?: NativeModule | null,
): Promise<NativeWebDataClearResult> {
  if (!native?.available || typeof native.later !== "function") {
    return {
      ok: true,
      cleared: false,
      platform: "fallback",
      fallback: true,
      error: "",
    };
  }
  try {
    const reply = await native.later({ module: "tokuly-web-data", method: "clearAll" });
    const cleared = Boolean(reply.cleared ?? reply.ok ?? true);
    const error = typeof reply.error === "string" ? reply.error : "";
    return {
      ok: Boolean(reply.ok ?? cleared) && !error,
      cleared,
      platform: typeof reply.platform === "string" ? reply.platform : "native",
      fallback: false,
      error,
    };
  } catch (error) {
    if (isBakeError(error)) throw error;
    return {
      ok: false,
      cleared: false,
      platform: "native",
      fallback: false,
      error: error instanceof Error ? error.message : String(error),
    };
  }
}

/** Executes native video clip trimming (`tokuly-trim`) on `[startMs, endMs)`. */
export async function trimNativeVideo(
  native: NativeModule | null | undefined,
  params: { uri: string; startMs: number; endMs: number },
): Promise<NativeTrimResult> {
  const uri = params.uri.trim();
  const startMs = Math.max(0, Math.floor(params.startMs));
  const endMs = Math.max(0, Math.floor(params.endMs));
  if (!uri) {
    return {
      ok: false,
      outputUri: "",
      startMs,
      endMs,
      durationMs: 0,
      mode: "validation",
      platform: "none",
      fallback: true,
      error: "対象の動画URIを指定してください。",
    };
  }
  if (!Number.isFinite(startMs) || !Number.isFinite(endMs) || endMs <= startMs) {
    return {
      ok: false,
      outputUri: "",
      startMs,
      endMs,
      durationMs: 0,
      mode: "validation",
      platform: "none",
      fallback: true,
      error: "終了位置は開始位置より大きくしてください。",
    };
  }
  if (!native?.available || typeof native.later !== "function") {
    return {
      ok: true,
      outputUri: uri,
      startMs,
      endMs,
      durationMs: endMs - startMs,
      mode: "spec-only",
      platform: "fallback",
      fallback: true,
      error: "",
    };
  }
  try {
    const reply = await native.later({
      module: "tokuly-trim",
      method: "trim",
      uri,
      startMs,
      endMs,
    });
    const ok = Boolean(reply.ok ?? Boolean(reply.outputUri));
    return {
      ok,
      outputUri: typeof reply.outputUri === "string" ? reply.outputUri : "",
      startMs: typeof reply.startMs === "number" ? reply.startMs : startMs,
      endMs: typeof reply.endMs === "number" ? reply.endMs : endMs,
      durationMs: typeof reply.durationMs === "number" ? reply.durationMs : endMs - startMs,
      mode: typeof reply.mode === "string" ? reply.mode : "native",
      platform: typeof reply.platform === "string" ? reply.platform : "native",
      fallback: false,
      error: typeof reply.error === "string" ? reply.error : ok ? "" : "トリムに失敗しました。",
    };
  } catch (error) {
    if (isBakeError(error)) throw error;
    return {
      ok: false,
      outputUri: "",
      startMs,
      endMs,
      durationMs: 0,
      mode: "native",
      platform: "native",
      fallback: false,
      error: error instanceof Error ? error.message : String(error),
    };
  }
}

/** Schedules a native ringing timeout (`tokuly-call-deadline.endRingingAt`). */
export async function scheduleNativeCallDeadline(
  native: NativeModule | null | undefined,
  callId: string,
  atMillis: number,
): Promise<NativeCallDeadlineResult> {
  const id = callId.trim();
  if (!id) {
    return {
      ok: false,
      callId: "",
      scheduled: false,
      cancelled: false,
      delayMs: 0,
      platform: "none",
      fallback: true,
      error: "通話IDが空です。",
    };
  }
  if (!native?.available || typeof native.later !== "function") {
    return {
      ok: true,
      callId: id,
      scheduled: false,
      cancelled: false,
      delayMs: 0,
      platform: "fallback",
      fallback: true,
      error: "",
    };
  }
  try {
    const reply = await native.later({
      module: "tokuly-call-deadline",
      method: "endRingingAt",
      callId: id,
      atMillis,
    });
    return {
      ok: Boolean(reply.ok ?? true),
      callId: typeof reply.callId === "string" ? reply.callId : id,
      scheduled: Boolean(reply.scheduled ?? true),
      cancelled: false,
      delayMs: typeof reply.delayMs === "number" ? reply.delayMs : 0,
      platform: typeof reply.platform === "string" ? reply.platform : "native",
      fallback: false,
      error: typeof reply.error === "string" ? reply.error : "",
    };
  } catch (error) {
    if (isBakeError(error)) throw error;
    return {
      ok: false,
      callId: id,
      scheduled: false,
      cancelled: false,
      delayMs: 0,
      platform: "native",
      fallback: false,
      error: error instanceof Error ? error.message : String(error),
    };
  }
}

/** Cancels a previously scheduled native ringing timeout (`tokuly-call-deadline.cancel`). */
export async function cancelNativeCallDeadline(
  native: NativeModule | null | undefined,
  callId: string,
): Promise<NativeCallDeadlineResult> {
  const id = callId.trim();
  if (!id || !native?.available || typeof native.later !== "function") {
    return {
      ok: true,
      callId: id,
      scheduled: false,
      cancelled: false,
      delayMs: 0,
      platform: "fallback",
      fallback: true,
      error: "",
    };
  }
  try {
    const reply = await native.later({
      module: "tokuly-call-deadline",
      method: "cancel",
      callId: id,
    });
    return {
      ok: Boolean(reply.ok ?? true),
      callId: typeof reply.callId === "string" ? reply.callId : id,
      scheduled: false,
      cancelled: Boolean(reply.cancelled ?? true),
      delayMs: 0,
      platform: typeof reply.platform === "string" ? reply.platform : "native",
      fallback: false,
      error: typeof reply.error === "string" ? reply.error : "",
    };
  } catch (error) {
    if (isBakeError(error)) throw error;
    return {
      ok: false,
      callId: id,
      scheduled: false,
      cancelled: false,
      delayMs: 0,
      platform: "native",
      fallback: false,
      error: error instanceof Error ? error.message : String(error),
    };
  }
}

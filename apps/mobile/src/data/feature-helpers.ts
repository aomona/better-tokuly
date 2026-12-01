import type {
  DescMessage,
  DescMethodUnary,
  MessageInitShape,
  MessageShape,
} from "@bufbuild/protobuf";
import type { Store } from "../../app.contract.d.ts";
import { DEFAULT_LOCALE } from "./config.ts";
import { isBakeError, RpcError, toUserErrorMessage } from "./errors.ts";
import { callUnary, getAuthGen } from "./rpc.ts";
import { getDefaultServerUrl } from "./session.ts";
import { getActiveAccount, getActiveServer, readVault } from "./vault.ts";

export interface AuthContext {
  serverUrl: string;
  token: string;
  accountId: string;
  handle: string;
  authGen: number;
}

/** Reads the currently active account credentials scoped to the active server. */
export function activeAuthContext(store: Store): AuthContext | null {
  const vault = readVault(store);
  const serverUrl = getActiveServer(vault, getDefaultServerUrl());
  const active = getActiveAccount(vault, serverUrl);
  if (!active?.token) return null;
  return {
    serverUrl,
    token: active.token,
    accountId: active.accountId,
    handle: active.handle,
    authGen: getAuthGen(),
  };
}

/** Executes a unary Connect-RPC call with active bearer token and generation fencing. */
export async function callAuthedUnary<I extends DescMessage, O extends DescMessage>(
  store: Store,
  method: DescMethodUnary<I, O>,
  input: MessageInitShape<I>,
  options: { timeoutMs?: number; locale?: string } = {},
): Promise<MessageShape<O>> {
  const ctx = activeAuthContext(store);
  if (!ctx) {
    throw new RpcError("unauthenticated", "ログインが必要です。", "UNAUTHENTICATED", 401);
  }
  return callUnary({
    serverUrl: ctx.serverUrl,
    method,
    input,
    token: ctx.token,
    locale: options.locale ?? DEFAULT_LOCALE,
    expectedGen: ctx.authGen,
    timeoutMs: options.timeoutMs ?? 15000,
  });
}

/** Safely converts a protobuf Timestamp (`seconds: bigint, nanos: number`) into epoch ms. */
export function timestampToEpochMs(ts?: { seconds: bigint; nanos: number } | null): number {
  if (!ts) return 0;
  return Number(ts.seconds) * 1000 + Math.floor(ts.nanos / 1_000_000);
}

/** Converts protobuf int64/uint64 `bigint` fields cleanly into Contract-compatible JS numbers. */
export function safeInt(value: bigint | number | undefined | null): number {
  if (typeof value === "number") return Number.isFinite(value) ? value : 0;
  if (typeof value === "bigint") return Number(value);
  return 0;
}

export interface ReplyShape {
  ok: boolean;
  error: string;
}

export function okReply(): ReplyShape {
  return { ok: true, error: "" };
}

/** Maps any mutation error to `{ ok: false, error }`, rethrowing build-time bake signals. */
export function errReply(error: unknown): ReplyShape {
  if (isBakeError(error)) throw error;
  return { ok: false, error: toUserErrorMessage(error) };
}

function pad2(n: number): string {
  return n < 10 ? `0${n}` : String(n);
}

/** Formats an epoch ms value into UTC `YYYY-MM-DD HH:MM` without touching `Date.now()`. */
export function formatRelativeDate(epochMs: number): string {
  if (!Number.isFinite(epochMs) || epochMs <= 0) return "";
  const d = new Date(epochMs);
  return `${d.getUTCFullYear()}-${pad2(d.getUTCMonth() + 1)}-${pad2(d.getUTCDate())} ${pad2(d.getUTCHours())}:${pad2(d.getUTCMinutes())}`;
}

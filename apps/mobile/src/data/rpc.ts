import {
  create,
  type DescMessage,
  type DescMethodUnary,
  fromBinary,
  type MessageInitShape,
  type MessageShape,
  toBinary,
} from "@bufbuild/protobuf";
import { AuthService } from "../../gen/tokuly/identity/v1/identity_pb.ts";
import {
  APP_VERSION,
  CLIENT_HEADER,
  CLIENT_VALUE,
  DEFAULT_LOCALE,
  normalizeServerUrl,
} from "./config.ts";
import { decodeConnectError, isBakeError, RpcError, toUserErrorMessage } from "./errors.ts";

let currentAuthGen = 1;

export function getAuthGen(): number {
  return currentAuthGen;
}

export function bumpAuthGen(): number {
  currentAuthGen += 1;
  return currentAuthGen;
}

export function resetAuthGenForTests(): void {
  currentAuthGen = 1;
}

export function defaultClientInfo(locale = DEFAULT_LOCALE) {
  return {
    platform: 1,
    deviceName: "Exact",
    appVersion: APP_VERSION,
    deviceId: "exact-device",
    locale,
    timeZone: "Asia/Tokyo",
  };
}

export interface CallUnaryOptions<I extends DescMessage, O extends DescMessage> {
  serverUrl: string;
  method: DescMethodUnary<I, O>;
  input: MessageInitShape<I>;
  token?: string;
  locale?: string;
  expectedGen?: number;
  timeoutMs?: number;
  onUnauthorized?: (gen: number) => void;
}

/**
 * Invokes a unary Connect-RPC endpoint using protobuf wire encoding over Exact `fetch`.
 * Enforces generation fencing so responses from superseded sessions never mutate current state.
 */
export async function callUnary<I extends DescMessage, O extends DescMessage>(
  options: CallUnaryOptions<I, O>,
): Promise<MessageShape<O>> {
  const {
    serverUrl,
    method,
    input,
    token,
    locale = DEFAULT_LOCALE,
    expectedGen = currentAuthGen,
    timeoutMs = 15000,
    onUnauthorized,
  } = options;

  const base = serverUrl.replace(/\/+$/, "");
  const url = `${base}/${method.parent.typeName}/${method.name}`;
  const encoded = toBinary(method.input, create(method.input, input));
  const body = encoded.slice();

  const headers: Record<string, string> = {
    "content-type": "application/proto",
    "connect-protocol-version": "1",
    "accept-language": locale,
    [CLIENT_HEADER]: CLIENT_VALUE,
  };
  if (token) {
    headers.authorization = `Bearer ${token}`;
  }

  let response: Response;
  try {
    response = await fetch(url, {
      method: "POST",
      headers,
      body,
      redirect: "error",
      exactTimeout: timeoutMs,
    } as RequestInit);
  } catch (error) {
    if (isBakeError(error)) throw error;
    if (expectedGen !== currentAuthGen) {
      throw new RpcError("cancelled", "セッションが切り替わりました。");
    }
    throw new RpcError("unavailable", toUserErrorMessage(error));
  }

  if (expectedGen !== currentAuthGen) {
    throw new RpcError("cancelled", "セッションが切り替わりました。");
  }

  if (!response.ok) {
    const errText = await response.text().catch(() => "");
    if (expectedGen !== currentAuthGen) {
      throw new RpcError("cancelled", "セッションが切り替わりました。");
    }
    const rpcErr = decodeConnectError(response.status, response.headers, errText);
    if ((response.status === 401 || rpcErr.code === "unauthenticated") && token && onUnauthorized) {
      onUnauthorized(expectedGen);
    }
    throw rpcErr;
  }

  const buffer = await response.arrayBuffer();
  if (expectedGen !== currentAuthGen) {
    throw new RpcError("cancelled", "セッションが切り替わりました。");
  }
  return fromBinary(method.output, new Uint8Array(buffer));
}

export interface ServerProbeResult {
  ok: boolean;
  url: string;
  serverName: string;
  passkeysAvailable: boolean;
  error: string;
}

export function serverHostLabel(normalizedUrl: string): string {
  try {
    return new URL(normalizedUrl).host;
  } catch {
    return normalizedUrl;
  }
}

/** Validates a candidate server URL and queries AuthService.GetAuthCapabilities. */
export async function probeServer(rawUrl: string): Promise<ServerProbeResult> {
  const normalized = normalizeServerUrl(rawUrl);
  if (!normalized.ok) {
    return {
      ok: false,
      url: rawUrl.trim(),
      serverName: "",
      passkeysAvailable: false,
      error: normalized.reason,
    };
  }

  const hostLabel = serverHostLabel(normalized.url);
  try {
    const res = await callUnary({
      serverUrl: normalized.url,
      method: AuthService.method.getAuthCapabilities,
      input: {},
      timeoutMs: 8000,
    });
    return {
      ok: true,
      url: normalized.url,
      serverName: hostLabel,
      passkeysAvailable: Boolean(res.capabilities?.passkeysAvailable),
      error: "",
    };
  } catch (error) {
    if (isBakeError(error)) throw error;
    return {
      ok: false,
      url: normalized.url,
      serverName: hostLabel,
      passkeysAvailable: false,
      error: toUserErrorMessage(error),
    };
  }
}

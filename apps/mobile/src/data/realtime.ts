import { create, fromBinary, toBinary } from "@bufbuild/protobuf";
import type { Storage, Store, StreamEvent, StreamSocket } from "../../app.contract.d.ts";
import {
  ClientFrameSchema,
  RealtimeService,
  type ServerFrame,
  ServerFrameSchema,
} from "../../gen/tokuly/realtime/v1/realtime_pb.ts";
import { APP_VERSION, resolveRealtimeUrl } from "./config.ts";
import { isBakeError, toUserErrorMessage } from "./errors.ts";
import { registerForget } from "./lifecycle.ts";
import { callUnary, getAuthGen } from "./rpc.ts";
import { getDefaultServerUrl } from "./session.ts";
import { getActiveAccount, getActiveServer, readVault } from "./vault.ts";

export interface PreparedRealtimeTicket {
  revision: number;
  wsUrl: string;
  token: string;
  authGen: number;
}

export interface RealtimeStatus {
  state: string;
  connectionId: string;
  lastEventType: string;
  error: string;
}

export type RealtimeEventListener = (frame: ServerFrame) => void;

const pendingTickets = new Map<number, PreparedRealtimeTicket>();
const eventListeners = new Set<RealtimeEventListener>();

registerForget("realtime", () => {
  pendingTickets.clear();
});

export function subscribeRealtimeFrames(listener: RealtimeEventListener): () => void {
  eventListeners.add(listener);
  return () => eventListeners.delete(listener);
}

/**
 * Step 1 of Exact's ticket-based WebSocket flow:
 * Awaits RealtimeService.GetEndpoints over Connect-RPC and caches the resolved WS URL + token
 * in JS memory without putting credentials on any URL query string.
 */
export async function prepareRealtime(
  args: [number],
  store: Store,
  _storage: Storage,
): Promise<{ ok: boolean; revision: number; wsUrl: string; error: string }> {
  const [revision] = args;
  const vault = readVault(store);
  const serverUrl = getActiveServer(vault, getDefaultServerUrl());
  const active = getActiveAccount(vault, serverUrl);
  if (!active) {
    return {
      ok: false,
      revision,
      wsUrl: "",
      error: "リアルタイム接続にはログインが必要です。",
    };
  }

  const gen = getAuthGen();
  try {
    const res = await callUnary({
      serverUrl,
      method: RealtimeService.method.getEndpoints,
      input: {},
      token: active.token,
      expectedGen: gen,
      timeoutMs: 8000,
    });
    const wsUrl = resolveRealtimeUrl(serverUrl, res.websocketUrl);
    pendingTickets.clear();
    pendingTickets.set(revision, {
      revision,
      wsUrl,
      token: active.token,
      authGen: gen,
    });
    return { ok: true, revision, wsUrl, error: "" };
  } catch (error) {
    if (isBakeError(error)) throw error;
    return {
      ok: false,
      revision,
      wsUrl: "",
      error: toUserErrorMessage(error),
    };
  }
}

/**
 * Step 2 of Exact's socket flow: opens the WebSocket synchronously (zero awaits before fetch)
 * and sends the protobuf Hello frame containing the active bearer token on open.
 */
export function realtimeStream(args: [number]): Promise<Response> {
  const [revision] = args;
  const ticket = pendingTickets.get(revision);
  pendingTickets.delete(revision);

  if (!ticket) {
    return Promise.reject(new Error("realtimeStream called before prepareRealtime completed."));
  }

  let connectionId = "";
  let lastEventType = "";

  return fetch(ticket.wsUrl, {
    exactStream(event: StreamEvent, socket?: StreamSocket): RealtimeStatus {
      if (event.type === "open" && socket) {
        const hello = create(ClientFrameSchema, {
          id: 1n,
          body: {
            case: "hello",
            value: {
              accessToken: ticket.token,
              platform: 1,
              appVersion: APP_VERSION,
              deviceId: "exact-device",
              foreground: true,
              topics: [],
            },
          },
        });
        socket.send(toBinary(ClientFrameSchema, hello).slice());
        return {
          state: "connecting",
          connectionId,
          lastEventType,
          error: "",
        };
      }

      if (event.type === "message" && event.data instanceof ArrayBuffer) {
        try {
          const frame = fromBinary(ServerFrameSchema, new Uint8Array(event.data));
          if (frame.body.case === "welcome") {
            connectionId = frame.body.value.connectionId;
            lastEventType = "welcome";
          } else if (frame.body.case === "event") {
            lastEventType = frame.body.value.type;
          } else if (frame.body.case) {
            lastEventType = frame.body.case;
          }
          for (const listener of eventListeners) {
            listener(frame);
          }
          return {
            state: "connected",
            connectionId,
            lastEventType,
            error: "",
          };
        } catch (err) {
          return {
            state: "error",
            connectionId,
            lastEventType,
            error: toUserErrorMessage(err),
          };
        }
      }

      if (event.type === "error") {
        return {
          state: "error",
          connectionId,
          lastEventType,
          error: event.message ?? "リアルタイム接続エラー",
        };
      }

      if (event.type === "close") {
        return {
          state: "closed",
          connectionId,
          lastEventType,
          error: event.reason ?? "",
        };
      }

      return {
        state: connectionId ? "connected" : "connecting",
        connectionId,
        lastEventType,
        error: "",
      };
    },
  } as RequestInit);
}

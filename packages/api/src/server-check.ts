import { createClient } from "@connectrpc/connect";
import { createConnectTransport } from "@connectrpc/connect-web";
import { AuthService } from "./gen/tokuly/identity/v1/identity_pb.js";

/**
 * Whether `origin` is a Tokuly server, asked before an app saves it as the
 * server it talks to: the sign-in screen's own call (`GetAuthCapabilities`),
 * which needs no session and costs the server nothing. `unreachable` when no
 * answer came back (a wrong name, the server down, no network); `notTokuly`
 * when something answered, but not a Tokuly API.
 */
export type ServerCheck = "ok" | "unreachable" | "notTokuly";

export async function checkServer(
  origin: string,
  options: { fetch?: typeof globalThis.fetch; timeoutMs?: number } = {},
): Promise<ServerCheck> {
  const baseFetch = options.fetch ?? globalThis.fetch.bind(globalThis);
  let answered = false;
  const transport = createConnectTransport({
    baseUrl: `${origin}/api`,
    useBinaryFormat: true,
    fetch: async (input, init) => {
      const response = await baseFetch(input, { ...init, credentials: "omit" });
      answered = true;
      return response;
    },
  });
  try {
    await createClient(AuthService, transport).getAuthCapabilities(
      {},
      { timeoutMs: options.timeoutMs ?? 10_000 },
    );
    return "ok";
  } catch {
    return answered ? "notTokuly" : "unreachable";
  }
}

import type { DescService } from "@bufbuild/protobuf";
import {
  createClient,
  type Client as ConnectRpcClient,
  type Interceptor,
  type Transport,
} from "@connectrpc/connect";
import { createConnectTransport } from "@connectrpc/connect-web";
import { AuthService } from "./gen/tokuly/identity/v1/identity_pb.ts";
import type { TokulyClientOptions } from "./types.ts";

function trimTrailingSlash(value: string): string {
  return value.replace(/\/+$/, "");
}

async function resolveAccessToken(
  token: TokulyClientOptions["accessToken"],
): Promise<string | undefined> {
  if (typeof token === "function") return (await token()) || undefined;
  return token || undefined;
}

/**
 * Typed Tokuly client backed by protobuf-es generated schemas and Connect.
 *
 * Use `client.service(SomeGeneratedService)` for any service, or the `auth`
 * convenience client. Request and response objects are generated protobuf
 * types; Connect serializes them according to the proto schema.
 */
export class TokulyClient {
  readonly baseUrl: string;
  readonly transport: Transport;
  readonly auth: ConnectRpcClient<typeof AuthService>;

  private readonly clients = new Map<DescService, ConnectRpcClient<DescService>>();

  constructor(options: TokulyClientOptions) {
    if (!options?.baseUrl) throw new TypeError("baseUrl is required");
    this.baseUrl = trimTrailingSlash(options.baseUrl);

    const authenticate: Interceptor = (next) => async (request) => {
      const token = await resolveAccessToken(options.accessToken);
      if (token) request.header.set("authorization", `Bearer ${token}`);
      if (options.clientPlatform) request.header.set("x-tokuly-client", options.clientPlatform);
      if (options.headers) {
        new Headers(options.headers).forEach((value, name) => {
          request.header.set(name, value);
        });
      }
      return next(request);
    };

    this.transport = createConnectTransport({
      baseUrl: this.baseUrl,
      useBinaryFormat: options.useBinaryFormat ?? true,
      defaultTimeoutMs: options.timeoutMs,
      fetch: options.fetch ?? globalThis.fetch?.bind(globalThis),
      interceptors: [authenticate],
    });
    this.auth = this.service(AuthService);
  }

  /** Returns a fully typed client for any generated service descriptor. */
  service<T extends DescService>(service: T): ConnectRpcClient<T> {
    let client = this.clients.get(service);
    if (!client) {
      client = createClient(service, this.transport) as ConnectRpcClient<DescService>;
      this.clients.set(service, client);
    }
    return client as ConnectRpcClient<T>;
  }
}

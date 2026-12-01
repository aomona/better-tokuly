import type { DescMethod, DescService } from "@bufbuild/protobuf";
import {
  Code,
  ConnectError,
  createClient,
  type CallOptions,
  type Client as ConnectPromiseClient,
  type Interceptor,
  type Transport,
} from "@connectrpc/connect";
import { createConnectTransport } from "@connectrpc/connect-web";
import { Context, Effect, Layer, Stream } from "effect";
import { AuthService } from "./gen/tokuly/identity/v1/identity_pb.ts";
import type { AccessTokenInput, TokulyClientOptions } from "./types.ts";

export type { CallOptions };

/**
 * An Effect-based view of a protobuf-es service client.
 *
 * Unary methods become `Effect<Response, ConnectError>`; server-streaming
 * methods become `Stream<Response, ConnectError>` decoded incrementally
 * (frames are yielded as they arrive, never buffered to completion).
 * Future client/bidi-streaming methods would also surface as `Stream`.
 */
export type EffectServiceClient<S extends DescService> = {
  [K in keyof ConnectPromiseClient<S>]: ConnectPromiseClient<S>[K] extends (
    input: infer I,
    options?: CallOptions,
  ) => Promise<infer O>
    ? (input: NoInfer<I>, options?: CallOptions) => Effect.Effect<O, ConnectError>
    : ConnectPromiseClient<S>[K] extends (
          input: infer I,
          options?: CallOptions,
        ) => AsyncIterable<infer O>
      ? (input: NoInfer<I>, options?: CallOptions) => Stream.Stream<O, ConnectError>
      : never;
};

/** Never lose the Connect error: unknown failures become `Code.Unknown`. */
function asConnectError(cause: unknown): ConnectError {
  if (cause instanceof ConnectError) return cause;
  return new ConnectError(cause instanceof Error ? cause.message : String(cause), Code.Unknown);
}

/**
 * HTTP status to Connect code mapping for non-Connect gateway/proxy errors.
 * Mirrors the Connect protocol's HTTP-to-error-code table.
 */
function codeFromGatewayStatus(httpStatus: number): Code {
  switch (httpStatus) {
    case 400:
      return Code.Internal;
    case 401:
      return Code.Unauthenticated;
    case 403:
      return Code.PermissionDenied;
    case 404:
      return Code.Unimplemented;
    case 429:
    case 502:
    case 503:
    case 504:
      return Code.Unavailable;
    default:
      return Code.Unknown;
  }
}

/**
 * A Connect error for responses that never spoke the Connect protocol:
 * proxies or gateways answering with a plain HTTP status and a non-Connect
 * body (e.g. `502 text/plain "bad gateway"`). The Connect transport drops
 * such bodies; this error keeps them.
 */
export class TokulyGatewayError extends ConnectError {
  /** The HTTP status of the gateway response (e.g. `502`). */
  readonly httpStatus: number;
  /** The raw gateway response body (e.g. `"bad gateway"`). */
  readonly rawBody: string;

  constructor(httpStatus: number, rawBody: string, metadata: Headers) {
    super(rawBody === "" ? `HTTP ${httpStatus}` : `HTTP ${httpStatus}: ${rawBody}`, codeFromGatewayStatus(httpStatus), metadata);
    // Keep the "ConnectError" name: ConnectError customizes instanceof with
    // Symbol.hasInstance and only recognizes subclasses by that exact name
    // (plus the code/metadata/details shape). Renaming would make
    // `error instanceof ConnectError` - and Connect's own error plumbing -
    // treat this as an unknown foreign error and wrap it again.
    this.name = "ConnectError";
    this.httpStatus = httpStatus;
    this.rawBody = rawBody;
  }
}

function isConnectContentType(contentType: string | null): boolean {
  if (!contentType) return false;
  const lower = contentType.toLowerCase();
  return lower.includes("json") || lower.includes("proto") || lower.includes("grpc");
}

/**
 * Wraps `fetch` so non-Connect gateway errors keep their HTTP status and
 * raw body. Connect responses (including Connect JSON error bodies, which
 * carry code/message/details) pass through untouched for the transport.
 */
function gatewayAwareFetch(fetchFn: typeof fetch): typeof fetch {
  return (async (input: RequestInfo | URL, init?: RequestInit) => {
    const response = await fetchFn(input, init);
    if (response.status !== 200 && !isConnectContentType(response.headers.get("content-type"))) {
      let rawBody = "";
      try {
        rawBody = await response.clone().text();
      } catch {
        rawBody = "";
      }
      throw new TokulyGatewayError(response.status, rawBody, response.headers);
    }
    return response;
  }) as typeof fetch;
}

function trimTrailingSlash(value: string): string {
  return value.replace(/\/+$/, "");
}

function tokenEffect(token: AccessTokenInput | undefined): Effect.Effect<string | undefined, unknown> {
  if (token == null || token === "") return Effect.succeed(undefined);
  if (typeof token === "string") return Effect.succeed(token);
  if (Effect.isEffect(token)) return Effect.map(token, (value) => value ?? undefined);
  return Effect.map(Effect.promise(() => Promise.resolve(token())), (value) => value ?? undefined);
}

/**
 * Typed Tokuly client for Effect-TS, backed by protobuf-es generated schemas
 * and Connect RPC.
 *
 * Use `client.service(SomeGeneratedService)` for any of the 123 generated
 * service descriptors, or the `auth` convenience client. Requests and
 * responses are the generated protobuf message types; Connect serializes
 * them according to the proto schema.
 *
 * Errors surface in the Effect error channel as `ConnectError`, preserving
 * code, message, details, metadata (including `x-tokuly-error`), and the
 * HTTP status mapping. Cancellation follows Effect interruption, which is
 * forwarded to the underlying request's `AbortSignal`.
 */
export class TokulyEffectClient {
  readonly baseUrl: string;
  readonly transport: Transport;
  readonly auth: EffectServiceClient<typeof AuthService>;

  private readonly promiseClients = new Map<DescService, ConnectPromiseClient<DescService>>();
  private readonly effectClients = new Map<DescService, EffectServiceClient<DescService>>();

  constructor(options: TokulyClientOptions) {
    if (!options?.baseUrl) throw new TypeError("baseUrl is required");
    this.baseUrl = trimTrailingSlash(options.baseUrl);

    const resolveToken = (): Promise<string | undefined> =>
      Effect.runPromise(tokenEffect(options.accessToken));

    const authenticate: Interceptor = (next) => async (request) => {
      const token = await resolveToken();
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
      fetch: gatewayAwareFetch(options.fetch ?? globalThis.fetch?.bind(globalThis)),
      interceptors: [authenticate],
    });
    this.auth = this.service(AuthService);
  }

  /**
   * Returns an Effect-based client for any generated service descriptor.
   * Results are cached per descriptor.
   */
  service<S extends DescService>(schema: S): EffectServiceClient<S> {
    let client = this.effectClients.get(schema);
    if (!client) {
      client = this.wrapService(schema);
      this.effectClients.set(schema, client);
    }
    return client as EffectServiceClient<S>;
  }

  /**
   * Returns the underlying promise-based Connect client for interop with
   * non-Effect code. Prefer {@link service} in Effect programs.
   */
  promise<S extends DescService>(schema: S): ConnectPromiseClient<S> {
    let client = this.promiseClients.get(schema);
    if (!client) {
      client = createClient(schema, this.transport) as ConnectPromiseClient<DescService>;
      this.promiseClients.set(schema, client);
    }
    return client as ConnectPromiseClient<S>;
  }

  private wrapService<S extends DescService>(schema: S): EffectServiceClient<S> {
    const raw = this.promise(schema) as unknown as Record<
      string,
      (input: unknown, options?: CallOptions) => Promise<unknown> | AsyncIterable<unknown>
    >;
    const methods = (schema as unknown as { method: Record<string, DescMethod> }).method;
    const proxy: Record<string, unknown> = {};
    for (const [localName, method] of Object.entries(methods)) {
      const call = raw[localName];
      if (typeof call !== "function") continue;
      const bound = call.bind(raw);
      if (method.methodKind === "unary") {
        proxy[localName] = (input: unknown, options?: CallOptions): Effect.Effect<unknown, ConnectError> =>
          Effect.tryPromise({
            try: () => bound(input, options) as Promise<unknown>,
            catch: asConnectError,
          });
      } else {
        proxy[localName] = (input: unknown, options?: CallOptions): Stream.Stream<unknown, ConnectError> =>
          Stream.fromAsyncIterable(bound(input, options) as AsyncIterable<unknown>, asConnectError);
      }
    }
    return proxy as EffectServiceClient<S>;
  }
}

/**
 * The Effect context tag for a shared {@link TokulyEffectClient}.
 *
 * ```ts
 * const Live = Tokuly.Live({ baseUrl: "https://api.tokuly.com", accessToken: "..." });
 * const program = Effect.flatMap(Tokuly, (client) => client.auth.getAuthCapabilities({}));
 * const result = await Effect.runPromise(Effect.provide(program, Live));
 * ```
 */
export class Tokuly extends Context.Tag("tokuly/EffectClient")<Tokuly, TokulyEffectClient>() {
  /** Layer from static options. */
  static Live(options: TokulyClientOptions): Layer.Layer<Tokuly> {
    return Layer.succeed(Tokuly, new TokulyEffectClient(options));
  }

  /** Layer from options computed inside an Effect (e.g. loaded from Config). */
  static LiveEffect<E, R>(
    options: Effect.Effect<TokulyClientOptions, E, R>,
  ): Layer.Layer<Tokuly, E, R> {
    return Layer.effect(Tokuly, Effect.map(options, (resolved) => new TokulyEffectClient(resolved)));
  }
}

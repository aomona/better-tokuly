import type { Effect } from "effect";

/** Static bearer token. */
export type AccessTokenValue = string;

/** Called before each request; may be async. */
export type AccessTokenProvider = () => string | undefined | Promise<string | undefined>;

/**
 * A self-contained Effect producing the current bearer token (or `undefined`
 * for anonymous calls). It must not require any context services: the client
 * runs it with `Effect.runPromise` before each request.
 */
export type AccessTokenEffect = Effect.Effect<string | undefined | null, unknown, never>;

/** Every way to supply an access token. Token refresh/rotation lives here. */
export type AccessTokenInput = AccessTokenValue | AccessTokenProvider | AccessTokenEffect;

export interface TokulyClientOptions {
  /** Base URL of the Tokuly API, for example `https://api.tokuly.com`. */
  baseUrl: string;
  /** Static bearer token, provider function, or self-contained Effect. */
  accessToken?: AccessTokenInput;
  /** Default per-call timeout in milliseconds (Connect transport default). */
  timeoutMs?: number;
  /** Value sent as the `x-tokuly-client` header. */
  clientPlatform?: string;
  /** Custom fetch implementation. Defaults to global fetch. */
  fetch?: typeof fetch;
  /** Extra headers added to every request. */
  headers?: HeadersInit;
  /**
   * Use Connect binary protobuf framing. Defaults to true.
   * Set false for a minimal Connect JSON transport during debugging.
   */
  useBinaryFormat?: boolean;
}

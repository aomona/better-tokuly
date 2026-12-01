export type AccessTokenProvider = () => string | undefined | Promise<string | undefined>;

export interface TokulyClientOptions {
  /** Base URL of the Tokuly API, for example `https://api.tokuly.com`. */
  baseUrl: string;
  /** Static bearer token or a provider called before each request. */
  accessToken?: string | AccessTokenProvider;
  /** Default per-call timeout in milliseconds. */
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

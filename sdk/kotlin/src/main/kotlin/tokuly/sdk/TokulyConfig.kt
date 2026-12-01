package tokuly.sdk

/**
 * Supplies the bearer access token sent as `Authorization: Bearer <token>`.
 *
 * Return null for anonymous calls. Implementations may cache, refresh, or read
 * the token from secure storage. The SDK never performs refresh-token rotation
 * itself: rotation stays in the application layer on purpose.
 */
public fun interface TokenProvider {
  public suspend fun provide(): String?
}

/**
 * Configuration for [TokulyClient].
 *
 * @param baseUrl API origin, e.g. `https://tokuly.example`. A trailing slash is ignored.
 * @param accessToken fixed bearer token, or null for anonymous calls.
 * @param tokenProvider dynamic bearer token source. Takes precedence over [accessToken] when set.
 * @param timeoutMs per-RPC timeout in milliseconds (covers the whole response for
 *   unary calls; for long-lived server streams leave null or set generously).
 * @param useBinaryFormat true (default) uses Connect binary protobuf payloads;
 *   false uses Connect JSON (protoJSON, lowerCamelCase field names).
 * @param clientPlatform free-form client identifier sent as `x-tokuly-client`.
 * @param extraHeaders additional headers sent on every RPC.
 * @param connectTimeoutMs TCP/TLS connect timeout in milliseconds.
 */
public data class TokulyConfig(
  val baseUrl: String,
  val accessToken: String? = null,
  val tokenProvider: TokenProvider? = null,
  val timeoutMs: Long? = null,
  val useBinaryFormat: Boolean = true,
  val clientPlatform: String? = null,
  val extraHeaders: Map<String, String> = emptyMap(),
  val connectTimeoutMs: Long = 10_000,
) {
  init {
    val normalized = baseUrl.trim().trimEnd('/')
    require(normalized.startsWith("http://") || normalized.startsWith("https://")) {
      "baseUrl must start with http:// or https://, got: $baseUrl"
    }
    require(timeoutMs == null || timeoutMs > 0) { "timeoutMs must be positive" }
    require(connectTimeoutMs > 0) { "connectTimeoutMs must be positive" }
  }

  /** Base URL without a trailing slash. */
  public fun normalizedBaseUrl(): String = baseUrl.trim().trimEnd('/')

  public companion object {
    /** A [TokenProvider] that always returns the same token. */
    @JvmStatic
    public fun fixedToken(token: String?): TokenProvider = TokenProvider { token }
  }
}

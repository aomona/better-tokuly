package tokuly.sdk

/**
 * Idiomatic entry point for the Tokuly API.
 *
 * Message types are protobuf-generated classes (from `proto/tokuly`, compiled
 * with `protoc --java_out`); service clients are generated at build time from
 * `sdk/catalog/rpcs.json` so every service/RPC is covered with no
 * hand-written wrappers.
 *
 * ```kotlin
 * val client = TokulyClient(TokulyConfig("https://tokuly.example", accessToken = "..."))
 * val caps = client.auth.getAuthCapabilities(Identity.GetAuthCapabilitiesRequest.getDefaultInstance())
 * client.geo.watchFriendLocations(Geo.WatchFriendLocationsRequest.getDefaultInstance())
 *   .collect { println(it) }
 * ```
 */
public class TokulyClient(public val config: TokulyConfig) {
  /** Low-level transport; also the escape hatch for RPCs without a typed wrapper. */
  public val transport: ConnectTransport = ConnectTransport.create(config)

  /**
   * Returns a service client built by [factory], e.g.
   * `client.service(tokuly.sdk.identity.v1::AuthServiceClient)`.
   * Prefer the generated extension properties ([auth], ...) when available.
   */
  public fun <C : Any> service(factory: (ConnectTransport) -> C): C = factory(transport)

  /** Releases the underlying HTTP resources. */
  public fun close() {
    transport.close()
  }

  public companion object {
    /** Convenience constructor for the common fixed-token case. */
    @JvmStatic
    @JvmOverloads
    public fun withToken(
      baseUrl: String,
      accessToken: String?,
      useBinaryFormat: Boolean = true,
      clientPlatform: String? = null,
      timeoutMs: Long? = null,
    ): TokulyClient = TokulyClient(
      TokulyConfig(
        baseUrl = baseUrl,
        accessToken = accessToken,
        useBinaryFormat = useBinaryFormat,
        clientPlatform = clientPlatform,
        timeoutMs = timeoutMs,
      ),
    )
  }
}

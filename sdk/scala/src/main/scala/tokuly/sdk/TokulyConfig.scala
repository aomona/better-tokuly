package tokuly.sdk

import java.time.Duration

/** Configuration for [[TokulyClient]].
  *
  * @param baseUrl        Base URL of the Tokuly API, e.g. `https://api.tokuly.example`.
  *                       A trailing slash is stripped.
  * @param token          Bearer token or provider. Defaults to [[TokenProvider.empty]].
  * @param timeout        Per-request timeout (connect + full response). Defaults to 30s.
  * @param clientPlatform Value sent as the `x-tokuly-client` header, e.g. your app name.
  * @param extraHeaders   Extra headers added to every request.
  * @param useBinaryFormat When true (default) protobuf binary payloads are used
  *                       (`application/proto`, `application/connect+proto`).
  *                       When false, protoJSON payloads are used
  *                       (`application/json`, `application/connect+json`),
  *                       which is handy for debugging.
  */
final case class TokulyConfig(
    baseUrl: String,
    token: TokenProvider = TokenProvider.empty,
    timeout: Duration = Duration.ofSeconds(30),
    clientPlatform: Option[String] = None,
    extraHeaders: Map[String, String] = Map.empty,
    useBinaryFormat: Boolean = true
) {
  require(baseUrl != null && baseUrl.nonEmpty, "baseUrl is required")

  /** Base URL without trailing slashes. */
  def normalizedBaseUrl: String = baseUrl.replaceAll("/+$", "")
}

object TokulyConfig {
  /** Convenience constructor for a static token. */
  def withToken(
      baseUrl: String,
      accessToken: String,
      useBinaryFormat: Boolean = true
  ): TokulyConfig =
    TokulyConfig(baseUrl = baseUrl, token = accessToken, useBinaryFormat = useBinaryFormat)

  /** Convenience constructor for an unauthenticated client. */
  def unauthenticated(baseUrl: String): TokulyConfig = TokulyConfig(baseUrl = baseUrl)
}

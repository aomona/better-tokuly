/// Options for [TokulyClient].
///
/// Either [accessToken] holds a fixed bearer token, or [accessTokenProvider]
/// is called before every request. The provider form supports token rotation
/// without the SDK itself performing refresh-token rotation.
library;

import 'package:http/http.dart' as http;

/// Returns the bearer token used for the next request, or `null` to send
/// no `Authorization` header.
typedef AccessTokenProvider = Future<String?> Function();

/// Configuration for [TokulyClient].
class TokulyClientOptions {
  /// Base URL of the Tokuly API, e.g. `https://api.tokuly.com`.
  final String baseUrl;

  /// Fixed bearer token. Ignored when [accessTokenProvider] is set.
  final String? accessToken;

  /// Called before each request to obtain the bearer token.
  final AccessTokenProvider? accessTokenProvider;

  /// Default per-call timeout. Null means no client-side timeout.
  final Duration? timeout;

  /// Sent as the `x-tokuly-client` header (client/platform identifier).
  final String? clientPlatform;

  /// Extra headers added to every request.
  final Map<String, String>? headers;

  /// Use Connect binary protobuf framing. When false, Connect JSON
  /// (protoJSON with lowerCamelCase names) is used instead.
  final bool useBinaryFormat;

  /// Underlying HTTP client. Defaults to `http.Client()`. Tests inject a
  /// mock or point [baseUrl] at a local contract server.
  final http.Client? httpClient;

  const TokulyClientOptions({
    required this.baseUrl,
    this.accessToken,
    this.accessTokenProvider,
    this.timeout = const Duration(seconds: 30),
    this.clientPlatform,
    this.headers,
    this.useBinaryFormat = true,
    this.httpClient,
  });
}

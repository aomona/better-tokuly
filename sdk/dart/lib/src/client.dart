/// Typed entry point for the Tokuly API.
library;

import 'package:http/http.dart' as http;

import 'descriptors.dart';
import 'generated/generated.dart';
import 'options.dart';
import 'transport.dart';

export 'generated/generated.dart' show tokulyServiceDescriptors;

/// Idiomatic Dart client for the Tokuly API.
///
/// ```dart
/// final client = TokulyClient(
///   options: TokulyClientOptions(
///     baseUrl: 'https://api.tokuly.com',
///     accessToken: 'tok_...',
///     clientPlatform: 'my-app/1.0',
///   ),
/// );
///
/// final capabilities = await client.authService.getAuthCapabilities(
///   GetAuthCapabilitiesRequest(),
/// );
///
/// await for (final update in client.locationService.watchFriendLocations(
///   WatchFriendLocationsRequest(),
/// )) {
///   // handle update
/// }
///
/// client.close();
/// ```
///
/// All request/response values are generated protobuf messages
/// (`package:tokuly/src/proto/...`), so field names, enums, `int64`,
/// `bytes`, `Timestamp` and `oneof` follow the protobuf schema. Failures
/// throw [TokulyApiException] with the Connect code, message, details,
/// response metadata and `x-tokuly-error` preserved.
class TokulyClient {
  /// Effective client configuration.
  final TokulyClientOptions options;

  /// Shared Connect transport used by every service client.
  final ConnectTransport transport;

  final bool _ownsHttpClient;

  /// Creates a client. Either pass [options], or the legacy combination of
  /// [baseUrl] with the most common settings.
  TokulyClient({
    TokulyClientOptions? options,
    String? baseUrl,
    String? accessToken,
    AccessTokenProvider? accessTokenProvider,
    Duration? timeout = const Duration(seconds: 30),
    String? clientPlatform,
    Map<String, String>? headers,
    bool useBinaryFormat = true,
    http.Client? httpClient,
  })  : options = options ??
            TokulyClientOptions(
              baseUrl: baseUrl ??
                  (throw ArgumentError('baseUrl or options is required')),
              accessToken: accessToken,
              accessTokenProvider: accessTokenProvider,
              timeout: timeout,
              clientPlatform: clientPlatform,
              headers: headers,
              useBinaryFormat: useBinaryFormat,
              httpClient: httpClient,
            ),
        transport = ConnectTransport(
          options ??
              TokulyClientOptions(
                baseUrl: baseUrl ??
                    (throw ArgumentError('baseUrl or options is required')),
                accessToken: accessToken,
                accessTokenProvider: accessTokenProvider,
                timeout: timeout,
                clientPlatform: clientPlatform,
                headers: headers,
                useBinaryFormat: useBinaryFormat,
                httpClient: httpClient,
              ),
          httpClient: httpClient,
        ),
        _ownsHttpClient = httpClient == null && (options?.httpClient == null) {
    if (this.options.baseUrl.isEmpty) {
      throw ArgumentError('baseUrl must not be empty');
    }
  }

  /// Every service descriptor in the Tokuly API, generated from the
  /// compiler-validated descriptors (see `sdk/ir` + `sdk/catalog`).
  List<TokulyServiceDescriptor> get services => tokulyServiceDescriptors;

  /// Releases the underlying HTTP client when the SDK created it.
  void close() {
    if (_ownsHttpClient) transport.httpClient.close();
  }
}

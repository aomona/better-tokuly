/// Minimal Tokuly Dart SDK example.
///
/// Runs against any Connect-compatible endpoint. By default it talks to a
/// local server; point `--base-url` at the real API and pass `--token` to
/// use real credentials:
///
/// ```bash
/// dart run example/main.dart --base-url https://api.tokuly.com --token tok_...
/// ```
///
/// Without arguments it only prints the request it *would* send (no network).
import 'dart:convert';

import 'package:tokuly/src/proto/tokuly/identity/v1/identity.pb.dart'
    as identity_pb;
import 'package:tokuly/tokuly.dart';

void main(List<String> args) async {
  final flags = <String, String>{};
  for (var i = 0; i < args.length - 1; i += 2) {
    flags[args[i]] = args[i + 1];
  }
  final baseUrl = flags['--base-url'];
  final token = flags['--token'];

  // Typed request construction: field names, enums and well-known types
  // follow the protobuf schema, checked by the Dart compiler.
  final request = identity_pb.CheckHandleRequest(handle: 'alice');

  if (baseUrl == null) {
    // Offline preview: show the exact Connect request that would be sent.
    print(
        'POST $baseUrlPlaceholder/tokuly.identity.v1.AuthService/CheckHandle');
    print('content-type: application/proto');
    print('connect-protocol-version: 1');
    if (token != null) print('authorization: Bearer $token');
    print('body(protoJSON): ${json.encode(request.toProto3Json())}');
    print('');
    print('Run with --base-url <url> [--token <token>] to send it.');
    return;
  }

  final client = TokulyClient(
    baseUrl: baseUrl,
    accessToken: token,
    clientPlatform: 'tokuly-dart-example/0.1.0',
  );
  try {
    final response = await client.authService.checkHandle(request);
    print('available: ${response.available}');
    print('normalized: ${response.normalized}');
  } on TokulyApiException catch (e) {
    print('request failed: $e');
    if (e.reason != null) print('reason: ${e.reason}');
  } finally {
    client.close();
  }
}

const baseUrlPlaceholder = '{base-url}';

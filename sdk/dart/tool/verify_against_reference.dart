/// One-off cross-verification of the Dart SDK against the real reference
/// mock server (`sdk/contract/mock-server.mjs`, connect-node based).
///
/// Not part of `dart test`: start the server first, then run:
/// ```bash
/// node_modules/.bin/tsx -e "...startContractServer({port: 28199})..."
/// dart run tool/verify_against_reference.dart --base-url http://127.0.0.1:28199
/// ```
/// Asserts real wire interop for unary/ streaming x binary/JSON, errors,
/// headers and paths by inspecting the server's `/__contract/requests` log.
import 'dart:convert';
import 'dart:io';

import 'package:http/http.dart' as http;
import 'package:tokuly/src/proto/tokuly/common/v1/common.pb.dart' as common_pb;
import 'package:tokuly/src/proto/tokuly/geo/v1/geo.pb.dart' as geo_pb;
import 'package:tokuly/src/proto/tokuly/identity/v1/identity.pb.dart'
    as identity_pb;
import 'package:tokuly/tokuly.dart';

var _failures = 0;

void check(bool condition, String label, [Object? detail]) {
  if (condition) {
    print('ok   $label');
  } else {
    _failures++;
    print('FAIL $label${detail == null ? '' : ' :: $detail'}');
  }
}

Future<List<Map<String, dynamic>>> loggedRequests(String baseUrl) async {
  final response = await http.get(Uri.parse('$baseUrl/__contract/requests'));
  final body = json.decode(response.body) as Map<String, dynamic>;
  return (body['requests'] as List)
      .map((e) => Map<String, dynamic>.from(e as Map))
      .toList();
}

Future<void> main(List<String> args) async {
  var baseUrl = 'http://127.0.0.1:28199';
  var modes = [true, false];
  for (var i = 0; i < args.length - 1; i++) {
    if (args[i] == '--base-url') baseUrl = args[i + 1];
    if (args[i] == '--mode' && args[i + 1] == 'json') modes = [false];
    if (args[i] == '--mode' && args[i + 1] == 'binary') modes = [true];
  }

  for (final useBinary in modes) {
    final mode = useBinary ? 'binary' : 'json';
    final client = TokulyClient(
      baseUrl: baseUrl,
      accessToken: 'contract-token',
      clientPlatform: 'dart-verify',
      useBinaryFormat: useBinary,
    );
    try {
      // 1. Empty unary request.
      final caps = await client.authService
          .getAuthCapabilities(identity_pb.GetAuthCapabilitiesRequest());
      check(caps.capabilities.passkeysAvailable == true,
          '[$mode] getAuthCapabilities');

      // 2. Nested message, enums, protoJSON names.
      final signIn = await client.authService.signIn(identity_pb.SignInRequest(
        identifier: 'alice',
        password: 'secret',
        client: identity_pb.ClientInfo(
          platform: common_pb.Platform.PLATFORM_ANDROID,
          deviceName: 'Pixel 10',
          appVersion: '1.0.0',
          deviceId: 'device-1',
          locale: 'ja-JP',
          timeZone: 'Asia/Tokyo',
        ),
      )..addAccount = false);
      check(signIn.accessToken == 'access-token', '[$mode] signIn',
          signIn.writeToJson());

      // 3. Server streaming success.
      final locations = await client.locationService
          .watchFriendLocations(geo_pb.WatchFriendLocationsRequest())
          .toList();
      check(locations.length == 2, '[$mode] watchFriendLocations count',
          locations.length);

      // 4. Connect error mapping (real Connect details carry the Any
      // value base64-encoded with a human-readable `debug` member).
      try {
        await client.authService.checkHandle(
            identity_pb.CheckHandleRequest(handle: 'rate-limited'));
        check(false, '[$mode] connect-error throws');
      } on TokulyApiException catch (e) {
        final detail = e.details.single;
        check(
            e.httpStatus == 429 &&
                e.code == TokulyCode.resourceExhausted &&
                e.message == 'too many handle checks' &&
                e.reason == 'RATE_LIMITED' &&
                detail['type'] == 'google.protobuf.StringValue',
            '[$mode] connect-error fields',
            e.toString());
      }

      // 5. Streaming end-frame error.
      try {
        await client.locationService
            .watchLiveShare(
                geo_pb.WatchLiveShareRequest(token: 'expired-token'))
            .toList();
        check(false, '[$mode] stream-error throws');
      } on TokulyApiException catch (e) {
        check(
            e.code == TokulyCode.permissionDenied &&
                e.message == 'location sharing is disabled',
            '[$mode] stream-error fields',
            e.toString());
      }

      // 7. Server-observed wire details.
      final logged = await loggedRequests(baseUrl);
      final signInLogged = logged.lastWhere((r) =>
          (r['path'] as String) == '/tokuly.identity.v1.AuthService/SignIn');
      final headers = Map<String, dynamic>.from(signInLogged['headers'] as Map);
      check(
          signInLogged['method'] == 'POST' &&
              signInLogged['path'] == '/tokuly.identity.v1.AuthService/SignIn',
          '[$mode] request path',
          signInLogged['path']);
      check((headers['authorization'] as String?) == 'Bearer contract-token',
          '[$mode] authorization header', headers['authorization']);
      check(headers['connect-protocol-version'] == '1',
          '[$mode] protocol version header');
      final wantContentType = useBinary
          ? 'application/proto'
          : (signInLogged['streaming'] == true
              ? 'application/connect+json'
              : 'application/json');
      check(
          (headers['content-type'] as String?)
                  ?.startsWith(wantContentType.split(';').first) ==
              true,
          '[$mode] content-type $wantContentType',
          headers['content-type']);
      final body = signInLogged['body'];
      check(
          body is Map &&
              body['identifier'] == 'alice' &&
              (body['client'] as Map)['platform'] == 'PLATFORM_ANDROID',
          '[$mode] protoJSON lowerCamelCase body',
          body);

      // 6. Non-JSON gateway error, last: the reference mock's request
      // logger assumes JSON bodies and cannot log binary payloads, so a
      // binary-mode gateway probe runs after all log assertions.
      try {
        await client.authService.verifyEmail(
            identity_pb.VerifyEmailRequest(token: 'gateway-error'));
        check(false, '[$mode] non-json-error throws');
      } on TokulyApiException catch (e) {
        check(e.httpStatus == 502 && e.rawBody == 'bad gateway',
            '[$mode] non-json-error fields', e.toString());
      }
    } finally {
      client.close();
    }
  }

  if (_failures > 0) {
    print('$_failures FAILURE(S)');
    exit(1);
  }
  print('all reference-server checks passed');
}

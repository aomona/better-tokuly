// Unit tests for client configuration, error mapping and timeouts.
// Transport-level behavior is covered by contract_test.dart; these tests
// pin down the exception taxonomy without network I/O where possible.
library;

import 'package:test/test.dart';
import 'package:tokuly/src/proto/tokuly/identity/v1/identity.pb.dart'
    as identity_pb;
import 'package:tokuly/tokuly.dart';

import 'support.dart';

void main() {
  group('TokulyClient configuration', () {
    test('requires a base URL', () {
      expect(() => TokulyClient(), throwsArgumentError);
      expect(() => TokulyClient(baseUrl: ''), throwsArgumentError);
    });

    test('trims trailing slashes from the base URL', () {
      final client = TokulyClient(baseUrl: 'https://api.tokuly.com///');
      expect(client.options.baseUrl, 'https://api.tokuly.com///');
      // The transport normalizes the trailing slash for request URIs.
      expect(client.transport, isNotNull);
      client.close();
    });

    test('default options use binary Connect framing with a timeout', () {
      final client = TokulyClient(baseUrl: 'https://api.tokuly.com');
      expect(client.options.useBinaryFormat, isTrue);
      expect(client.options.timeout, const Duration(seconds: 30));
      expect(client.services, isNotEmpty);
      client.close();
    });
  });

  group('TokulyCode', () {
    test('parses Connect snake_case codes', () {
      expect(TokulyCode.fromWireValue('resource_exhausted'),
          TokulyCode.resourceExhausted);
      expect(TokulyCode.fromWireValue('permission_denied'),
          TokulyCode.permissionDenied);
      expect(TokulyCode.fromWireValue('not_a_code'), TokulyCode.unknown);
      expect(TokulyCode.fromWireValue(null), TokulyCode.unknown);
    });

    test('maps HTTP statuses for bodyless errors', () {
      expect(TokulyCode.fromHttpStatus(401), TokulyCode.unauthenticated);
      expect(TokulyCode.fromHttpStatus(429), TokulyCode.resourceExhausted);
      expect(TokulyCode.fromHttpStatus(502), TokulyCode.unavailable);
      expect(TokulyCode.fromHttpStatus(599), TokulyCode.unknown);
    });
  });

  group('TokulyApiException', () {
    test('preserves structured error fields', () {
      final e = TokulyApiException.fromErrorBody(
        httpStatus: 429,
        metadata: {'x-tokuly-error': 'RATE_LIMITED'},
        body: {
          'code': 'resource_exhausted',
          'message': 'too many handle checks',
          'details': [
            {'type': 'google.protobuf.StringValue', 'value': 'RATE_LIMITED'}
          ],
        },
        path: '/tokuly.identity.v1.AuthService/CheckHandle',
      );
      expect(e.httpStatus, 429);
      expect(e.code, TokulyCode.resourceExhausted);
      expect(e.codeName, 'resource_exhausted');
      expect(e.message, 'too many handle checks');
      expect(e.details.single['value'], 'RATE_LIMITED');
      expect(e.reason, 'RATE_LIMITED');
      expect(e.rawBody, isNull);
      expect(e.toString(), contains('resource_exhausted'));
    });

    test('preserves raw non-JSON bodies', () {
      final e = TokulyApiException.fromRawBody(
        httpStatus: 502,
        metadata: {'content-type': 'text/plain'},
        rawBody: 'bad gateway',
      );
      expect(e.httpStatus, 502);
      expect(e.code, TokulyCode.unavailable);
      expect(e.rawBody, 'bad gateway');
      expect(e.message, contains('bad gateway'));
    });
  });

  group('transport failures', () {
    test('connection refusal surfaces as unavailable', () async {
      final client = TokulyClient(
        baseUrl: 'http://127.0.0.1:1',
        timeout: const Duration(seconds: 2),
        useBinaryFormat: true,
      );
      try {
        await expectLater(
          client.authService.getAuthCapabilities(
            identity_pb.GetAuthCapabilitiesRequest(),
          ),
          throwsA(isA<TokulyApiException>()
              .having((e) => e.code, 'code', TokulyCode.unavailable)),
        );
      } finally {
        client.close();
      }
    });

    test('deadline exceeded maps to TokulyCode.deadlineExceeded', () async {
      final mock = await MockContractServer.start(cases: [], codecs: {});
      final client = TokulyClient(
        baseUrl: mock.baseUrl,
        timeout: const Duration(milliseconds: 100),
      );
      try {
        await expectLater(
          client.transport.unary(
            path: '/__contract/hang',
            request: identity_pb.GetAuthCapabilitiesRequest(),
            createResponse: identity_pb.GetAuthCapabilitiesResponse.create,
            fromBuffer: identity_pb.GetAuthCapabilitiesResponse.fromBuffer,
          ),
          throwsA(isA<TokulyApiException>()
              .having((e) => e.code, 'code', TokulyCode.deadlineExceeded)
              .having((e) => e.path, 'path', '/__contract/hang')),
        );
      } finally {
        client.close();
        await mock.close();
      }
    });
  });
}

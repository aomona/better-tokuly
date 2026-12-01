// Contract tests for the Tokuly Dart SDK.
//
// Every vector in `sdk/contract/cases.json` (shared with all language SDKs)
// is served by [MockContractServer] and exercised through the real generated
// service clients in both Connect binary and Connect JSON modes. No network
// access and no Tokuly credentials are required.
library;

import 'dart:convert';

import 'package:protobuf/protobuf.dart';
import 'package:test/test.dart';
import 'package:tokuly/src/proto/tokuly/ask/v1/ask.pb.dart' as ask_pb;
import 'package:tokuly/src/proto/tokuly/geo/v1/geo.pb.dart' as geo_pb;
import 'package:tokuly/src/proto/tokuly/identity/v1/identity.pb.dart'
    as identity_pb;
import 'package:tokuly/src/proto/tokuly/social/v1/social.pb.dart' as social_pb;
import 'package:tokuly/src/proto/tokuly/spaces/v1/spaces.pb.dart' as spaces_pb;
import 'package:tokuly/src/proto/tokuly/stamp/v1/stamp.pb.dart' as stamp_pb;
import 'package:tokuly/tokuly.dart';

import 'support.dart';

Map<String, dynamic> _map(dynamic value) =>
    Map<String, dynamic>.from(value as Map);

MessageCodecs _codec<T extends GeneratedMessage>(
  T Function() create,
  T Function(List<int> bytes) fromBuffer,
) {
  return MessageCodecs(
    fromJsonMap: (json) =>
        create()..mergeFromProto3Json(json, ignoreUnknownFields: true),
    toJsonMap: (message) =>
        Map<String, dynamic>.from((message as T).toProto3Json() as Map),
    toBuffer: (message) => (message as T).writeToBuffer(),
    fromBuffer: (bytes) => fromBuffer(bytes),
  );
}

void _registerCodecs(MockContractServer mock) {
  void reg(
    String service,
    String method,
    String requestType,
    MessageCodecs requestCodecs,
    String responseType,
    MessageCodecs responseCodecs,
  ) {
    mock.codecs[requestType] = requestCodecs;
    mock.codecs[responseType] = responseCodecs;
    mock.registerRequestType(service, method, requestType);
    mock.registerResponseType(service, method, responseType);
  }

  reg(
    'tokuly.identity.v1.AuthService',
    'GetAuthCapabilities',
    'tokuly.identity.v1.GetAuthCapabilitiesRequest',
    _codec(
      identity_pb.GetAuthCapabilitiesRequest.create,
      identity_pb.GetAuthCapabilitiesRequest.fromBuffer,
    ),
    'tokuly.identity.v1.GetAuthCapabilitiesResponse',
    _codec(
      identity_pb.GetAuthCapabilitiesResponse.create,
      identity_pb.GetAuthCapabilitiesResponse.fromBuffer,
    ),
  );
  reg(
    'tokuly.identity.v1.AuthService',
    'SignIn',
    'tokuly.identity.v1.SignInRequest',
    _codec(
      identity_pb.SignInRequest.create,
      identity_pb.SignInRequest.fromBuffer,
    ),
    'tokuly.identity.v1.AuthResponse',
    _codec(
      identity_pb.AuthResponse.create,
      identity_pb.AuthResponse.fromBuffer,
    ),
  );
  reg(
    'tokuly.spaces.v1.SpaceService',
    'UpdateSpace',
    'tokuly.spaces.v1.UpdateSpaceRequest',
    _codec(
      spaces_pb.UpdateSpaceRequest.create,
      spaces_pb.UpdateSpaceRequest.fromBuffer,
    ),
    'tokuly.spaces.v1.UpdateSpaceResponse',
    _codec(
      spaces_pb.UpdateSpaceResponse.create,
      spaces_pb.UpdateSpaceResponse.fromBuffer,
    ),
  );
  reg(
    'tokuly.social.v1.FollowService',
    'UpdateFollowPrefs',
    'tokuly.social.v1.UpdateFollowPrefsRequest',
    _codec(
      social_pb.UpdateFollowPrefsRequest.create,
      social_pb.UpdateFollowPrefsRequest.fromBuffer,
    ),
    'tokuly.social.v1.UpdateFollowPrefsResponse',
    _codec(
      social_pb.UpdateFollowPrefsResponse.create,
      social_pb.UpdateFollowPrefsResponse.fromBuffer,
    ),
  );
  reg(
    'tokuly.stamp.v1.StampLibraryService',
    'CutOutSubject',
    'tokuly.stamp.v1.CutOutSubjectRequest',
    _codec(
      stamp_pb.CutOutSubjectRequest.create,
      stamp_pb.CutOutSubjectRequest.fromBuffer,
    ),
    'tokuly.stamp.v1.CutOutSubjectResponse',
    _codec(
      stamp_pb.CutOutSubjectResponse.create,
      stamp_pb.CutOutSubjectResponse.fromBuffer,
    ),
  );
  reg(
    'tokuly.ask.v1.QuestionBoxService',
    'BlockSender',
    'tokuly.ask.v1.BlockSenderRequest',
    _codec(
      ask_pb.BlockSenderRequest.create,
      ask_pb.BlockSenderRequest.fromBuffer,
    ),
    'tokuly.ask.v1.BlockSenderResponse',
    _codec(
      ask_pb.BlockSenderResponse.create,
      ask_pb.BlockSenderResponse.fromBuffer,
    ),
  );
  reg(
    'tokuly.identity.v1.AuthService',
    'CheckHandle',
    'tokuly.identity.v1.CheckHandleRequest',
    _codec(
      identity_pb.CheckHandleRequest.create,
      identity_pb.CheckHandleRequest.fromBuffer,
    ),
    'tokuly.identity.v1.CheckHandleResponse',
    _codec(
      identity_pb.CheckHandleResponse.create,
      identity_pb.CheckHandleResponse.fromBuffer,
    ),
  );
  reg(
    'tokuly.identity.v1.AuthService',
    'VerifyEmail',
    'tokuly.identity.v1.VerifyEmailRequest',
    _codec(
      identity_pb.VerifyEmailRequest.create,
      identity_pb.VerifyEmailRequest.fromBuffer,
    ),
    'tokuly.identity.v1.VerifyEmailResponse',
    _codec(
      identity_pb.VerifyEmailResponse.create,
      identity_pb.VerifyEmailResponse.fromBuffer,
    ),
  );
  reg(
    'tokuly.geo.v1.LocationService',
    'WatchFriendLocations',
    'tokuly.geo.v1.WatchFriendLocationsRequest',
    _codec(
      geo_pb.WatchFriendLocationsRequest.create,
      geo_pb.WatchFriendLocationsRequest.fromBuffer,
    ),
    'tokuly.geo.v1.WatchFriendLocationsResponse',
    _codec(
      geo_pb.WatchFriendLocationsResponse.create,
      geo_pb.WatchFriendLocationsResponse.fromBuffer,
    ),
  );
  reg(
    'tokuly.geo.v1.LocationService',
    'WatchLiveShare',
    'tokuly.geo.v1.WatchLiveShareRequest',
    _codec(
      geo_pb.WatchLiveShareRequest.create,
      geo_pb.WatchLiveShareRequest.fromBuffer,
    ),
    'tokuly.geo.v1.WatchLiveShareResponse',
    _codec(
      geo_pb.WatchLiveShareResponse.create,
      geo_pb.WatchLiveShareResponse.fromBuffer,
    ),
  );
}

List<Map<String, dynamic>> _loadCaseList() {
  final file = repoFile('sdk/contract/cases.json');
  final document = json.decode(file.readAsStringSync()) as Map<String, dynamic>;
  return (document['cases'] as List).map(_map).toList();
}

Map<String, dynamic> _caseById(List<Map<String, dynamic>> cases, String id) =>
    cases.firstWhere((c) => c['id'] == id);

/// Builds a typed request message from the contract protoJSON body.
GeneratedMessage _typedRequest(
    MockContractServer mock, Map<String, dynamic> item) {
  final requestSpec = _map(item['request']);
  final fullType = mock.requestTypeOf(
      requestSpec['service'] as String, requestSpec['method'] as String);
  final codec = mock.codecs[fullType]!;
  return codec.fromJsonMap(_map(requestSpec['body'] ?? <String, dynamic>{}))
      as GeneratedMessage;
}

void main() {
  group('Connect contract vectors', () {
    for (final useBinary in [true, false]) {
      group(useBinary ? 'binary' : 'json', () {
        late MockContractServer mock;
        late TokulyClient client;
        late List<Map<String, dynamic>> cases;

        setUpAll(() async {
          cases = _loadCaseList();
          mock = await MockContractServer.start(cases: cases, codecs: {});
          _registerCodecs(mock);
          client = TokulyClient(
            baseUrl: mock.baseUrl,
            accessToken: 'contract-token',
            clientPlatform: 'dart-contract-test',
            useBinaryFormat: useBinary,
          );
        });

        tearDownAll(() async {
          client.close();
          await mock.close();
        });

        void checkRequiredHeaders(
            Map<String, dynamic> item, RecordedRequest recorded) {
          final expected =
              ((item['expect'] as Map?)?['requiredRequestHeaders'] as Map?) ??
                  {};
          for (final entry in expected.entries) {
            var want = entry.value as String;
            if (entry.key == 'content-type' && useBinary) {
              want = want
                  .replaceAll('application/json', 'application/proto')
                  .replaceAll(
                      'application/connect+json', 'application/connect+proto');
            }
            expect(recorded.headers[entry.key as String], want,
                reason: 'header ${entry.key} for ${item['id']}');
          }
          expect(recorded.headers['connect-protocol-version'], '1');
        }

        void checkRequestBody(
            Map<String, dynamic> item, RecordedRequest recorded) {
          final requestSpec = _map(item['request']);
          final fullType = mock.requestTypeOf(requestSpec['service'] as String,
              requestSpec['method'] as String);
          final codec = mock.codecs[fullType]!;
          final expected = codec
              .fromJsonMap(_map(requestSpec['body'] ?? <String, dynamic>{}));
          // The mock stores the canonical binary encoding of the decoded
          // request, so this compares real protobuf round-trips byte-exactly
          // (proto3 default omission applies to both sides).
          expect(recorded.bodyBytes, codec.toBuffer(expected),
              reason: 'request body for ${item['id']}');
        }

        test('auth-capabilities-success: empty message, bearer, protoJSON',
            () async {
          final item = _caseById(cases, 'auth-capabilities-success');
          final path = (item['request'] as Map)['path'] as String;
          final response = await client.authService.getAuthCapabilities(
            _typedRequest(mock, item) as identity_pb.GetAuthCapabilitiesRequest,
          );
          final expectedBody = _map((item['response'] as Map)['body'] as Map);
          final expected = identity_pb.GetAuthCapabilitiesResponse.create()
            ..mergeFromProto3Json(expectedBody, ignoreUnknownFields: true);
          expect(response.writeToBuffer(), expected.writeToBuffer());
          final recorded = mock.recorded(path).last;
          expect(recorded.method, 'POST');
          checkRequiredHeaders(item, recorded);
          checkRequestBody(item, recorded);
        });

        test('sign-in-nested-scalars', () async {
          final item = _caseById(cases, 'sign-in-nested-scalars');
          final path = (item['request'] as Map)['path'] as String;
          final response = await client.authService.signIn(
            _typedRequest(mock, item) as identity_pb.SignInRequest,
          );
          final expected = identity_pb.AuthResponse.create()
            ..mergeFromProto3Json(
                _map((item['response'] as Map)['body'] as Map),
                ignoreUnknownFields: true);
          expect(response.writeToBuffer(), expected.writeToBuffer());
          final recorded = mock.recorded(path).last;
          checkRequiredHeaders(item, recorded);
          checkRequestBody(item, recorded);
        });

        test('update-space-well-known-types', () async {
          final item = _caseById(cases, 'update-space-well-known-types');
          final path = (item['request'] as Map)['path'] as String;
          final response = await client.spaceService.updateSpace(
            _typedRequest(mock, item) as spaces_pb.UpdateSpaceRequest,
          );
          final expected = spaces_pb.UpdateSpaceResponse.create()
            ..mergeFromProto3Json(
                _map((item['response'] as Map)['body'] as Map),
                ignoreUnknownFields: true);
          expect(response.writeToBuffer(), expected.writeToBuffer());
          checkRequestBody(item, mock.recorded(path).last);
        });

        test('follow-prefs-int64', () async {
          final item = _caseById(cases, 'follow-prefs-int64');
          final path = (item['request'] as Map)['path'] as String;
          final response = await client.followService.updateFollowPrefs(
            _typedRequest(mock, item) as social_pb.UpdateFollowPrefsRequest,
          );
          final expected = social_pb.UpdateFollowPrefsResponse.create()
            ..mergeFromProto3Json(
                _map((item['response'] as Map)['body'] as Map),
                ignoreUnknownFields: true);
          expect(response.writeToBuffer(), expected.writeToBuffer());
          checkRequestBody(item, mock.recorded(path).last);
        });

        test('cut-out-subject-bytes', () async {
          final item = _caseById(cases, 'cut-out-subject-bytes');
          final path = (item['request'] as Map)['path'] as String;
          final response = await client.stampLibraryService.cutOutSubject(
            _typedRequest(mock, item) as stamp_pb.CutOutSubjectRequest,
          );
          final expected = stamp_pb.CutOutSubjectResponse.create()
            ..mergeFromProto3Json(
                _map((item['response'] as Map)['body'] as Map),
                ignoreUnknownFields: true);
          expect(response.writeToBuffer(), expected.writeToBuffer());
          checkRequestBody(item, mock.recorded(path).last);
        });

        test('block-sender-oneof', () async {
          final item = _caseById(cases, 'block-sender-oneof');
          final path = (item['request'] as Map)['path'] as String;
          final response = await client.questionBoxService.blockSender(
            _typedRequest(mock, item) as ask_pb.BlockSenderRequest,
          );
          final expected = ask_pb.BlockSenderResponse.create()
            ..mergeFromProto3Json(
                _map((item['response'] as Map)['body'] as Map),
                ignoreUnknownFields: true);
          expect(response.writeToBuffer(), expected.writeToBuffer());
          checkRequestBody(item, mock.recorded(path).last);
        });

        test('connect-error keeps code/message/details/reason', () async {
          final item = _caseById(cases, 'connect-error');
          final path = (item['request'] as Map)['path'] as String;
          final request =
              _typedRequest(mock, item) as identity_pb.CheckHandleRequest;
          await expectLater(
            client.authService.checkHandle(request),
            throwsA(isA<TokulyApiException>()
                .having((e) => e.httpStatus, 'httpStatus',
                    (item['expect'] as Map)['status'])
                .having((e) => e.code, 'code', TokulyCode.resourceExhausted)
                .having((e) => e.codeName, 'codeName', 'resource_exhausted')
                .having((e) => e.message, 'message',
                    (item['expect'] as Map)['message'])
                .having((e) => e.reason, 'reason',
                    (item['expect'] as Map)['reason'])),
          );
          final recorded = mock.recorded(path).last;
          try {
            await client.authService.checkHandle(request);
          } on TokulyApiException catch (e) {
            expect(e.details.single['type'], 'google.protobuf.StringValue');
            expect(e.details.single['value'], 'RATE_LIMITED');
            expect(e.metadata['x-tokuly-error'], 'RATE_LIMITED');
          }
          checkRequestBody(item, recorded);
        });

        test('non-json-error keeps status and raw body', () async {
          final item = _caseById(cases, 'non-json-error');
          final request =
              _typedRequest(mock, item) as identity_pb.VerifyEmailRequest;
          try {
            await client.authService.verifyEmail(request);
            fail('expected TokulyApiException');
          } on TokulyApiException catch (e) {
            expect(e.httpStatus, (item['expect'] as Map)['status']);
            expect(e.rawBody, (item['expect'] as Map)['rawBody']);
            expect(e.message, contains('bad gateway'));
          }
        });

        test('watch-friend-locations-stream yields frames then ends', () async {
          final item = _caseById(cases, 'watch-friend-locations-stream');
          final path = (item['request'] as Map)['path'] as String;
          final stream = client.locationService.watchFriendLocations(
            _typedRequest(mock, item) as geo_pb.WatchFriendLocationsRequest,
          );
          final messages = await stream.toList();
          final expectedMessages =
              ((item['response'] as Map)['stream'] as Map)['messages'] as List;
          expect(messages, hasLength(expectedMessages.length));
          for (var i = 0; i < messages.length; i++) {
            final expected = geo_pb.WatchFriendLocationsResponse.create()
              ..mergeFromProto3Json(expectedMessages[i] as Map,
                  ignoreUnknownFields: true);
            expect(messages[i].writeToBuffer(), expected.writeToBuffer(),
                reason: 'stream message $i');
          }
          final recorded = mock.recorded(path).last;
          checkRequiredHeaders(item, recorded);
          checkRequestBody(item, recorded);
        });

        test('watch-live-share-stream-error surfaces end-frame error',
            () async {
          final item = _caseById(cases, 'watch-friend-locations-stream-error');
          final expectSpec = _map(item['expect'] as Map);
          try {
            await client.locationService
                .watchLiveShare(
                  _typedRequest(mock, item) as geo_pb.WatchLiveShareRequest,
                )
                .toList();
            fail('expected TokulyApiException');
          } on TokulyApiException catch (e) {
            expect(e.code, TokulyCode.permissionDenied);
            expect(e.codeName, expectSpec['code']);
            expect(e.message, expectSpec['message']);
          }
        });
      });
    }
  });
}

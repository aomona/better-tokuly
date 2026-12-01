/// Shared helpers for the Tokuly Dart SDK tests.
///
/// Tests run locally with no Tokuly credentials: contract vectors are read
/// from `sdk/contract/cases.json` (shared with every language SDK) and served
/// by an in-process [MockContractServer] that implements the Connect protocol
/// (unary JSON/proto, enveloped server-streaming frames, error mapping).
library;

import 'dart:convert';
import 'dart:io';

/// Resolves a repository-relative file (e.g. `sdk/contract/cases.json`).
///
/// `dart test` compiles tests into a temporary directory, so this resolves
/// from the current working directory instead of [Platform.script]: it works
/// both when tests run from the package root (`sdk/dart`) and from the
/// repository root.
File repoFile(String relativePath) {
  final normalized = relativePath.startsWith('sdk/')
      ? relativePath.substring(4)
      : relativePath;
  var dir = Directory.current;
  for (var i = 0; i < 10; i++) {
    final asRepoRoot = File('${dir.path}/sdk/$normalized');
    if (asRepoRoot.existsSync()) return asRepoRoot;
    final direct = File('${dir.path}/$normalized');
    // Running from `sdk/dart`: `../contract/cases.json`-style lookup where
    // [relativePath] is `sdk/contract/cases.json` also resolves one level up.
    if (direct.existsSync()) return direct;
    final parent = dir.parent;
    if (parent.path == dir.path) break;
    dir = parent;
  }
  throw StateError(
      'cannot locate $relativePath from ${Directory.current.path}');
}

/// Envelope flags for Connect streaming frames.
const int flagData = 0x00;
const int flagEndStream = 0x02;

/// Encodes one Connect envelope frame.
List<int> frame(int flags, List<int> payload) {
  final out = List<int>.filled(5 + payload.length, 0);
  out[0] = flags;
  out[1] = (payload.length >> 24) & 0xFF;
  out[2] = (payload.length >> 16) & 0xFF;
  out[3] = (payload.length >> 8) & 0xFF;
  out[4] = payload.length & 0xFF;
  out.setRange(5, out.length, payload);
  return out;
}

/// Decodes all complete frames in [bytes]; throws on trailing garbage.
List<({int flags, List<int> payload})> decodeFrames(List<int> bytes) {
  final frames = <({int flags, List<int> payload})>[];
  var offset = 0;
  while (offset < bytes.length) {
    if (bytes.length - offset < 5) {
      throw StateError('truncated envelope header');
    }
    final flags = bytes[offset];
    final length = (bytes[offset + 1] << 24) |
        (bytes[offset + 2] << 16) |
        (bytes[offset + 3] << 8) |
        bytes[offset + 4];
    if (bytes.length - offset - 5 < length) {
      throw StateError('truncated envelope payload');
    }
    frames.add((
      flags: flags,
      payload: bytes.sublist(offset + 5, offset + 5 + length),
    ));
    offset += 5 + length;
  }
  return frames;
}

/// A request observed by [MockContractServer].
class RecordedRequest {
  final String method;
  final String path;
  final Map<String, String> headers;
  final List<int> bodyBytes;

  RecordedRequest({
    required this.method,
    required this.path,
    required this.headers,
    required this.bodyBytes,
  });
}

/// Message-codec registry entry used by the mock server.
class MessageCodecs {
  /// Parses a protoJSON document into a message.
  final dynamic Function(Map<String, dynamic> json) fromJsonMap;

  /// Serializes a message to protoJSON map.
  final Map<String, dynamic> Function(dynamic message) toJsonMap;

  /// Serializes a message to protobuf binary.
  final List<int> Function(dynamic message) toBuffer;

  /// Parses protobuf binary into a message.
  final dynamic Function(List<int> bytes) fromBuffer;

  const MessageCodecs({
    required this.fromJsonMap,
    required this.toJsonMap,
    required this.toBuffer,
    required this.fromBuffer,
  });
}

/// Minimal Connect-protocol mock HTTP server driven by contract cases.
///
/// Routing is by request path. Requests are decoded with the real generated
/// protobuf classes ([codecs] keyed by fully-qualified message name) and
/// responses are encoded the same way, so the suite verifies genuine
/// protobuf round-trips rather than string plumbing.
class MockContractServer {
  final HttpServer _server;
  final List<Map<String, dynamic>> cases;
  final Map<String, MessageCodecs> codecs;
  final List<RecordedRequest> requests = [];

  MockContractServer._(this._server, this.cases, this.codecs);

  static Future<MockContractServer> start({
    required List<Map<String, dynamic>> cases,
    required Map<String, MessageCodecs> codecs,
  }) async {
    final server = await HttpServer.bind(InternetAddress.loopbackIPv4, 0);
    final mock = MockContractServer._(server, cases, codecs);
    server.listen(mock._handle);
    return mock;
  }

  int get port => _server.port;

  String get baseUrl => 'http://127.0.0.1:$port';

  Future<void> close() => _server.close(force: true);

  List<RecordedRequest> recorded(String path) =>
      requests.where((r) => r.path == path).toList();

  Future<void> _handle(HttpRequest http) async {
    final path = http.uri.path;
    if (path == '/__contract/hang') {
      await Future<void>.delayed(const Duration(seconds: 5));
      http.response
        ..statusCode = 200
        ..headers.contentType = ContentType.json
        ..write('{}');
      await http.response.close();
      return;
    }
    final match = cases.where(
      (c) => (c['request'] as Map)['path'] == path,
    );
    if (match.isEmpty) {
      http.response
        ..statusCode = 404
        ..write('no contract case for $path');
      await http.response.close();
      return;
    }
    final item = match.first;
    final requestSpec = Map<String, dynamic>.from(item['request'] as Map);
    final responseSpec = Map<String, dynamic>.from(item['response'] as Map);

    final bodyBytes = await http
        .fold<List<int>>(<int>[], (list, chunk) => list..addAll(chunk));
    final headers = <String, String>{};
    http.headers.forEach((name, values) {
      headers[name.toLowerCase()] = values.join(', ');
    });
    requests.add(RecordedRequest(
      method: http.method,
      path: path,
      headers: headers,
      bodyBytes: bodyBytes,
    ));

    final contentType = headers['content-type'] ?? '';
    final binary = contentType.contains('proto');

    dynamic decodeRequest(String fullType, List<int> bytes, bool enveloped) {
      final codec = codecs[fullType]!;
      if (enveloped) {
        final frames = decodeFrames(bytes);
        if (frames.length != 1 || frames.single.flags != flagData) {
          throw StateError('expected a single data envelope for $path');
        }
        final payload = frames.single.payload;
        return binary
            ? codec.fromBuffer(payload)
            : codec.fromJsonMap(
                json.decode(utf8.decode(payload)) as Map<String, dynamic>);
      }
      return binary
          ? codec.fromBuffer(bytes)
          : codec.fromJsonMap(
              json.decode(utf8.decode(bytes)) as Map<String, dynamic>);
    }

    final service = requestSpec['service'] as String;
    final method = requestSpec['method'] as String;
    // The request type is resolved from the shared catalog registry held by
    // the test via [codecs]; the key below is informational only.
    final requestKey = '$service/$method/request';

    try {
      final isStream = responseSpec.containsKey('stream');
      final rpcKind = isStream ? 'stream' : 'unary';
      final requestMessage = decodeRequest(
        _requestTypeOf(item, requestKey),
        bodyBytes,
        isStream || contentType.contains('connect+'),
      );
      // Store the canonical binary form for byte-exact assertions.
      final codec = codecs[_requestTypeOf(item, requestKey)]!;
      requests.last.bodyBytes.clear();
      requests.last.bodyBytes.addAll(codec.toBuffer(requestMessage));
      if (rpcKind == 'stream') {
        await _respondStream(http, item, binary);
      } else {
        await _respondUnary(http, item, binary);
      }
    } catch (e) {
      http.response
        ..statusCode = 500
        ..write('mock failure for $path: $e');
      await http.response.close();
    }
  }

  String _requestTypeOf(Map<String, dynamic> item, String requestKey) {
    final override = _requestTypes[requestKey];
    if (override == null) {
      throw StateError('no request codec registered for $requestKey');
    }
    return override;
  }

  /// Fully-qualified request message type per `Service/Method`.
  final Map<String, String> _requestTypes = {};

  /// Public lookup used by tests to build typed requests.
  String requestTypeOf(String service, String method) => _requestTypeOf({
        'request': {'service': service, 'method': method}
      }, '$service/$method/request');

  void registerRequestType(String service, String method, String fullType) {
    _requestTypes['$service/$method/request'] = fullType;
  }

  Future<void> _respondUnary(
      HttpRequest http, Map<String, dynamic> item, bool binary) async {
    final responseSpec = Map<String, dynamic>.from(item['response'] as Map);
    final headers = Map<String, String>.from(
        (responseSpec['headers'] as Map?) ?? <String, dynamic>{});
    if (responseSpec.containsKey('bodyText')) {
      http.response.statusCode = responseSpec['status'] as int? ?? 200;
      headers.forEach(http.response.headers.set);
      http.response.write(responseSpec['bodyText']);
      await http.response.close();
      return;
    }
    final body = responseSpec['body'] as Map<String, dynamic>?;
    final isError = body != null && body.containsKey('code');
    http.response.statusCode = responseSpec['status'] as int? ?? 200;
    headers.forEach(http.response.headers.set);
    if (isError) {
      http.response.write(json.encode(body));
      await http.response.close();
      return;
    }
    final service = (item['request'] as Map)['service'] as String;
    final method = (item['request'] as Map)['method'] as String;
    final codec = codecs[_responseTypeOf(service, method)]!;
    final message = codec
        .fromJsonMap(Map<String, dynamic>.from(body ?? <String, dynamic>{}));
    if (binary) {
      http.response.headers.contentType =
          ContentType.parse('application/proto');
      http.response.add(codec.toBuffer(message));
    } else {
      http.response.headers.contentType = ContentType.json;
      http.response.write(json.encode(codec.toJsonMap(message)));
    }
    await http.response.close();
  }

  Future<void> _respondStream(
      HttpRequest http, Map<String, dynamic> item, bool binary) async {
    final responseSpec = Map<String, dynamic>.from(item['response'] as Map);
    final stream = Map<String, dynamic>.from(responseSpec['stream'] as Map);
    final service = (item['request'] as Map)['service'] as String;
    final method = (item['request'] as Map)['method'] as String;
    final codec = codecs[_responseTypeOf(service, method)]!;
    http.response.statusCode = 200;
    http.response.headers.contentType = ContentType.parse(
        binary ? 'application/connect+proto' : 'application/connect+json');
    for (final messageJson in (stream['messages'] as List? ?? [])) {
      final message =
          codec.fromJsonMap(Map<String, dynamic>.from(messageJson as Map));
      final payload = binary
          ? codec.toBuffer(message)
          : utf8.encode(json.encode(codec.toJsonMap(message)));
      http.response.add(frame(flagData, payload));
      await http.response.flush();
    }
    final end = Map<String, dynamic>.from(stream['end'] as Map? ?? {});
    http.response.add(frame(flagEndStream, utf8.encode(json.encode(end))));
    await http.response.close();
  }

  final Map<String, String> _responseTypes = {};

  void registerResponseType(String service, String method, String fullType) {
    _responseTypes['$service/$method'] = fullType;
  }

  String _responseTypeOf(String service, String method) {
    final type = _responseTypes['$service/$method'];
    if (type == null) {
      throw StateError('no response codec registered for $service/$method');
    }
    return type;
  }
}

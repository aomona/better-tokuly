/// Connect-protocol transport for unary and server-streaming RPCs.
///
/// Wire format (Connect protocol, compatible with the reference mock server
/// in `sdk/contract` and the TypeScript SDK):
///
/// * Unary binary: `POST {base}{path}` with `content-type: application/proto`
///   and the raw protobuf bytes as the body.
/// * Unary JSON: `content-type: application/json` with protoJSON
///   (lowerCamelCase) as the body.
/// * Server streaming: `content-type: application/connect+proto` or
///   `application/connect+json`. The request is a single 5-byte enveloped
///   frame (`0x00` + big-endian length + payload) and the response is a
///   sequence of data frames (`0x00`) terminated by an end frame (`0x02`)
///   whose payload is the JSON `EndStreamResponse`. Frames are decoded
///   incrementally as bytes arrive; the SDK never buffers a stream to
///   completion before yielding messages.
library;

import 'dart:async';
import 'dart:convert';
import 'dart:typed_data';

import 'package:http/http.dart' as http;
import 'package:protobuf/protobuf.dart';

import 'errors.dart';
import 'options.dart';

/// Envelope flags for Connect streaming frames.
const int _flagData = 0x00;
const int _flagEndStream = 0x02;

/// Low-level Connect transport shared by every generated service client.
///
/// JSON mode always uses proto3 JSON (`toProto3Json`/`mergeFromProto3Json`):
/// lowerCamelCase names, enums as names, `int64` as strings, `bytes` as
/// base64, `Timestamp` as RFC 3339. The legacy tag-numbered `writeToJson`
/// encoding of `package:protobuf` is never placed on the wire.
class ConnectTransport {
  final TokulyClientOptions options;
  final http.Client httpClient;
  final Uri _baseUri;

  ConnectTransport(this.options, {http.Client? httpClient})
      : httpClient = httpClient ?? options.httpClient ?? http.Client(),
        _baseUri = Uri.parse(
          options.baseUrl.endsWith('/')
              ? options.baseUrl.substring(0, options.baseUrl.length - 1)
              : options.baseUrl,
        );

  /// Calls a unary RPC and decodes the response into [TResp].
  Future<TResp>
      unary<TReq extends GeneratedMessage, TResp extends GeneratedMessage>({
    required String path,
    required TReq request,
    required TResp Function() createResponse,
    required TResp Function(List<int> bytes) fromBuffer,
    Map<String, String>? headers,
    Duration? timeout,
  }) async {
    final useBinary = options.useBinaryFormat;
    final body = useBinary
        ? request.writeToBuffer()
        : utf8.encode(json.encode(request.toProto3Json()));
    late http.Response response;
    try {
      response = await _post(
        path,
        body: body,
        contentType: useBinary ? 'application/proto' : 'application/json',
        headers: headers,
        timeout: timeout ?? options.timeout,
      );
    } on TimeoutException {
      throw TokulyApiException(
        httpStatus: 0,
        code: TokulyCode.deadlineExceeded,
        codeName: 'deadline_exceeded',
        message: 'request to $path timed out',
        path: path,
      );
    } catch (e) {
      if (e is TokulyApiException) rethrow;
      throw TokulyApiException(
        httpStatus: 0,
        code: TokulyCode.unavailable,
        codeName: 'unavailable',
        message: 'request to $path failed: $e',
        path: path,
      );
    }
    final metadata = _metadataOf(response);
    if (response.statusCode < 200 || response.statusCode >= 300) {
      throw _errorFromBody(
        httpStatus: response.statusCode,
        metadata: metadata,
        bodyBytes: response.bodyBytes,
        path: path,
      );
    }
    try {
      return useBinary
          ? fromBuffer(response.bodyBytes)
          : _parseProto3Json(createResponse, utf8.decode(response.bodyBytes),
              path, response.statusCode, metadata);
    } on TokulyApiException {
      rethrow;
    } catch (e) {
      throw TokulyApiException(
        httpStatus: response.statusCode,
        code: TokulyCode.unknown,
        codeName: '',
        message: 'failed to decode $path response: $e',
        metadata: metadata,
        path: path,
      );
    }
  }

  /// Calls a server-streaming RPC, yielding each message incrementally.
  ///
  /// Failures — including an error carried by the terminal end frame — are
  /// thrown from the stream as [TokulyApiException]. Cancel the subscription
  /// to stop consuming; apply [Stream.timeout] for deadlines.
  Stream<TResp> serverStream<TReq extends GeneratedMessage,
      TResp extends GeneratedMessage>({
    required String path,
    required TReq request,
    required TResp Function() createResponse,
    required TResp Function(List<int> bytes) fromBuffer,
    Map<String, String>? headers,
  }) async* {
    final useBinary = options.useBinaryFormat;
    final payload = useBinary
        ? request.writeToBuffer()
        : utf8.encode(json.encode(request.toProto3Json()));
    final envelope = _frame(_flagData, payload);
    final httpRequest = http.Request(
      'POST',
      _baseUri.resolve(path.startsWith('/') ? path.substring(1) : path),
    );
    httpRequest.headers.addAll(await _headers(
      useBinary ? 'application/connect+proto' : 'application/connect+json',
      extra: headers,
    ));
    httpRequest.bodyBytes = envelope;

    late http.StreamedResponse response;
    try {
      response = await httpClient.send(httpRequest);
    } catch (e) {
      throw TokulyApiException(
        httpStatus: 0,
        code: TokulyCode.unavailable,
        codeName: 'unavailable',
        message: 'request to $path failed: $e',
        path: path,
      );
    }
    final metadata = _metadataOfStreamed(response);
    if (response.statusCode < 200 || response.statusCode >= 300) {
      final bodyBytes = await response.stream
          .fold<BytesBuilder>(BytesBuilder(), (b, chunk) => b..add(chunk))
          .then((b) => b.takeBytes());
      throw _errorFromBody(
        httpStatus: response.statusCode,
        metadata: metadata,
        bodyBytes: bodyBytes,
        path: path,
      );
    }

    final buffer = BytesBuilder();
    await for (final chunk in response.stream) {
      buffer.add(chunk);
      while (true) {
        final bytes = buffer.toBytes();
        if (bytes.length < 5) break;
        final flags = bytes[0];
        final length =
            ByteData.sublistView(bytes, 1, 5).getUint32(0, Endian.big);
        if (bytes.length < 5 + length) break;
        final framePayload = bytes.sublist(5, 5 + length);
        // Retain any bytes after the consumed frame.
        buffer.clear();
        if (bytes.length > 5 + length) {
          buffer.add(bytes.sublist(5 + length));
        }
        if (flags == _flagData) {
          try {
            yield useBinary
                ? fromBuffer(framePayload)
                : _parseProto3Json(createResponse, utf8.decode(framePayload),
                    path, response.statusCode, metadata);
          } catch (e) {
            throw TokulyApiException(
              httpStatus: response.statusCode,
              code: TokulyCode.unknown,
              codeName: '',
              message: 'failed to decode $path stream message: $e',
              metadata: metadata,
              path: path,
            );
          }
        } else if (flags == _flagEndStream) {
          final end = json.decode(utf8.decode(framePayload));
          if (end is Map<String, dynamic> && end['error'] != null) {
            final error = end['error'];
            throw TokulyApiException.fromEndStreamError(
              httpStatus: response.statusCode,
              metadata: metadata,
              error: error is Map
                  ? Map<String, dynamic>.from(error)
                  : {'message': error.toString()},
              path: path,
            );
          }
          return;
        } else {
          throw TokulyApiException(
            httpStatus: response.statusCode,
            code: TokulyCode.unknown,
            codeName: '',
            message:
                'unsupported Connect envelope flags 0x${flags.toRadixString(16)} for $path',
            metadata: metadata,
            path: path,
          );
        }
      }
    }
    // A well-formed Connect stream always ends with an end frame; a bare
    // EOF is treated as a truncated stream.
    throw TokulyApiException(
      httpStatus: response.statusCode,
      code: TokulyCode.unknown,
      codeName: '',
      message: 'Connect stream for $path ended without an end frame',
      metadata: metadata,
      path: path,
    );
  }

  static TResp _parseProto3Json<TResp extends GeneratedMessage>(
    TResp Function() create,
    String text,
    String path,
    int httpStatus,
    Map<String, String> metadata,
  ) {
    try {
      final message = create()
        ..mergeFromProto3Json(json.decode(text), ignoreUnknownFields: true);
      return message;
    } catch (e) {
      throw TokulyApiException(
        httpStatus: httpStatus,
        code: TokulyCode.unknown,
        codeName: '',
        message: 'failed to decode $path protoJSON response: $e',
        metadata: metadata,
        path: path,
      );
    }
  }

  /// Wraps [payload] in a 5-byte Connect envelope frame.
  static Uint8List frame(int flags, List<int> payload) =>
      _frame(flags, payload);

  static Uint8List _frame(int flags, List<int> payload) {
    final out = Uint8List(5 + payload.length);
    out[0] = flags;
    ByteData.sublistView(out, 1, 5).setUint32(0, payload.length, Endian.big);
    out.setRange(5, out.length, payload);
    return out;
  }

  Future<http.Response> _post(
    String path, {
    required List<int> body,
    required String contentType,
    Map<String, String>? headers,
    Duration? timeout,
  }) async {
    final uri =
        _baseUri.resolve(path.startsWith('/') ? path.substring(1) : path);
    Future<http.Response> send() async => httpClient.post(
          uri,
          headers: {
            ...await _headers(contentType, extra: headers),
          },
          body: body,
        );
    final future = send();
    return timeout == null ? future : future.timeout(timeout);
  }

  Future<Map<String, String>> _headers(String contentType,
      {Map<String, String>? extra}) async {
    final headers = <String, String>{
      'content-type': contentType,
      'connect-protocol-version': '1',
    };
    final token = options.accessTokenProvider != null
        ? await options.accessTokenProvider!()
        : options.accessToken;
    if (token != null && token.isNotEmpty) {
      headers['authorization'] = 'Bearer $token';
    }
    if (options.clientPlatform != null) {
      headers['x-tokuly-client'] = options.clientPlatform!;
    }
    if (options.headers != null) headers.addAll(options.headers!);
    if (extra != null) headers.addAll(extra);
    return headers;
  }

  static Map<String, String> _metadataOf(http.Response response) {
    final metadata = <String, String>{};
    response.headers.forEach((k, v) => metadata[k.toLowerCase()] = v);
    return metadata;
  }

  static Map<String, String> _metadataOfStreamed(
      http.StreamedResponse response) {
    final metadata = <String, String>{};
    response.headers.forEach((k, v) => metadata[k.toLowerCase()] = v);
    return metadata;
  }

  TokulyApiException _errorFromBody({
    required int httpStatus,
    required Map<String, String> metadata,
    required List<int> bodyBytes,
    required String path,
  }) {
    if (bodyBytes.isEmpty) {
      return TokulyApiException(
        httpStatus: httpStatus,
        code: TokulyCode.fromHttpStatus(httpStatus),
        codeName: '',
        message: 'request to $path failed with HTTP $httpStatus',
        metadata: metadata,
        reason: _header(metadata, 'x-tokuly-error'),
        rawBody: '',
        path: path,
      );
    }
    try {
      final decoded = json.decode(utf8.decode(bodyBytes));
      if (decoded is Map<String, dynamic> &&
          (decoded.containsKey('code') || decoded.containsKey('message'))) {
        return TokulyApiException.fromErrorBody(
          httpStatus: httpStatus,
          metadata: metadata,
          body: decoded,
          path: path,
        );
      }
      return TokulyApiException.fromRawBody(
        httpStatus: httpStatus,
        metadata: metadata,
        rawBody: utf8.decode(bodyBytes, allowMalformed: true),
        path: path,
      );
    } catch (_) {
      return TokulyApiException.fromRawBody(
        httpStatus: httpStatus,
        metadata: metadata,
        rawBody: _safeLatin1(bodyBytes),
        path: path,
      );
    }
  }

  static String? _header(Map<String, String> metadata, String name) {
    if (metadata.containsKey(name)) return metadata[name];
    for (final entry in metadata.entries) {
      if (entry.key.toLowerCase() == name) return entry.value;
    }
    return null;
  }

  static String _safeLatin1(List<int> bytes) {
    try {
      return utf8.decode(bytes, allowMalformed: true);
    } catch (_) {
      return latin1.decode(bytes, allowInvalid: true);
    }
  }
}

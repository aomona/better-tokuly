/// Connect error codes and the SDK exception type.
///
/// A Tokuly API failure is never returned as a normal value: unary failures
/// throw [TokulyApiException], and server-streaming failures throw it from
/// the returned [Stream]. Every field the wire protocol carries (HTTP status,
/// Connect `code`/`message`/`details`, response metadata, `x-tokuly-error`,
/// raw non-JSON bodies) is preserved on the exception.
library;

/// Connect protocol error codes (wire values are snake_case strings).
enum TokulyCode {
  canceled('canceled'),
  unknown('unknown'),
  invalidArgument('invalid_argument'),
  deadlineExceeded('deadline_exceeded'),
  notFound('not_found'),
  alreadyExists('already_exists'),
  permissionDenied('permission_denied'),
  resourceExhausted('resource_exhausted'),
  failedPrecondition('failed_precondition'),
  aborted('aborted'),
  outOfRange('out_of_range'),
  unimplemented('unimplemented'),
  internal('internal'),
  unavailable('unavailable'),
  dataLoss('data_loss'),
  unauthenticated('unauthenticated');

  /// The snake_case value used in Connect JSON error bodies.
  final String wireValue;
  const TokulyCode(this.wireValue);

  /// Parses a Connect JSON `code` value; unknown strings map to
  /// [TokulyCode.unknown] while keeping the raw value on the exception.
  static TokulyCode fromWireValue(String? value) {
    if (value == null) return TokulyCode.unknown;
    for (final code in TokulyCode.values) {
      if (code.wireValue == value) return code;
    }
    return TokulyCode.unknown;
  }

  /// Best-effort mapping from an HTTP status to a Connect code, used only
  /// when the error body carries no machine-readable `code` (for example a
  /// non-JSON gateway response).
  static TokulyCode fromHttpStatus(int status) {
    switch (status) {
      case 400:
        return TokulyCode.invalidArgument;
      case 401:
        return TokulyCode.unauthenticated;
      case 403:
        return TokulyCode.permissionDenied;
      case 404:
        return TokulyCode.unimplemented;
      case 408:
        return TokulyCode.canceled;
      case 409:
        return TokulyCode.alreadyExists;
      case 429:
        return TokulyCode.resourceExhausted;
      case 502:
      case 503:
        return TokulyCode.unavailable;
      case 504:
        return TokulyCode.deadlineExceeded;
      default:
        return TokulyCode.unknown;
    }
  }
}

/// Machine-readable failure of a Tokuly RPC.
///
/// Implements [Exception] so call sites can `on TokulyApiException catch (e)`
/// and branch on [code], [httpStatus] or [reason].
class TokulyApiException implements Exception {
  /// HTTP status of the RPC response.
  final int httpStatus;

  /// Parsed Connect error code ([TokulyCode.unknown] when absent/unparsable).
  final TokulyCode code;

  /// Raw `code` string from the wire (e.g. `"resource_exhausted"`).
  /// Empty when the response carried no code.
  final String codeName;

  /// Human-readable error message.
  final String message;

  /// Decoded Connect error `details` (usually `google.protobuf.Any` JSON
  /// objects of the shape `{type, value, ...}`). Empty when absent.
  final List<Map<String, dynamic>> details;

  /// Lower-cased response headers (response metadata).
  final Map<String, String> metadata;

  /// Value of the `x-tokuly-error` response header, when present.
  /// This is the machine-readable Tokuly reason (e.g. `HANDLE_TAKEN`).
  final String? reason;

  /// Raw response body for non-JSON error responses (e.g. a gateway that
  /// answers with plain text). Null for structured Connect errors.
  final String? rawBody;

  /// `CONNECT_PATH` of the failed RPC (e.g. `/tokuly.identity.v1.AuthService/CheckHandle`).
  final String? path;

  const TokulyApiException({
    required this.httpStatus,
    required this.code,
    required this.codeName,
    required this.message,
    this.details = const [],
    this.metadata = const {},
    this.reason,
    this.rawBody,
    this.path,
  });

  /// Builds an exception from a non-2xx Connect JSON error response.
  factory TokulyApiException.fromErrorBody({
    required int httpStatus,
    required Map<String, String> metadata,
    required dynamic body,
    String? path,
  }) {
    final reason = _headerLookup(metadata, 'x-tokuly-error');
    if (body is Map<String, dynamic>) {
      final codeName = body['code']?.toString() ?? '';
      final details = body['details'];
      return TokulyApiException(
        httpStatus: httpStatus,
        code: TokulyCode.fromWireValue(body['code']?.toString()),
        codeName: codeName,
        message: body['message']?.toString() ?? '',
        details: details is List
            ? details
                .whereType<Map>()
                .map((e) => Map<String, dynamic>.from(e))
                .toList()
            : const [],
        metadata: metadata,
        reason: reason,
        path: path,
      );
    }
    return TokulyApiException(
      httpStatus: httpStatus,
      code: TokulyCode.fromHttpStatus(httpStatus),
      codeName: '',
      message: body?.toString() ?? '',
      metadata: metadata,
      reason: reason,
      rawBody: body is String ? body : null,
      path: path,
    );
  }

  /// Builds an exception for a non-JSON error body (gateway/proxy errors).
  factory TokulyApiException.fromRawBody({
    required int httpStatus,
    required Map<String, String> metadata,
    required String rawBody,
    String? path,
  }) {
    return TokulyApiException(
      httpStatus: httpStatus,
      code: TokulyCode.fromHttpStatus(httpStatus),
      codeName: '',
      message: rawBody,
      metadata: metadata,
      reason: _headerLookup(metadata, 'x-tokuly-error'),
      rawBody: rawBody,
      path: path,
    );
  }

  /// Builds an exception from a Connect end-stream error frame.
  factory TokulyApiException.fromEndStreamError({
    required int httpStatus,
    required Map<String, String> metadata,
    required Map<String, dynamic> error,
    String? path,
  }) {
    final codeName = error['code']?.toString() ?? '';
    final details = error['details'];
    return TokulyApiException(
      httpStatus: httpStatus,
      code: TokulyCode.fromWireValue(error['code']?.toString()),
      codeName: codeName,
      message: error['message']?.toString() ?? '',
      details: details is List
          ? details
              .whereType<Map>()
              .map((e) => Map<String, dynamic>.from(e))
              .toList()
          : const [],
      metadata: metadata,
      reason: _headerLookup(metadata, 'x-tokuly-error'),
      path: path,
    );
  }

  static String? _headerLookup(Map<String, String> metadata, String name) {
    if (metadata.containsKey(name)) return metadata[name];
    final lower = name.toLowerCase();
    for (final entry in metadata.entries) {
      if (entry.key.toLowerCase() == lower) return entry.value;
    }
    return null;
  }

  @override
  String toString() {
    final buffer = StringBuffer('TokulyApiException(');
    buffer.write('httpStatus: $httpStatus, ');
    buffer.write('code: ${codeName.isEmpty ? code.name : codeName}, ');
    buffer.write('message: $message');
    if (reason != null) buffer.write(', reason: $reason');
    if (path != null) buffer.write(', path: $path');
    buffer.write(')');
    return buffer.toString();
  }
}

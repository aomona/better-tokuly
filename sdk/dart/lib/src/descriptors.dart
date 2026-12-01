/// Compiler-derived service/RPC metadata shared by generated clients.
///
/// Instances are generated from `sdk/catalog/rpcs.json` (which itself is
/// produced from the protobuf `FileDescriptorSet`, never from `.proto` text
/// parsing), so the full API surface stays in sync with the descriptors.
library;

/// Streaming kind of an RPC.
enum TokulyMethodKind {
  /// Single request, single response.
  unary,

  /// Single request, streamed responses.
  serverStreaming,
}

/// Descriptor for one RPC of a service.
class TokulyMethodDescriptor {
  /// RPC name as declared in proto (e.g. `SignUp`).
  final String name;

  /// lowerCamelCase Dart method name (e.g. `signUp`).
  final String dartName;

  /// Fully-qualified `Service/Method` name.
  final String fullName;

  /// Connect path (e.g. `/tokuly.identity.v1.AuthService/SignUp`).
  final String path;

  /// Streaming kind.
  final TokulyMethodKind kind;

  /// Fully-qualified proto message name of the request.
  final String requestType;

  /// Fully-qualified proto message name of the response.
  final String responseType;

  /// Whether the RPC is marked deprecated in proto.
  final bool deprecated;

  const TokulyMethodDescriptor({
    required this.name,
    required this.dartName,
    required this.fullName,
    required this.path,
    required this.kind,
    required this.requestType,
    required this.responseType,
    this.deprecated = false,
  });
}

/// Descriptor for one service.
class TokulyServiceDescriptor {
  /// Fully-qualified service name (e.g. `tokuly.identity.v1.AuthService`).
  final String name;

  /// Proto package (e.g. `tokuly.identity.v1`).
  final String package;

  /// Domain segment used to group generated libraries (e.g. `identity`).
  final String domain;

  /// API version segment (e.g. `v1`).
  final String version;

  /// RPCs of this service.
  final List<TokulyMethodDescriptor> methods;

  const TokulyServiceDescriptor({
    required this.name,
    required this.package,
    required this.domain,
    required this.version,
    required this.methods,
  });

  /// Short service name (e.g. `AuthService`).
  String get shortName => name.split('.').last;
}

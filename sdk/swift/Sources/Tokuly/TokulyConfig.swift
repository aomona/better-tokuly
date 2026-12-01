import Foundation
#if canImport(FoundationNetworking)
import FoundationNetworking
#endif

/// Client configuration for ``TokulyClient``.
///
/// `Sendable` is unchecked only because an injected test/custom `URLSession`
/// cannot be proven `Sendable` on every platform; all other fields are value
/// types and the session is only ever used through thread-safe `URLSession`
/// APIs.
public struct TokulyClientOptions: @unchecked Sendable {
    /// Base URL of the Tokuly API, e.g. `"https://api.tokuly.example"`.
    /// A trailing slash is accepted and stripped.
    public var baseURL: String
    /// How the SDK authenticates. Sent as `Authorization: Bearer <token>`.
    public var credentials: TokulyCredentials
    /// Request timeout in seconds. Applies per RPC (and per streaming call).
    public var timeoutSeconds: TimeInterval
    /// Value sent as the `x-tokuly-client` header (your app name/version).
    public var clientPlatform: String?
    /// Extra headers merged into every request.
    public var extraHeaders: [String: String]
    /// URL session used for transport. Defaults to a ephemeral-free default
    /// session; injectable for tests (`URLProtocol` stubs) and custom TLS.
    public var urlSession: URLSession?

    public init(
        baseURL: String,
        credentials: TokulyCredentials = .none,
        timeoutSeconds: TimeInterval = 30,
        clientPlatform: String? = nil,
        extraHeaders: [String: String] = [:],
        urlSession: URLSession? = nil
    ) {
        self.baseURL = baseURL
        self.credentials = credentials
        self.timeoutSeconds = timeoutSeconds
        self.clientPlatform = clientPlatform
        self.extraHeaders = extraHeaders
        self.urlSession = urlSession
    }
}

/// How the SDK obtains the access token sent as `Authorization: Bearer`.
///
/// The SDK never performs refresh-token rotation itself: `.provider` simply
/// asks your code for the current token before each RPC.
public enum TokulyCredentials: Sendable {
    /// No `Authorization` header is sent.
    case none
    /// A fixed token string.
    case token(String)
    /// A closure returning the current token (or `nil` to skip the header).
    case provider(@Sendable () async throws -> String?)

    /// Resolves the token for one request.
    public func resolve() async throws -> String? {
        switch self {
        case .none:
            return nil
        case .token(let value):
            return value.isEmpty ? nil : value
        case .provider(let resolve):
            let value = try await resolve()
            return (value?.isEmpty == true) ? nil : value
        }
    }
}

/// A successful unary RPC response: the decoded value plus response metadata.
public struct TokulyResponse<Value: Sendable>: Sendable {
    /// The decoded protoJSON response object.
    public var value: Value
    /// Response headers keyed by lowercased field name.
    public var headers: [String: String]
    /// HTTP status code.
    public var statusCode: Int

    public init(value: Value, headers: [String: String], statusCode: Int) {
        self.value = value
        self.headers = headers
        self.statusCode = statusCode
    }
}

/// Compile-time descriptor of one RPC, generated from `sdk/catalog/rpcs.json`.
public struct TokulyMethodDescriptor: Sendable {
    public var name: String
    public var lowerCamelName: String
    public var path: String
    public var kind: TokulyMethodKind
    public var requestType: String
    public var responseType: String

    public init(
        name: String,
        lowerCamelName: String,
        path: String,
        kind: TokulyMethodKind,
        requestType: String,
        responseType: String
    ) {
        self.name = name
        self.lowerCamelName = lowerCamelName
        self.path = path
        self.kind = kind
        self.requestType = requestType
        self.responseType = responseType
    }
}

/// Unary or server-streaming. The Tokuly API currently uses unary plus a small
/// number of server-streaming RPCs; client/bidi streaming would extend this.
public enum TokulyMethodKind: String, Sendable {
    case unary
    case serverStreaming = "server_streaming"
}

/// Compile-time descriptor of one service, generated from
/// `sdk/catalog/rpcs.json`.
public struct TokulyServiceDescriptor: Sendable {
    public var name: String
    public var methods: [TokulyMethodDescriptor]

    public init(name: String, methods: [TokulyMethodDescriptor]) {
        self.name = name
        self.methods = methods
    }
}

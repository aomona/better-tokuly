import Foundation
#if canImport(FoundationNetworking)
import FoundationNetworking
#endif

/// Typed entry point for the Tokuly API.
///
/// ```swift
/// let client = TokulyClient(
///     baseURL: "https://api.tokuly.example",
///     accessToken: ProcessInfo.processInfo.environment["TOKULY_ACCESS_TOKEN"],
///     clientPlatform: "my-swift-app/1.0"
/// )
///
/// // Per-service typed client (generated for every catalog service):
/// let caps = try await client.authService.getAuthCapabilities().value
///
/// // Any service, escaped through the generic client:
/// let response = try await client.service(named: "tokuly.search.v1.SearchService")
///     .call("Search", request: ["query": "tokuly"])
///
/// // Server streaming (AsyncThrowingStream, incremental frames):
/// for try await message in client.locationService.watchFriendLocations() {
///     print(message["location"]["userId"])
/// }
/// ```
///
/// Transport is Connect JSON (protoJSON) over `URLSession`: unary RPCs return
/// ``TokulyResponse`` and server-streaming RPCs return
/// `AsyncThrowingStream`, decoded incrementally. Failures throw
/// ``TokulyError`` with the Connect code/message/details, response metadata,
/// `x-tokuly-error`, and any non-JSON raw body preserved.
/// Unchecked `Sendable`: instances are immutable after `init` (the stored
/// `URLSession` is only used through its own thread-safe APIs).
public final class TokulyClient: @unchecked Sendable {
    /// The effective options (base URL, credentials, timeout, headers).
    public let options: TokulyClientOptions
    private let transport: ConnectTransport

    public init(options: TokulyClientOptions) {
        self.options = options
        self.transport = ConnectTransport(options: options)
    }

    /// Convenience initializer for the common case.
    ///
    /// - Parameters:
    ///   - baseURL: API base URL; a trailing slash is stripped.
    ///   - accessToken: Fixed bearer token, or `nil` for unauthenticated calls.
    ///   - accessTokenProvider: Closure returning the current token per
    ///     request; takes precedence over `accessToken` when both are given.
    ///   - timeoutSeconds: Per-RPC timeout.
    ///   - clientPlatform: Sent as `x-tokuly-client`.
    ///   - extraHeaders: Merged into every request.
    ///   - urlSession: Custom session (tests, pinned TLS, ...).
    public convenience init(
        baseURL: String,
        accessToken: String? = nil,
        accessTokenProvider: (@Sendable () async throws -> String?)? = nil,
        timeoutSeconds: TimeInterval = 30,
        clientPlatform: String? = nil,
        extraHeaders: [String: String] = [:],
        urlSession: URLSession? = nil
    ) {
        let credentials: TokulyCredentials
        if let accessTokenProvider {
            credentials = .provider(accessTokenProvider)
        } else if let accessToken {
            credentials = .token(accessToken)
        } else {
            credentials = .none
        }
        self.init(options: TokulyClientOptions(
            baseURL: baseURL,
            credentials: credentials,
            timeoutSeconds: timeoutSeconds,
            clientPlatform: clientPlatform,
            extraHeaders: extraHeaders,
            urlSession: urlSession
        ))
    }

    // MARK: - Low-level escape hatch

    /// Calls any unary RPC by fully-qualified service and method name.
    ///
    /// `service` is the fully-qualified name (e.g.
    /// `"tokuly.identity.v1.AuthService"`), `method` the proto method name
    /// (e.g. `"CheckHandle"`); the request is posted to
    /// `POST {baseURL}/{service}/{method}`.
    public func unary(
        service: String,
        method: String,
        request: ProtoJSONObject = [:]
    ) async throws -> TokulyResponse<ProtoJSONObject> {
        try await transport.unary(service: service, method: method, request: request)
    }

    /// Calls any server-streaming RPC, yielding each message incrementally.
    public func stream(
        service: String,
        method: String,
        request: ProtoJSONObject = [:]
    ) -> AsyncThrowingStream<ProtoJSONObject, Error> {
        transport.stream(service: service, method: method, request: request)
    }

    /// Returns the generic client for any service by fully-qualified name.
    public func service(named serviceName: String) -> GenericServiceClient {
        GenericServiceClient(client: self, serviceName: serviceName)
    }
}

/// Untyped client for one service: the escape hatch behind the generated
/// per-service clients. Prefer `client.<service>` (e.g.
/// `client.authService`) for discoverable, documented wrappers.
public struct GenericServiceClient: Sendable {
    public let client: TokulyClient
    public let serviceName: String

    public init(client: TokulyClient, serviceName: String) {
        self.client = client
        self.serviceName = serviceName
    }

    /// Calls a unary method of this service by proto method name.
    public func call(
        _ method: String,
        request: ProtoJSONObject = [:]
    ) async throws -> TokulyResponse<ProtoJSONObject> {
        try await client.unary(service: serviceName, method: method, request: request)
    }

    /// Calls a server-streaming method of this service by proto method name.
    public func stream(
        _ method: String,
        request: ProtoJSONObject = [:]
    ) -> AsyncThrowingStream<ProtoJSONObject, Error> {
        client.stream(service: serviceName, method: method, request: request)
    }
}

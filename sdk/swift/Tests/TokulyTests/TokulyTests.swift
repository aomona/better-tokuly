import Foundation
import XCTest
#if canImport(FoundationNetworking)
import FoundationNetworking
#endif
@testable import Tokuly

// MARK: - URLProtocol stub

/// Intercepts all requests and answers from a handler closure, capturing the
/// request for assertions. For streaming cases the body may be delivered in
/// `chunks` to simulate incremental arrival.
final class StubURLProtocol: URLProtocol {
    struct StubResponse {
        var status: Int
        var headers: [String: String]
        var chunks: [Data]
    }

    static var handler: ((URLRequest) -> StubResponse)?
    static var captured: [URLRequest] = []
    static var capturedBodies: [Data] = []

    override class func canInit(with request: URLRequest) -> Bool { true }
    override class func canonicalRequest(for request: URLRequest) -> URLRequest { request }

    override func startLoading() {
        let handler = StubURLProtocol.handler!
        let request = self.request
        StubURLProtocol.captured.append(request)
        StubURLProtocol.capturedBodies.append(request.httpBody ?? Data())
        let stub = handler(request)
        let url = request.url!
        let response = HTTPURLResponse(
            url: url,
            statusCode: stub.status,
            httpVersion: "HTTP/1.1",
            headerFields: stub.headers
        )!
        client?.urlProtocol(self, didReceive: response, cacheStoragePolicy: .notAllowed)
        for chunk in stub.chunks {
            client?.urlProtocol(self, didLoad: chunk)
        }
        client?.urlProtocolDidFinishLoading(self)
    }

    override func stopLoading() {}

    static func reset() {
        handler = nil
        captured = []
        capturedBodies = []
    }
}

func stubbedSession() -> URLSession {
    let config = URLSessionConfiguration.ephemeral
    config.protocolClasses = [StubURLProtocol.self]
    return URLSession(configuration: config)
}

func jsonData(_ value: Any) -> Data {
    try! JSONSerialization.data(withJSONObject: value)
}

func object(_ data: Data) -> [String: Any] {
    try! JSONSerialization.jsonObject(with: data) as! [String: Any]
}

// MARK: - Tests

final class TokulyTests: XCTestCase {
    var session: URLSession!

    override func setUp() {
        super.setUp()
        StubURLProtocol.reset()
        session = stubbedSession()
    }

    func makeClient(
        token: String? = "contract-token",
        extraHeaders: [String: String] = [:]
    ) -> TokulyClient {
        TokulyClient(
            baseURL: "https://api.example.test/",
            accessToken: token,
            clientPlatform: "swift-test",
            extraHeaders: extraHeaders,
            urlSession: session
        )
    }

    // MARK: Unary success, path and headers

    func testUnaryPathAndConnectHeaders() async throws {
        StubURLProtocol.handler = { _ in
            .init(status: 200, headers: ["Content-Type": "application/json"],
                  chunks: [jsonData(["capabilities": ["passkeysAvailable": true]])])
        }
        let client = makeClient()
        let response = try await client.authService.getAuthCapabilities()

        XCTAssertEqual(response.value["capabilities"]?["passkeysAvailable"], .bool(true))
        let request = StubURLProtocol.captured[0]
        XCTAssertEqual(request.httpMethod, "POST")
        XCTAssertEqual(request.url?.path, "/tokuly.identity.v1.AuthService/GetAuthCapabilities")
        XCTAssertEqual(request.value(forHTTPHeaderField: "Content-Type"), "application/json")
        XCTAssertEqual(request.value(forHTTPHeaderField: "Connect-Protocol-Version"), "1")
        XCTAssertEqual(request.value(forHTTPHeaderField: "Authorization"), "Bearer contract-token")
        XCTAssertEqual(request.value(forHTTPHeaderField: "X-Tokuly-Client"), "swift-test")
        // Empty request message is sent as an empty JSON object.
        XCTAssertEqual(object(StubURLProtocol.capturedBodies[0]).count, 0)
    }

    func testTrailingSlashBaseURLAndNoToken() async throws {
        StubURLProtocol.handler = { _ in
            .init(status: 200, headers: ["Content-Type": "application/json"], chunks: [jsonData([:])])
        }
        let client = TokulyClient(baseURL: "https://api.example.test/", urlSession: session)
        _ = try await client.authService.getAuthCapabilities()
        let request = StubURLProtocol.captured[0]
        XCTAssertEqual(request.url?.absoluteString,
                       "https://api.example.test/tokuly.identity.v1.AuthService/GetAuthCapabilities")
        XCTAssertNil(request.value(forHTTPHeaderField: "Authorization"))
    }

    // MARK: protoJSON fidelity

    func testProtoJSONLowerCamelCasePreserved() async throws {
        StubURLProtocol.handler = { _ in
            .init(status: 200, headers: ["Content-Type": "application/json"],
                  chunks: [jsonData(["accessToken": "access-token", "mfaRequired": false])])
        }
        let client = makeClient()
        let response = try await client.authService.signIn([
            "identifier": "alice",
            "password": "secret",
            "client": [
                "platform": "PLATFORM_ANDROID",
                "deviceName": "Pixel 10",
                "appVersion": "1.0.0",
                "deviceId": "device-1",
                "locale": "ja-JP",
                "timeZone": "Asia/Tokyo",
            ],
            "addAccount": false,
        ])
        let sent = object(StubURLProtocol.capturedBodies[0])
        let nested = sent["client"] as! [String: Any]
        XCTAssertEqual(nested["platform"] as? String, "PLATFORM_ANDROID")
        XCTAssertEqual(nested["deviceName"] as? String, "Pixel 10")
        XCTAssertEqual(response.value["accessToken"], .string("access-token"))
        XCTAssertEqual(response.value["mfaRequired"], .bool(false))
    }

    func testWellKnownTypesInt64BytesTimestampEnum() async throws {
        StubURLProtocol.handler = { _ in
            .init(status: 200, headers: ["Content-Type": "application/json"], chunks: [jsonData([:])])
        }
        let client = makeClient()
        _ = try await client.spaceService.updateSpace([
            "spaceId": "space-1",
            "tags": ["study", "friends"],
            "setTags": true,
            "audience": "SPACE_AUDIENCE_FRIENDS",
            "scheduledAt": "2026-12-01T10:00:00Z",
        ])
        let sent = object(StubURLProtocol.capturedBodies[0])
        XCTAssertEqual(sent["scheduledAt"] as? String, "2026-12-01T10:00:00Z")
        XCTAssertEqual(sent["audience"] as? String, "SPACE_AUDIENCE_FRIENDS")
        XCTAssertEqual((sent["tags"] as! [Any]).count, 2)

        _ = try await client.followService.updateFollowPrefs([
            "userId": "user-1", "muted": true, "muteSeconds": "3600",
            "notifyLevel": "FOLLOW_NOTIFY_LEVEL_ALL",
        ])
        let int64Sent = object(StubURLProtocol.capturedBodies[1])
        // int64 stays a protoJSON string — never coerced to a number.
        XCTAssertEqual(int64Sent["muteSeconds"] as? String, "3600")

        _ = try await client.stampLibraryService.cutOutSubject(["image": "AQID"])
        let bytesSent = object(StubURLProtocol.capturedBodies[2])
        XCTAssertEqual(bytesSent["image"] as? String, "AQID")
    }

    // MARK: Errors

    func testConnectErrorPreservesCodeMessageDetailsReason() async throws {
        StubURLProtocol.handler = { _ in
            .init(status: 429,
                  headers: ["Content-Type": "application/json",
                            "X-Tokuly-Error": "RATE_LIMITED"],
                  chunks: [jsonData([
                    "code": "resource_exhausted",
                    "message": "too many handle checks",
                    "details": [["type": "google.protobuf.StringValue", "value": "RATE_LIMITED"]],
                  ])])
        }
        let client = makeClient()
        do {
            _ = try await client.authService.checkHandle(["handle": "rate-limited"])
            XCTFail("expected TokulyError")
        } catch let error as TokulyError {
            XCTAssertEqual(error.httpStatus, 429)
            XCTAssertEqual(error.code, "resource_exhausted")
            XCTAssertEqual(error.message, "too many handle checks")
            XCTAssertEqual(error.tokulyReason, "RATE_LIMITED")
            XCTAssertEqual(error.details.count, 1)
            XCTAssertEqual(error.details[0]["value"], .string("RATE_LIMITED"))
            XCTAssertEqual(error.headers["x-tokuly-error"], "RATE_LIMITED")
            XCTAssertNil(error.rawBody)
        }
    }

    func testNonJSONGatewayErrorKeepsStatusAndRawBody() async throws {
        StubURLProtocol.handler = { _ in
            .init(status: 502, headers: ["Content-Type": "text/plain"],
                  chunks: [Data("bad gateway".utf8)])
        }
        let client = makeClient()
        do {
            _ = try await client.authService.verifyEmail(["token": "gateway-error"])
            XCTFail("expected TokulyError")
        } catch let error as TokulyError {
            XCTAssertEqual(error.httpStatus, 502)
            XCTAssertEqual(error.rawBody, "bad gateway")
            XCTAssertNil(error.tokulyReason)
        }
    }

    // MARK: Server streaming

    func testServerStreamingYieldsFramesIncrementally() async throws {
        let line1 = jsonData(["location": ["userId": "user-1"]]) + Data([0x0A])
        let line2 = jsonData(["location": ["userId": "user-2"]]) + Data([0x0A])
        let end = jsonData(["metadata": [:]]) + Data([0x0A])
        StubURLProtocol.handler = { request in
            XCTAssertEqual(request.value(forHTTPHeaderField: "Content-Type"),
                           "application/connect+json")
            return .init(status: 200,
                          headers: ["Content-Type": "application/connect+json"],
                          chunks: [line1, line2, end])
        }
        let client = makeClient()
        var seen: [String] = []
        for try await message in client.locationService.watchFriendLocations() {
            seen.append(message["location"]?["userId"].stringValue ?? "?")
        }
        XCTAssertEqual(seen, ["user-1", "user-2"])
    }

    func testServerStreamingErrorFrameThrows() async throws {
        let frame = jsonData(["error": ["code": "permission_denied",
                                        "message": "location sharing is disabled"]]) + Data([0x0A])
        StubURLProtocol.handler = { _ in
            .init(status: 200, headers: ["Content-Type": "application/connect+json"],
                  chunks: [frame])
        }
        let client = makeClient()
        do {
            for try await _ in client.locationService.watchLiveShare(["token": "expired-token"]) {}
            XCTFail("expected stream error")
        } catch let error as TokulyError {
            XCTAssertEqual(error.code, "permission_denied")
            XCTAssertEqual(error.message, "location sharing is disabled")
        }
    }

    // MARK: Coverage

    /// Loads `sdk/catalog/rpcs.json` from the checkout (relative to this
    /// file), or returns nil when the package is consumed standalone without
    /// the repo catalog. Counts are always derived from the catalog — never
    /// hard-coded — so this test stays current when the proto surface grows.
    static func loadRepoCatalog() -> (services: [[String: Any]], descriptorSHA256: String)? {
        let thisFile = URL(fileURLWithPath: #file)
        let catalogURL = thisFile
            .deletingLastPathComponent() // TokulyTests.swift -> TokulyTests/
            .deletingLastPathComponent() // -> Tests/
            .deletingLastPathComponent() // -> sdk/swift/
            .deletingLastPathComponent() // -> sdk/
            .appendingPathComponent("catalog/rpcs.json")
        guard let data = try? Data(contentsOf: catalogURL),
              let doc = try? JSONSerialization.jsonObject(with: data) as? [String: Any],
              let services = doc["services"] as? [[String: Any]],
              let sha = doc["descriptorSha256"] as? String
        else { return nil }
        return (services, sha)
    }

    func testCatalogCoversWholeAPISurface() {
        let methods = TokulyCatalog.services.flatMap(\.methods)
        // Internal consistency first (holds with or without the repo catalog).
        XCTAssertEqual(TokulyCatalog.services.count, TokulyCatalog.serviceCount)
        XCTAssertEqual(methods.count, TokulyCatalog.methodCount)
        // Every descriptor path matches its service/name pair.
        for service in TokulyCatalog.services {
            for method in service.methods {
                XCTAssertEqual(method.path, "/\(service.name)/\(method.name)")
            }
        }

        // Full expectations come from the catalog itself when available.
        guard let catalog = Self.loadRepoCatalog() else {
            // Standalone checkout: at least pin the known streaming surface
            // by kind and spot-check one well-known path.
            XCTAssertFalse(methods.filter { $0.kind == .serverStreaming }.isEmpty)
            XCTAssertTrue(methods.contains {
                $0.path == "/tokuly.identity.v1.AuthService/GetAuthCapabilities"
            })
            return
        }
        let catalogServices = catalog.services
        XCTAssertEqual(TokulyCatalog.serviceCount, catalogServices.count)
        let expectedPaths = catalogServices.flatMap { service -> [String] in
            let name = service["name"] as! String
            let rpcs = service["methods"] as! [[String: Any]]
            return rpcs.map { "/\(name)/\($0["name"] as! String)" }
        }
        XCTAssertEqual(Set(methods.map(\.path)), Set(expectedPaths))
        XCTAssertEqual(TokulyCatalog.methodCount, expectedPaths.count)
        XCTAssertEqual(TokulyCatalog.descriptorSHA256, catalog.descriptorSHA256)
        // Streaming surface matches the catalog's non-unary entries.
        let expectedStreaming = Set(catalogServices.flatMap { service -> [String] in
            let name = service["name"] as! String
            let rpcs = service["methods"] as! [[String: Any]]
            return rpcs.filter { ($0["kind"] as! String) != "unary" }
                .map { "/\(name)/\($0["name"] as! String)" }
        })
        XCTAssertEqual(
            Set(methods.filter { $0.kind == .serverStreaming }.map(\.path)),
            expectedStreaming
        )
    }

    func testGenericEscapeHatchReachesAnyRPC() async throws {
        StubURLProtocol.handler = { _ in
            .init(status: 200, headers: ["Content-Type": "application/json"],
                  chunks: [jsonData(["results": []])])
        }
        let client = makeClient()
        let response = try await client
            .service(named: "tokuly.search.v1.SearchService")
            .call("Search", request: ["query": "tokuly"])
        XCTAssertNotNil(response.value["results"])
        XCTAssertEqual(StubURLProtocol.captured[0].url?.path,
                       "/tokuly.search.v1.SearchService/Search")
    }
}

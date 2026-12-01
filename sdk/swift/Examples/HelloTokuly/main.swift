import Foundation
#if canImport(FoundationNetworking)
import FoundationNetworking
#endif
#if canImport(Glibc)
import Glibc
#endif
import Tokuly

/// Minimal Tokuly Swift SDK example.
///
/// Run with (requires a Swift 5.9+ toolchain):
///
///     TOKULY_BASE_URL=https://api.tokuly.example TOKULY_ACCESS_TOKEN=... \
///       swift run HelloTokuly
///
/// No real credentials are needed to read this sample; it performs one unary
/// RPC and prints the first server-streaming message it receives.
@main
struct HelloTokuly {
    static func main() async {
        let baseURL = ProcessInfo.processInfo.environment["TOKULY_BASE_URL"]
            ?? "https://api.tokuly.example"
        let token = ProcessInfo.processInfo.environment["TOKULY_ACCESS_TOKEN"]

        let client = TokulyClient(
            baseURL: baseURL,
            accessToken: token,
            clientPlatform: "hello-tokuly-swift/0.1.0"
        )

        do {
            // 1. Unary RPC through the generated per-service client.
            let caps = try await client.authService.getAuthCapabilities().value
            print("auth capabilities:", caps)

            // 2. Same RPC surface through the generic escape hatch.
            let handle = try await client
                .service(named: "tokuly.identity.v1.AuthService")
                .call("CheckHandle", request: ["handle": "alice"])
            print("handle check:", handle.value)

            // 3. Server streaming: messages arrive incrementally.
            var shown = 0
            for try await message in client.locationService.watchFriendLocations() {
                print("location update:", message)
                shown += 1
                if shown >= 1 { break } // stop after the first frame in the sample
            }
        } catch let error as TokulyError {
            // Connect code/message/details, headers and x-tokuly-error survive.
            print("TokulyError status=\(error.httpStatus) code=\(error.code) "
                + "message=\(error.message) reason=\(error.tokulyReason ?? "-")")
            if let raw = error.rawBody { print("raw body:", raw) }
            exit(1)
        } catch {
            print("error:", error)
            exit(1)
        }
    }
}

//! Client configuration: base URL, credentials, platform metadata.
//!
//! Mirrors the cross-SDK transport/runtime contract: `POST
//! {baseUrl}/{service}/{Method}`, bearer tokens (static string or provider
//! callback), and an opt-in client/platform marker header.

const std = @import("std");

/// Returns the access token for the next request, or null for anonymous
/// calls. Called synchronously on every RPC; keep it cheap and thread-safe.
pub const TokenProvider = *const fn () ?[]const u8;

pub const ClientOptions = struct {
    /// API origin, e.g. "https://api.tokuly.example". A trailing slash is
    /// stripped automatically.
    base_url: []const u8,
    /// Static bearer token. Ignored when `token_provider` is set.
    access_token: ?[]const u8 = null,
    /// Dynamic bearer token source. Preferred over `access_token`.
    token_provider: ?TokenProvider = null,
    /// Reserved for a future per-request deadline. `std.http.Client` in the
    /// current Zig release exposes no timeout knob, so the transport uses
    /// OS defaults; the field is kept so call sites do not churn later.
    timeout_ms: ?u64 = null,
    /// Sent as `x-tokuly-client` (e.g. "my-app/1.0 (zig)"). Optional.
    client_platform: ?[]const u8 = null,
};

/// Resolve the bearer token for one request. The provider wins over the
/// static token, matching the other Tokuly SDKs.
pub fn resolveToken(options: ClientOptions) ?[]const u8 {
    if (options.token_provider) |provider| {
        if (provider()) |token| return token;
    }
    return options.access_token;
}

/// Length of `base_url` without trailing slashes.
pub fn trimmedBaseLen(base_url: []const u8) usize {
    var end: usize = base_url.len;
    while (end > 0 and base_url[end - 1] == '/') : (end -= 1) {}
    return end;
}

/// Build a Connect request URL: `{base}/{service}/{method}`.
pub fn joinPath(
    allocator: std.mem.Allocator,
    base_url: []const u8,
    service: []const u8,
    method: []const u8,
) ![]u8 {
    const base = base_url[0..trimmedBaseLen(base_url)];
    return std.fmt.allocPrint(allocator, "{s}/{s}/{s}", .{ base, service, method });
}

test "trailing slashes are trimmed exactly once" {
    try std.testing.expectEqual(@as(usize, 24), trimmedBaseLen("https://api.example.test/"));
    try std.testing.expectEqual(@as(usize, 24), trimmedBaseLen("https://api.example.test///"));
    try std.testing.expectEqual(@as(usize, 24), trimmedBaseLen("https://api.example.test"));
    try std.testing.expectEqual(@as(usize, 0), trimmedBaseLen("///"));
}

test "joinPath builds service/method URLs" {
    const allocator = std.testing.allocator;
    const url = try joinPath(
        allocator,
        "https://api.example.test/",
        "tokuly.identity.v1.AuthService",
        "GetAuthCapabilities",
    );
    defer allocator.free(url);
    try std.testing.expectEqualStrings(
        "https://api.example.test/tokuly.identity.v1.AuthService/GetAuthCapabilities",
        url,
    );
}

test "provider beats static token" {
    const Static = struct {
        fn provide() ?[]const u8 {
            return "provider-token";
        }
    };
    const with_provider: ClientOptions = .{
        .base_url = "https://api.example.test",
        .access_token = "static-token",
        .token_provider = Static.provide,
    };
    try std.testing.expectEqualStrings("provider-token", resolveToken(with_provider).?);

    const static_only: ClientOptions = .{
        .base_url = "https://api.example.test",
        .access_token = "static-token",
    };
    try std.testing.expectEqualStrings("static-token", resolveToken(static_only).?);

    const anonymous: ClientOptions = .{ .base_url = "https://api.example.test" };
    try std.testing.expectEqual(@as(?[]const u8, null), resolveToken(anonymous));
}

//! Basic Tokuly Zig SDK example: configure a client, call a unary RPC,
//! then consume a server-streaming RPC incrementally.
//!
//! Run against a local mock or the real API origin:
//!   zig build run-basic -- http://127.0.0.1:8080
//!   zig build run-basic -- https://api.tokuly.example
//!
//! Requests and responses are protoJSON documents. Field names use
//! lowerCamelCase, int64 values are decimal strings, bytes are base64,
//! timestamps are RFC 3339, and enums are SCREAMING_CASE — exactly as the
//! other Tokuly SDKs send them.

const std = @import("std");
const tokuly = @import("tokuly");

pub fn main() !void {
    var gpa = std.heap.DebugAllocator(.{}){};
    defer _ = gpa.deinit();
    const allocator = gpa.allocator();

    const args = try std.process.argsAlloc(allocator);
    defer std.process.argsFree(allocator, args);
    const base_url = if (args.len > 1) args[1] else "http://127.0.0.1:8080";

    const env_token = std.process.getEnvVarOwned(allocator, "TOKULY_ACCESS_TOKEN") catch |err| blk: {
        if (err == error.EnvironmentVariableNotFound) break :blk null;
        return err;
    };
    defer if (env_token) |token| allocator.free(token);

    var client = try tokuly.TokulyClient.init(allocator, .{
        .base_url = base_url,
        .access_token = env_token,
        .client_platform = "zig-example/0.1.0",
    });
    defer client.deinit();

    // --- Unary RPC through a generated, typed-path wrapper. ---
    var auth = client.service(tokuly.services.tokuly.identity.v1.AuthService);
    var capabilities = auth.get_auth_capabilities("{}") catch |err| {
        if (err == error.TokulyApiError) {
            if (client.lastError()) |info| {
                std.debug.print("unary call failed: status={d} code={s} message={s} reason={s}\n", .{
                    info.http_status, info.code, info.message, info.reason,
                });
            }
            return;
        }
        return err;
    };
    defer capabilities.deinit();
    if (capabilities.get("capabilities")) |caps| {
        std.debug.print("auth capabilities: {f}\n", .{std.json.fmt(caps, .{})});
    }

    // --- Server-streaming RPC: messages arrive incrementally. ---
    var locations = client.service(tokuly.services.tokuly.geo.v1.LocationService);
    var stream = try locations.watch_friend_locations("{}");
    defer stream.deinit();
    var count: usize = 0;
    while (try stream.next()) |message| {
        var doc = message;
        defer doc.deinit();
        count += 1;
        std.debug.print("stream message {d}: {f}\n", .{ count, std.json.fmt(doc.value, .{}) });
    }
    std.debug.print("stream ended after {d} message(s)\n", .{count});
}

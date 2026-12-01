//! Tokuly Zig SDK: a Connect-JSON client for the full Tokuly API surface.
//!
//! Zig has no mature protobuf generator or runtime, so this SDK is a
//! Tier 2 (generated dynamic) SDK: requests and responses are protoJSON
//! documents, while every service, method, path, and streaming kind is
//! generated from the compiler-validated `sdk/catalog/rpcs.json` (itself
//! derived from the protobuf `FileDescriptorSet`, never from `.proto` text).
//!
//! ```zig
//! var client = try tokuly.TokulyClient.init(allocator, .{
//!     .base_url = "https://api.tokuly.example",
//!     .access_token = "tok_...",
//! });
//! defer client.deinit();
//!
//! var auth = client.service(tokuly.services.tokuly.identity.v1.AuthService);
//! var caps = try auth.getAuthCapabilities("{}");
//! defer caps.deinit();
//! ```
//!
//! See `README.md` for the support tier, install/build/test instructions,
//! and limitations.

const std = @import("std");

pub const config = @import("config.zig");
pub const connect = @import("connect.zig");
pub const client = @import("client.zig");
pub const protojson = @import("protojson.zig");
pub const catalog = @import("generated/catalog.zig");
pub const services = @import("generated/services.zig");

pub const TokulyClient = client.TokulyClient;
pub const ClientOptions = config.ClientOptions;
pub const Stream = client.Stream;
pub const JsonDoc = client.JsonDoc;
pub const ErrorInfo = connect.ErrorInfo;

test {
    std.testing.refAllDecls(@This());
    _ = @import("contract_tests.zig");
}

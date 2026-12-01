//! Contract tests: every language-neutral vector in
//! `sdk/contract/cases.json`, replayed against a local mock over the real
//! `std.http.Client` transport. No credentials, no external network.
//!
//! Also includes the API-coverage sweep: all catalogued RPCs are
//! invoked through the generated wrappers' underlying paths, proving no
//! method was dropped by the generator.

const std = @import("std");
const client_mod = @import("client.zig");
const connect = @import("connect.zig");
const protojson = @import("protojson.zig");
const catalog = @import("generated/catalog.zig");
const services = @import("generated/services.zig");
const test_server = @import("test_server.zig");

const TokulyClient = client_mod.TokulyClient;

// ---------------------------------------------------------------------------
// Harness: one state object per test, shared with the server thread under a
// mutex. The blocking client call provides the happens-before edge; the
// mutex keeps the threaded access sound.
// ---------------------------------------------------------------------------

const State = struct {
    mutex: std.Thread.Mutex = .{},
    arena: std.heap.ArenaAllocator,
    // Recorded request.
    seen_method: []const u8 = "",
    seen_path: []const u8 = "",
    seen_content_type: []const u8 = "",
    seen_protocol_version: []const u8 = "",
    seen_authorization: []const u8 = "",
    seen_client_platform: []const u8 = "",
    seen_body: []const u8 = "",
    // Configured response.
    status: u16 = 200,
    content_type: []const u8 = "application/json",
    extra_headers: []const test_server.Header = &.{},
    body: []const u8 = "{}",
    chunked: bool = false,

    fn init(allocator: std.mem.Allocator) State {
        return .{ .arena = std.heap.ArenaAllocator.init(allocator) };
    }

    fn deinit(self: *State) void {
        self.arena.deinit();
    }

    fn handler(userdata: *anyopaque, ctx: test_server.Ctx) test_server.Response {
        const self: *State = @ptrCast(@alignCast(userdata));
        self.mutex.lock();
        defer self.mutex.unlock();
        const aa = self.arena.allocator();
        self.seen_method = aa.dupe(u8, ctx.method) catch "";
        self.seen_path = aa.dupe(u8, ctx.path) catch "";
        self.seen_content_type = aa.dupe(u8, test_server.ctxHeader(ctx, "content-type") orelse "") catch "";
        self.seen_protocol_version = aa.dupe(u8, test_server.ctxHeader(ctx, "connect-protocol-version") orelse "") catch "";
        self.seen_authorization = aa.dupe(u8, test_server.ctxHeader(ctx, "authorization") orelse "") catch "";
        self.seen_client_platform = aa.dupe(u8, test_server.ctxHeader(ctx, "x-tokuly-client") orelse "") catch "";
        self.seen_body = aa.dupe(u8, ctx.body) catch "";
        return .{
            .status = self.status,
            .content_type = self.content_type,
            .extra_headers = self.extra_headers,
            .body = self.body,
            .chunked = self.chunked,
        };
    }
};

fn serve(allocator: std.mem.Allocator, state: *State) !*test_server.MockServer {
    return test_server.MockServer.init(allocator, State.handler, @ptrCast(state));
}

fn baseUrlOf(server: *test_server.MockServer, buf: []u8) []u8 {
    return server.url(buf) catch unreachable;
}

fn makeClient(allocator: std.mem.Allocator, base_url: []const u8) !TokulyClient {
    return TokulyClient.init(allocator, .{
        .base_url = base_url,
        .access_token = "contract-token",
        .client_platform = "zig-contract-test",
    });
}

fn parseBody(allocator: std.mem.Allocator, body: []const u8) !std.json.Parsed(std.json.Value) {
    return std.json.parseFromSlice(std.json.Value, allocator, body, .{});
}

fn getString(value: std.json.Value, field: []const u8) []const u8 {
    const member = value.object.get(field) orelse return "";
    if (member != .string) return "";
    return member.string;
}

// ---------------------------------------------------------------------------
// cases.json vectors
// ---------------------------------------------------------------------------

test "contract: empty unary message, bearer token, lowerCamelCase response" {
    const allocator = std.testing.allocator;
    var state = State.init(allocator);
    defer state.deinit();
    state.body = "{\"capabilities\":{\"passkeysAvailable\":true}}";

    var server = try serve(allocator, &state);
    defer server.deinit();
    var url_buf: [64]u8 = undefined;

    var c = try makeClient(allocator, baseUrlOf(server, &url_buf));
    defer c.deinit();
    var doc = try c.callUnary(
        "tokuly.identity.v1.AuthService",
        "GetAuthCapabilities",
        "{}",
    );
    defer doc.deinit();

    try std.testing.expectEqualStrings(
        "/tokuly.identity.v1.AuthService/GetAuthCapabilities",
        state.seen_path,
    );
    try std.testing.expectEqualStrings("POST", state.seen_method);
    try std.testing.expectEqualStrings("application/json", state.seen_content_type);
    try std.testing.expectEqualStrings("1", state.seen_protocol_version);
    try std.testing.expectEqualStrings("Bearer contract-token", state.seen_authorization);
    try std.testing.expectEqualStrings("zig-contract-test", state.seen_client_platform);
    try std.testing.expectEqualStrings("{}", state.seen_body);

    const caps = doc.get("capabilities") orelse return error.MissingField;
    try std.testing.expect(caps.object.get("passkeysAvailable").?.bool == true);
}

test "contract: nested message, enums and booleans pass through" {
    const allocator = std.testing.allocator;
    var state = State.init(allocator);
    defer state.deinit();
    state.body =
        "{\"accessToken\":\"access-token\",\"refreshToken\":\"refresh-token\"," ++
        "\"mfaRequired\":false,\"sessionId\":\"session-1\"}";

    var server = try serve(allocator, &state);
    defer server.deinit();
    var url_buf: [64]u8 = undefined;

    const request =
        "{\"identifier\":\"alice\",\"password\":\"secret\"," ++
        "\"client\":{\"platform\":\"PLATFORM_ANDROID\",\"deviceName\":\"Pixel 10\"," ++
        "\"appVersion\":\"1.0.0\",\"deviceId\":\"device-1\",\"locale\":\"ja-JP\"," ++
        "\"timeZone\":\"Asia/Tokyo\"},\"addAccount\":false}";

    var c = try makeClient(allocator, baseUrlOf(server, &url_buf));
    defer c.deinit();
    var doc = try c.callUnary("tokuly.identity.v1.AuthService", "SignIn", request);
    defer doc.deinit();

    try std.testing.expectEqualStrings("/tokuly.identity.v1.AuthService/SignIn", state.seen_path);

    var parsed = try parseBody(allocator, state.seen_body);
    defer parsed.deinit();
    const sent = parsed.value;
    try std.testing.expectEqualStrings("alice", getString(sent, "identifier"));
    try std.testing.expect(sent.object.get("addAccount").?.bool == false);
    const nested = sent.object.get("client").?;
    try std.testing.expect(protojson.isEnumName(getString(nested, "platform")));
    try std.testing.expectEqualStrings("PLATFORM_ANDROID", getString(nested, "platform"));
    try std.testing.expectEqualStrings("Pixel 10", getString(nested, "deviceName"));

    // protoJSON uses lowerCamelCase (deviceName, appVersion, ...), never
    // snake_case: the raw bytes must not contain the proto field names.
    try std.testing.expect(std.mem.indexOf(u8, state.seen_body, "device_name") == null);
    try std.testing.expect(std.mem.indexOf(u8, state.seen_body, "deviceName") != null);

    try std.testing.expectEqualStrings("access-token", getString(doc.value, "accessToken"));
    try std.testing.expectEqualStrings("session-1", getString(doc.value, "sessionId"));
}

test "contract: well-known types, repeated fields, unicode" {
    const allocator = std.testing.allocator;
    var state = State.init(allocator);
    defer state.deinit();
    state.body = "{}";

    var server = try serve(allocator, &state);
    defer server.deinit();
    var url_buf: [64]u8 = undefined;

    const request =
        "{\"spaceId\":\"space-1\",\"title\":\"勉強会\"," ++
        "\"tags\":[\"study\",\"friends\"],\"setTags\":true," ++
        "\"audience\":\"SPACE_AUDIENCE_FRIENDS\"," ++
        "\"scheduledAt\":\"2026-12-01T10:00:00Z\"}";

    var c = try makeClient(allocator, baseUrlOf(server, &url_buf));
    defer c.deinit();
    var doc = try c.callUnary("tokuly.spaces.v1.SpaceService", "UpdateSpace", request);
    defer doc.deinit();

    var parsed = try parseBody(allocator, state.seen_body);
    defer parsed.deinit();
    const sent = parsed.value;
    try std.testing.expectEqualStrings("勉強会", getString(sent, "title"));
    const tags = sent.object.get("tags").?;
    try std.testing.expect(tags == .array and tags.array.items.len == 2);
    try std.testing.expect(protojson.isEnumName(getString(sent, "audience")));
    try std.testing.expect(protojson.isTimestampString(getString(sent, "scheduledAt")));
}

test "contract: int64 is a protoJSON decimal string" {
    const allocator = std.testing.allocator;
    var state = State.init(allocator);
    defer state.deinit();
    state.body = "{}";

    var server = try serve(allocator, &state);
    defer server.deinit();
    var url_buf: [64]u8 = undefined;

    const request =
        "{\"userId\":\"user-1\",\"muted\":true,\"muteSeconds\":\"3600\"," ++
        "\"notifyLevel\":\"FOLLOW_NOTIFY_LEVEL_ALL\"}";

    var c = try makeClient(allocator, baseUrlOf(server, &url_buf));
    defer c.deinit();
    var doc = try c.callUnary("tokuly.social.v1.FollowService", "UpdateFollowPrefs", request);
    defer doc.deinit();

    var parsed = try parseBody(allocator, state.seen_body);
    defer parsed.deinit();
    const mute_seconds = parsed.value.object.get("muteSeconds") orelse return error.MissingField;
    // Must be a JSON string, not a number: protoJSON int64 encoding.
    try std.testing.expect(mute_seconds == .string);
    try std.testing.expectEqualStrings("3600", mute_seconds.string);
    try std.testing.expect(protojson.isInt64String(mute_seconds.string));
    try std.testing.expect(protojson.isEnumName(getString(parsed.value, "notifyLevel")));
}

test "contract: bytes are base64 on the wire" {
    const allocator = std.testing.allocator;
    var state = State.init(allocator);
    defer state.deinit();
    state.body = "{}";

    var server = try serve(allocator, &state);
    defer server.deinit();
    var url_buf: [64]u8 = undefined;

    var c = try makeClient(allocator, baseUrlOf(server, &url_buf));
    defer c.deinit();
    var doc = try c.callUnary(
        "tokuly.stamp.v1.StampLibraryService",
        "CutOutSubject",
        "{\"image\":\"AQID\"}",
    );
    defer doc.deinit();

    var parsed = try parseBody(allocator, state.seen_body);
    defer parsed.deinit();
    const encoded = getString(parsed.value, "image");
    try std.testing.expectEqualStrings("AQID", encoded);
    const raw = try protojson.base64Decode(allocator, encoded);
    defer allocator.free(raw);
    try std.testing.expectEqualSlices(u8, &[_]u8{ 0x01, 0x02, 0x03 }, raw);
}

test "contract: oneof serializes as a single member" {
    const allocator = std.testing.allocator;
    var state = State.init(allocator);
    defer state.deinit();
    state.body = "{}";

    var server = try serve(allocator, &state);
    defer server.deinit();
    var url_buf: [64]u8 = undefined;

    var c = try makeClient(allocator, baseUrlOf(server, &url_buf));
    defer c.deinit();
    var doc = try c.callUnary(
        "tokuly.ask.v1.QuestionBoxService",
        "BlockSender",
        "{\"questionId\":\"question-1\"}",
    );
    defer doc.deinit();

    var parsed = try parseBody(allocator, state.seen_body);
    defer parsed.deinit();
    try std.testing.expectEqualStrings("question-1", getString(parsed.value, "questionId"));
    try std.testing.expectEqual(@as(usize, 1), parsed.value.object.count());
}

test "contract: Connect error keeps code, message, details and reason" {
    const allocator = std.testing.allocator;
    var state = State.init(allocator);
    defer state.deinit();
    state.status = 429;
    state.extra_headers = &.{.{ .name = "x-tokuly-error", .value = "RATE_LIMITED" }};
    state.body =
        "{\"code\":\"resource_exhausted\",\"message\":\"too many handle checks\"," ++
        "\"details\":[{\"type\":\"google.protobuf.StringValue\",\"value\":\"RATE_LIMITED\"}]}";

    var server = try serve(allocator, &state);
    defer server.deinit();
    var url_buf: [64]u8 = undefined;

    var c = try makeClient(allocator, baseUrlOf(server, &url_buf));
    defer c.deinit();
    const result = c.callUnary("tokuly.identity.v1.AuthService", "CheckHandle", "{\"handle\":\"rate-limited\"}");
    try std.testing.expectError(error.TokulyApiError, result);

    const info = c.lastError() orelse return error.MissingError;
    try std.testing.expectEqual(connect.ErrorKind.connect_error, info.kind);
    try std.testing.expectEqual(@as(u16, 429), info.http_status);
    try std.testing.expectEqualStrings("resource_exhausted", info.code);
    try std.testing.expectEqualStrings("too many handle checks", info.message);
    try std.testing.expectEqualStrings("RATE_LIMITED", info.reason);
    try std.testing.expect(std.mem.indexOf(u8, info.details_json, "RATE_LIMITED") != null);
    try std.testing.expectEqualStrings("RATE_LIMITED", info.header("x-tokuly-error").?);
    try std.testing.expect(connect.isKnownCode(info.code));
}

test "contract: non-JSON gateway error keeps status and raw body" {
    const allocator = std.testing.allocator;
    var state = State.init(allocator);
    defer state.deinit();
    state.status = 502;
    state.content_type = "text/plain";
    state.body = "bad gateway";

    var server = try serve(allocator, &state);
    defer server.deinit();
    var url_buf: [64]u8 = undefined;

    var c = try makeClient(allocator, baseUrlOf(server, &url_buf));
    defer c.deinit();
    const result = c.callUnary(
        "tokuly.identity.v1.AuthService",
        "VerifyEmail",
        "{\"token\":\"gateway-error\"}",
    );
    try std.testing.expectError(error.TokulyApiError, result);

    const info = c.lastError() orelse return error.MissingError;
    try std.testing.expectEqual(connect.ErrorKind.gateway_error, info.kind);
    try std.testing.expectEqual(@as(u16, 502), info.http_status);
    try std.testing.expectEqualStrings("bad gateway", info.raw_body);
    try std.testing.expectEqualStrings("", info.code);
}

// ---------------------------------------------------------------------------
// Server-streaming vectors. The mock sends chunked envelopes with pauses so
// the client must decode incrementally.
// ---------------------------------------------------------------------------

fn streamBody(
    allocator: std.mem.Allocator,
    messages: []const []const u8,
    end_payload: []const u8,
) ![]u8 {
    var parts: std.ArrayList(u8) = .empty;
    defer parts.deinit(allocator);
    for (messages) |message| {
        const frame = try connect.encodeEnvelope(allocator, connect.flag_data, message);
        defer allocator.free(frame);
        try parts.appendSlice(allocator, frame);
    }
    const end = try connect.encodeEnvelope(allocator, connect.flag_end_stream, end_payload);
    defer allocator.free(end);
    try parts.appendSlice(allocator, end);
    return parts.toOwnedSlice(allocator);
}

test "contract: server-streaming success yields each message incrementally" {
    const allocator = std.testing.allocator;
    const wire = try streamBody(
        allocator,
        &.{ "{\"location\":{\"userId\":\"user-1\"}}", "{\"location\":{\"userId\":\"user-2\"}}" },
        "{}",
    );
    defer allocator.free(wire);

    var state = State.init(allocator);
    defer state.deinit();
    state.content_type = "application/connect+json";
    state.body = wire;
    state.chunked = true;

    var server = try serve(allocator, &state);
    defer server.deinit();
    var url_buf: [64]u8 = undefined;

    var c = try makeClient(allocator, baseUrlOf(server, &url_buf));
    defer c.deinit();
    var stream = try c.callStream(
        "tokuly.geo.v1.LocationService",
        "WatchFriendLocations",
        "{}",
    );
    defer stream.deinit();

    try std.testing.expectEqualStrings("application/connect+json", state.seen_content_type);
    try std.testing.expectEqualStrings("1", state.seen_protocol_version);
    try std.testing.expectEqualStrings(
        "/tokuly.geo.v1.LocationService/WatchFriendLocations",
        state.seen_path,
    );

    var user_ids: std.ArrayList([]const u8) = .empty;
    defer {
        for (user_ids.items) |id| allocator.free(id);
        user_ids.deinit(allocator);
    }
    while (try stream.next()) |message| {
        var doc = message;
        defer doc.deinit();
        const location = doc.get("location") orelse return error.MissingField;
        // Copy out: the slice borrows the message's arena, freed above.
        try user_ids.append(allocator, try allocator.dupe(u8, getString(location, "userId")));
    }
    try std.testing.expectEqual(@as(usize, 2), user_ids.items.len);
    try std.testing.expectEqualStrings("user-1", user_ids.items[0]);
    try std.testing.expectEqualStrings("user-2", user_ids.items[1]);
    try std.testing.expect(try stream.next() == null);
}

test "contract: server-streaming end frame can carry a structured error" {
    const allocator = std.testing.allocator;
    const wire = try streamBody(
        allocator,
        &.{},
        "{\"error\":{\"code\":\"permission_denied\",\"message\":\"location sharing is disabled\"}}",
    );
    defer allocator.free(wire);

    var state = State.init(allocator);
    defer state.deinit();
    state.content_type = "application/connect+json";
    state.body = wire;
    state.chunked = true;

    var server = try serve(allocator, &state);
    defer server.deinit();
    var url_buf: [64]u8 = undefined;

    var c = try makeClient(allocator, baseUrlOf(server, &url_buf));
    defer c.deinit();
    var stream = try c.callStream(
        "tokuly.geo.v1.LocationService",
        "WatchLiveShare",
        "{\"token\":\"expired-token\"}",
    );
    defer stream.deinit();

    const result = stream.next();
    try std.testing.expectError(error.TokulyApiError, result);

    const info = c.lastError() orelse return error.MissingError;
    try std.testing.expectEqualStrings("permission_denied", info.code);
    try std.testing.expectEqualStrings("location sharing is disabled", info.message);
}

// ---------------------------------------------------------------------------
// Generated API surface: the full catalog, no hand-picked subset.
// ---------------------------------------------------------------------------

test "catalog covers the complete generated API surface" {
    // Counts are derived from the generated tables themselves, which mirror
    // sdk/catalog/rpcs.json (see tools/generate.py). No hard-coded service
    // or RPC totals here: the next proto change must not break this test.
    // tests/smoke.py asserts the generated tables match the catalog.
    try std.testing.expectEqual(catalog.services.len, catalog.service_count);
    try std.testing.expectEqual(catalog.rpcs.len, catalog.method_count);

    // The descriptor SHA is a 64-char lowercase hex digest; its exact value
    // moves with every proto change, so only its shape is asserted here.
    try std.testing.expectEqual(@as(usize, 64), catalog.descriptor_sha256.len);
    for (catalog.descriptor_sha256) |c| {
        try std.testing.expect(
            (c >= '0' and c <= '9') or (c >= 'a' and c <= 'f'),
        );
    }

    var unary: usize = 0;
    var streaming: usize = 0;
    var streaming_services: usize = 0;
    for (catalog.services) |service| {
        try std.testing.expect(service.rpc_count > 0);
        const found = catalog.findService(service.name) orelse return error.MissingService;
        try std.testing.expectEqualStrings(service.name, found.name);
        var saw_streaming = false;
        for (catalog.rpcs[service.rpc_start .. service.rpc_start + service.rpc_count]) |rpc| {
            try std.testing.expectEqualStrings(service.name, rpc.service);
            try std.testing.expect(rpc.path.len > 0);
            try std.testing.expect(rpc.method.len > 0);
            try std.testing.expect(rpc.zig_method.len > 0);
            try std.testing.expect(rpc.request_type.len > 0);
            try std.testing.expect(rpc.response_type.len > 0);
            const by_path = catalog.findByPath(rpc.path) orelse return error.MissingRpc;
            try std.testing.expectEqualStrings(rpc.method, by_path.method);
            switch (rpc.kind) {
                .unary => unary += 1,
                .server_streaming => {
                    streaming += 1;
                    saw_streaming = true;
                },
            }
        }
        if (saw_streaming) streaming_services += 1;
    }
    // Unary + streaming must cover every RPC; the streaming total must match
    // the generated constant. Absolute totals live in the catalog, not here.
    try std.testing.expectEqual(catalog.method_count, unary + streaming);
    try std.testing.expectEqual(catalog.streaming_method_count, streaming);
    try std.testing.expect(streaming > 0);
    try std.testing.expect(streaming_services > 0);
    try std.testing.expect(streaming_services <= catalog.service_count);

    // Spot-check known streaming RPCs from the transport contract (not counts).
    for ([_]struct { service: []const u8, method: []const u8 }{
        .{ .service = "tokuly.geo.v1.LocationService", .method = "WatchFriendLocations" },
        .{ .service = "tokuly.geo.v1.LocationService", .method = "WatchLiveShare" },
        .{ .service = "tokuly.media.v1.MediaService", .method = "WatchAsset" },
        .{ .service = "tokuly.social.v1.FriendService", .method = "DiscoverNearby" },
    }) |expected| {
        const path = try std.fmt.allocPrint(
            std.testing.allocator,
            "/{s}/{s}",
            .{ expected.service, expected.method },
        );
        defer std.testing.allocator.free(path);
        const rpc = catalog.findByPath(path) orelse return error.MissingRpc;
        try std.testing.expectEqual(catalog.RpcKind.server_streaming, rpc.kind);
    }
}

test "generated service wrappers call through to the transport" {
    const allocator = std.testing.allocator;
    var state = State.init(allocator);
    defer state.deinit();
    state.body = "{\"capabilities\":{\"passkeysAvailable\":true}}";

    var server = try serve(allocator, &state);
    defer server.deinit();
    var url_buf: [64]u8 = undefined;

    var c = try makeClient(allocator, baseUrlOf(server, &url_buf));
    defer c.deinit();

    var auth = c.service(services.tokuly.identity.v1.AuthService);
    var caps = try auth.get_auth_capabilities("{}");
    defer caps.deinit();
    try std.testing.expectEqualStrings(
        "/tokuly.identity.v1.AuthService/GetAuthCapabilities",
        state.seen_path,
    );
    const capabilities = caps.get("capabilities") orelse return error.MissingField;
    try std.testing.expect(capabilities.object.get("passkeysAvailable").?.bool == true);
}

test "generated streaming wrapper decodes envelopes" {
    const allocator = std.testing.allocator;
    const wire = try streamBody(
        allocator,
        &.{"{\"update\":{\"location\":{\"userId\":\"user-9\"}}}"},
        "{}",
    );
    defer allocator.free(wire);

    var state = State.init(allocator);
    defer state.deinit();
    state.content_type = "application/connect+json";
    state.body = wire;

    var server = try serve(allocator, &state);
    defer server.deinit();
    var url_buf: [64]u8 = undefined;

    var c = try makeClient(allocator, baseUrlOf(server, &url_buf));
    defer c.deinit();

    var locations = c.service(services.tokuly.geo.v1.LocationService);
    var stream = try locations.watch_friend_locations("{}");
    defer stream.deinit();
    var count: usize = 0;
    while (try stream.next()) |message| {
        var doc = message;
        defer doc.deinit();
        count += 1;
    }
    try std.testing.expectEqual(@as(usize, 1), count);
    try std.testing.expectEqualStrings(
        "/tokuly.geo.v1.LocationService/WatchFriendLocations",
        state.seen_path,
    );
}

// The full sweep: every catalogued RPC is invoked, proving the generated
// surface has no gaps. The mock answers "{}" to unary paths and one data
// envelope plus a clean end frame to streaming paths.
const SweepState = struct {
    mutex: std.Thread.Mutex = .{},
    path_buf: [256]u8 = undefined,
    seen_path: []const u8 = "",

    fn handler(userdata: *anyopaque, ctx: test_server.Ctx) test_server.Response {
        const self: *SweepState = @ptrCast(@alignCast(userdata));
        const rpc = catalog.findByPath(ctx.path) orelse {
            return .{ .status = 404, .body = "{}" };
        };
        self.mutex.lock();
        defer self.mutex.unlock();
        const n = @min(ctx.path.len, self.path_buf.len);
        @memcpy(self.path_buf[0..n], ctx.path[0..n]);
        self.seen_path = self.path_buf[0..n];
        if (rpc.kind == .server_streaming) {
            return .{
                .status = 200,
                .content_type = "application/connect+json",
                // One data envelope + clean end frame, pre-framed by hand:
                // flags(0x00) len(2) "{}" flags(0x02) len(2) "{}".
                .body = "\x00\x00\x00\x00\x02{}\x02\x00\x00\x00\x02{}",
            };
        }
        return .{ .status = 200, .body = "{}" };
    }
};

test "sweep: all catalogued RPCs are reachable through generated paths" {
    const allocator = std.testing.allocator;
    var sweep = SweepState{};
    var server = try test_server.MockServer.init(allocator, SweepState.handler, @ptrCast(&sweep));
    defer server.deinit();
    var url_buf: [64]u8 = undefined;
    const base = baseUrlOf(server, &url_buf);

    var checked: usize = 0;
    for (catalog.rpcs) |rpc| {
        // One client per call: the mock closes every connection, so no
        // test depends on pool reuse.
        var c = try TokulyClient.init(allocator, .{ .base_url = base });
        defer c.deinit();
        switch (rpc.kind) {
            .unary => {
                var doc = try c.callUnary(rpc.service, rpc.method, "{}");
                defer doc.deinit();
                try std.testing.expect(doc.value == .object);
            },
            .server_streaming => {
                var stream = try c.callStream(rpc.service, rpc.method, "{}");
                defer stream.deinit();
                var messages: usize = 0;
                while (try stream.next()) |message| {
                    var doc = message;
                    defer doc.deinit();
                    messages += 1;
                }
                try std.testing.expectEqual(@as(usize, 1), messages);
            },
        }
        sweep.mutex.lock();
        const seen = sweep.seen_path.len == rpc.path.len and
            std.mem.eql(u8, sweep.seen_path, rpc.path);
        sweep.mutex.unlock();
        try std.testing.expect(seen);
        checked += 1;
    }
    try std.testing.expectEqual(catalog.method_count, checked);
    try std.testing.expectEqual(catalog.rpcs.len, checked);
}

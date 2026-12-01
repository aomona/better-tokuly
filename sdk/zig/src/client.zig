//! Blocking Connect-JSON transport for the Tokuly Zig SDK.
//!
//! `TokulyClient` speaks the Connect protocol over plain HTTP/1.1 using
//! `std.http.Client`: unary RPCs as `POST {base}/{service}/{Method}` with
//! `application/json` bodies, and the four server-streaming RPCs as
//! `application/connect+json` envelope streams decoded incrementally (each
//! message is yielded as soon as its envelope arrives; the response is never
//! buffered wholesale to constitute a "stream API").
//!
//! Error handling follows the shared SDK contract: Connect error responses
//! surface as `error.TokulyApiError` with the full `connect.ErrorInfo`
//! (HTTP status, code, message, details, all response headers, and the
//! `x-tokuly-error` reason) available from `lastError()`. Non-JSON gateway
//! bodies surface the same way with `kind == .gateway_error`.
//!
//! A client performs one in-flight call at a time; create additional
//! clients for concurrent use.

const std = @import("std");
const config = @import("config.zig");
pub const connect = @import("connect.zig");

pub const ClientOptions = config.ClientOptions;

/// Errors observable through the public call API. Transport, I/O, URI, and
/// JSON errors propagate with their original error values; `TokulyApiError`
/// always means "the server answered with a failure — see `lastError()`".
pub const CallError = anyerror;

/// An owned protoJSON document. Free with `deinit()` when done.
pub const JsonDoc = struct {
    backing: std.mem.Allocator,
    arena: *std.heap.ArenaAllocator,
    value: std.json.Value,

    pub fn parse(backing: std.mem.Allocator, bytes: []const u8) !JsonDoc {
        const arena = try backing.create(std.heap.ArenaAllocator);
        errdefer backing.destroy(arena);
        arena.* = std.heap.ArenaAllocator.init(backing);
        errdefer arena.deinit();
        const parsed = try std.json.parseFromSlice(
            std.json.Value,
            arena.allocator(),
            bytes,
            .{ .allocate = .alloc_always },
        );
        return .{ .backing = backing, .arena = arena, .value = parsed.value };
    }

    pub fn deinit(self: *JsonDoc) void {
        self.arena.deinit();
        self.backing.destroy(self.arena);
        self.* = undefined;
    }

    /// Look up a top-level field of an object document.
    pub fn get(self: JsonDoc, name: []const u8) ?std.json.Value {
        if (self.value != .object) return null;
        return self.value.object.get(name);
    }
};

pub const TokulyClient = struct {
    backing: std.mem.Allocator,
    base_url: []u8,
    access_token: ?[]u8,
    token_provider: ?config.TokenProvider,
    client_platform: ?[]u8,
    http: std.http.Client,
    err_arena: std.heap.ArenaAllocator,
    last_err: ?connect.ErrorInfo,

    pub fn init(backing: std.mem.Allocator, options: ClientOptions) !TokulyClient {
        if (options.base_url.len == 0) return error.BaseUrlRequired;
        const trimmed = options.base_url[0..config.trimmedBaseLen(options.base_url)];
        if (trimmed.len == 0) return error.BaseUrlRequired;
        var self = TokulyClient{
            .backing = backing,
            .base_url = try backing.dupe(u8, trimmed),
            .access_token = null,
            .token_provider = options.token_provider,
            .client_platform = null,
            .http = std.http.Client{ .allocator = backing },
            .err_arena = std.heap.ArenaAllocator.init(backing),
            .last_err = null,
        };
        errdefer self.deinit();
        if (options.access_token) |token| {
            self.access_token = try backing.dupe(u8, token);
        }
        if (options.client_platform) |platform| {
            self.client_platform = try backing.dupe(u8, platform);
        }
        return self;
    }

    pub fn deinit(self: *TokulyClient) void {
        if (self.access_token) |token| self.backing.free(token);
        if (self.client_platform) |platform| self.backing.free(platform);
        self.backing.free(self.base_url);
        self.err_arena.deinit();
        self.http.deinit();
        self.* = undefined;
    }

    /// Bind a generated service struct to this client, e.g.
    /// `client.service(services.tokuly.identity.v1.AuthService)`.
    /// The client must outlive the service value.
    pub fn service(self: *TokulyClient, comptime S: type) S {
        return S.init(self);
    }

    /// Full failure detail for the most recent `TokulyApiError` on this
    /// client, or null when the last call succeeded. Valid until the next
    /// call on the same client.
    pub fn lastError(self: *const TokulyClient) ?connect.ErrorInfo {
        return self.last_err;
    }

    /// Call a unary RPC with a protoJSON request document.
    pub fn callUnary(
        self: *TokulyClient,
        service_name: []const u8,
        method_name: []const u8,
        request_json: []const u8,
    ) CallError!JsonDoc {
        var call_arena = std.heap.ArenaAllocator.init(self.backing);
        defer call_arena.deinit();

        const url = try config.joinPath(call_arena.allocator(), self.base_url, service_name, method_name);
        var req = try self.sendHead(url, connect.unary_content_type, &call_arena);
        defer req.deinit();
        const owned_body = try call_arena.allocator().dupe(u8, request_json);
        try req.sendBodyComplete(owned_body);

        var redirect_buf: [8192]u8 = undefined;
        var response = try req.receiveHead(&redirect_buf);
        const snapshot = try self.snapshotHead(&response.head, &call_arena);

        if (snapshot.status < 200 or snapshot.status >= 300) {
            const body = try self.readBody(&response, connect.max_error_body, call_arena.allocator());
            return self.fail(snapshot, body);
        }
        const body = try self.readBody(&response, connect.max_unary_body, call_arena.allocator());
        return JsonDoc.parse(self.backing, body);
    }

    /// Call a server-streaming RPC with a protoJSON request document.
    /// Redirects are not followed on streams; the live response is owned by
    /// the returned `Stream` and released by `Stream.deinit()`.
    ///
    /// The stream is heap-allocated so the response's borrow of its request
    /// stays valid; free it with `stream.deinit()`.
    pub fn callStream(
        self: *TokulyClient,
        service_name: []const u8,
        method_name: []const u8,
        request_json: []const u8,
    ) CallError!*Stream {
        var call_arena = std.heap.ArenaAllocator.init(self.backing);
        errdefer call_arena.deinit();

        const url = try config.joinPath(call_arena.allocator(), self.base_url, service_name, method_name);
        const owned_body = try call_arena.allocator().dupe(u8, request_json);

        const state = try self.backing.create(Stream);
        errdefer self.backing.destroy(state);
        state.* = .{
            .client = self,
            .req = undefined,
            .response = undefined,
            .arena = call_arena,
            .transfer = undefined,
            .body = null,
            .started = false,
            .done = false,
        };
        // From here the state lives at a stable address: the response may
        // safely borrow the request.
        state.req = try self.sendHeadStream(url, connect.stream_content_type, &state.arena);
        errdefer state.req.deinit();
        try state.req.sendBodyComplete(owned_body);

        var redirect_buf: [8192]u8 = undefined;
        state.response = try state.req.receiveHead(&redirect_buf);
        const snapshot = try self.snapshotHead(&state.response.head, &state.arena);

        if (snapshot.status < 200 or snapshot.status >= 300) {
            const body = try self.readBody(&state.response, connect.max_error_body, state.arena.allocator());
            state.req.deinit();
            state.arena.deinit();
            self.backing.destroy(state);
            return self.fail(snapshot, body);
        }
        return state;
    }

    // -- internals ---------------------------------------------------------

    const HeadSnapshot = struct {
        status: u16,
        content_type: ?[]const u8,
        reason: ?[]const u8,
        headers: []const std.http.Header,
    };

    fn sendHead(
        self: *TokulyClient,
        url: []const u8,
        content_type: []const u8,
        call_arena: *std.heap.ArenaAllocator,
    ) !std.http.Client.Request {
        const uri = try std.Uri.parse(url);
        const headers = try self.requestHeaders(call_arena);
        return self.http.request(.POST, uri, .{
            .headers = .{ .content_type = .{ .override = content_type } },
            .extra_headers = headers,
        });
    }

    fn sendHeadStream(
        self: *TokulyClient,
        url: []const u8,
        content_type: []const u8,
        call_arena: *std.heap.ArenaAllocator,
    ) !std.http.Client.Request {
        const uri = try std.Uri.parse(url);
        const headers = try self.requestHeaders(call_arena);
        return self.http.request(.POST, uri, .{
            .headers = .{ .content_type = .{ .override = content_type } },
            .extra_headers = headers,
            .redirect_behavior = .not_allowed,
        });
    }

    fn requestHeaders(
        self: *TokulyClient,
        call_arena: *std.heap.ArenaAllocator,
    ) ![]const std.http.Header {
        const aa = call_arena.allocator();
        var headers: [3]std.http.Header = undefined;
        var count: usize = 0;
        headers[count] = .{ .name = "connect-protocol-version", .value = connect.protocol_version };
        count += 1;
        const token: ?[]const u8 = if (self.token_provider) |provider|
            provider()
        else
            self.access_token;
        if (token) |t| {
            const value = try std.fmt.allocPrint(aa, "Bearer {s}", .{t});
            headers[count] = .{ .name = "authorization", .value = value };
            count += 1;
        }
        if (self.client_platform) |platform| {
            headers[count] = .{ .name = connect.tokuly_client_header, .value = platform };
            count += 1;
        }
        return try aa.dupe(std.http.Header, headers[0..count]);
    }

    /// Copy everything needed from the response head before `reader()` is
    /// called (which invalidates head memory).
    fn snapshotHead(
        self: *TokulyClient,
        head: *const std.http.Client.Response.Head,
        call_arena: *std.heap.ArenaAllocator,
    ) !HeadSnapshot {
        _ = self;
        const aa = call_arena.allocator();
        const status: u16 = @intFromEnum(head.status);
        const content_type: ?[]const u8 = if (head.content_type) |ct|
            try aa.dupe(u8, ct)
        else
            null;
        var list: std.ArrayList(std.http.Header) = .empty;
        var it = head.iterateHeaders();
        var reason: ?[]const u8 = null;
        while (it.next()) |header| {
            const name = try aa.dupe(u8, header.name);
            const value = try aa.dupe(u8, header.value);
            try list.append(aa, .{ .name = name, .value = value });
            if (std.ascii.eqlIgnoreCase(name, connect.tokuly_error_header)) {
                reason = value;
            }
        }
        return .{
            .status = status,
            .content_type = content_type,
            .reason = reason,
            .headers = try list.toOwnedSlice(aa),
        };
    }

    fn readBody(
        self: *TokulyClient,
        response: *std.http.Client.Response,
        limit: usize,
        allocator: std.mem.Allocator,
    ) ![]u8 {
        _ = self;
        var transfer: [8192]u8 = undefined;
        const reader = response.reader(&transfer);
        return reader.allocRemaining(allocator, .limited(limit));
    }

    fn fail(
        self: *TokulyClient,
        snapshot: HeadSnapshot,
        body: []const u8,
    ) CallError {
        self.err_arena.deinit();
        self.err_arena = std.heap.ArenaAllocator.init(self.backing);
        const aa = self.err_arena.allocator();

        var info = connect.ErrorInfo{
            .kind = .gateway_error,
            .http_status = snapshot.status,
            .headers = &.{},
        };
        if (connect.isJsonContentType(snapshot.content_type)) {
            const parts = connect.parseConnectErrorBody(aa, body);
            info.kind = .connect_error;
            info.code = parts.code;
            info.message = parts.message;
            info.details_json = parts.details_json;
        } else {
            const kept = body[0..@min(body.len, connect.max_error_body)];
            info.raw_body = aa.dupe(u8, kept) catch "";
        }
        if (snapshot.reason) |reason| {
            info.reason = aa.dupe(u8, reason) catch "";
        }
        var owned: std.ArrayList(std.http.Header) = .empty;
        for (snapshot.headers) |header| {
            const name = aa.dupe(u8, header.name) catch continue;
            const value = aa.dupe(u8, header.value) catch continue;
            owned.append(aa, .{ .name = name, .value = value }) catch continue;
        }
        info.headers = owned.toOwnedSlice(aa) catch &.{};
        self.last_err = info;
        return error.TokulyApiError;
    }
};

/// Incremental server-streaming response iterator.
///
/// Obtain via `TokulyClient.callStream` or a generated `watch_*` wrapper.
/// Each `next()` yields the next data message as soon as its Connect
/// envelope arrives; a clean end-frame returns null, and an error end-frame
/// returns `error.TokulyApiError` (detail in `client.lastError()`).
///
/// A Stream is heap-allocated and must be freed with `deinit()`; it borrows
/// its client, which must outlive it.
pub const Stream = struct {
    client: *TokulyClient,
    req: std.http.Client.Request,
    response: std.http.Client.Response,
    arena: std.heap.ArenaAllocator,
    transfer: [8192]u8,
    body: ?*std.Io.Reader,
    started: bool,
    done: bool,

    pub fn deinit(self: *Stream) void {
        const backing = self.client.backing;
        self.req.deinit();
        self.arena.deinit();
        backing.destroy(self);
    }

    pub fn next(self: *Stream) CallError!?JsonDoc {
        if (self.done) return null;
        if (!self.started) {
            self.body = self.response.reader(&self.transfer);
            self.started = true;
        }
        const reader = self.body.?;

        const header = reader.takeArray(connect.envelope_header_len) catch |err| {
            if (err == error.EndOfStream) {
                // Tolerant clean end: servers normally send an end-frame,
                // but a truncated-at-boundary stream is still "no more data".
                self.done = true;
                return null;
            }
            return err;
        };
        const decoded = connect.decodeEnvelopeHeader(header);
        if (decoded.length > connect.max_stream_message) {
            return error.StreamMessageTooLarge;
        }
        const payload = try reader.take(@as(usize, decoded.length));
        if (decoded.flags & connect.flag_end_stream != 0) {
            self.done = true;
            return self.finishEndFrame(payload);
        }
        const doc = try JsonDoc.parse(self.client.backing, payload);
        return doc;
    }

    fn finishEndFrame(self: *Stream, payload: []const u8) CallError!?JsonDoc {
        const trimmed = std.mem.trim(u8, payload, " \t\r\n");
        if (trimmed.len == 0 or std.mem.eql(u8, trimmed, "{}")) return null;
        self.client.err_arena.deinit();
        self.client.err_arena = std.heap.ArenaAllocator.init(self.client.backing);
        const aa = self.client.err_arena.allocator();

        // Copy code/message out of the parsed doc while it is still alive.
        var owned_code: []const u8 = "";
        var owned_message: []const u8 = "";
        if (std.json.parseFromSlice(
            std.json.Value,
            std.heap.page_allocator,
            trimmed,
            .{},
        )) |parsed| {
            defer parsed.deinit();
            if (parsed.value == .object) {
                if (parsed.value.object.get("error")) |err_value| {
                    if (err_value == .object) {
                        if (err_value.object.get("code")) |code_value| {
                            if (code_value == .string) {
                                owned_code = aa.dupe(u8, code_value.string) catch "";
                            }
                        }
                        if (err_value.object.get("message")) |message_value| {
                            if (message_value == .string) {
                                owned_message = aa.dupe(u8, message_value.string) catch "";
                            }
                        }
                    }
                }
            }
        } else |_| {}
        if (owned_code.len == 0 and owned_message.len == 0) return null;

        self.client.last_err = .{
            .kind = .connect_error,
            .http_status = 200,
            .code = owned_code,
            .message = owned_message,
            .details_json = "[]",
        };
        return error.TokulyApiError;
    }
};

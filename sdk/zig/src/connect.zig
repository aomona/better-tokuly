//! Connect-protocol wire helpers for the Tokuly Zig SDK.
//!
//! Covers the transport/runtime contract shared by every Tokuly SDK:
//! request paths, Connect headers, bearer auth, Connect JSON error
//! preservation (code/message/details/metadata, `x-tokuly-error`), non-JSON
//! gateway errors, and the Connect streaming envelope framing used by the
//! four server-streaming RPCs.
//!
//! This module performs no I/O. Transport lives in `client.zig`; the
//! incremental envelope logic here is exercised with adversarial chunk
//! splits in the unit tests below so streaming is decoded incrementally,
//! never by buffering a whole response before parsing.

const std = @import("std");

/// Value of the `connect-protocol-version` header sent on every RPC.
pub const protocol_version: []const u8 = "1";

/// Content type for unary RPCs (Connect JSON protocol).
pub const unary_content_type: []const u8 = "application/json";
/// Content type for server-streaming RPCs (Connect streaming JSON protocol).
pub const stream_content_type: []const u8 = "application/connect+json";

/// Machine-readable reason header preserved on errors.
pub const tokuly_error_header: []const u8 = "x-tokuly-error";
/// Client/platform identification header.
pub const tokuly_client_header: []const u8 = "x-tokuly-client";

/// Connect envelope flags: a data message carrying one protoJSON value.
pub const flag_data: u8 = 0x00;
/// Connect envelope flags: end-of-stream marker. The payload is an
/// EndStreamResponse JSON object: `{"metadata": {...}, "error": {...}}`.
/// Bit 1 (0x02) is the end-stream bit; bit 0 (0x01) would mean compressed,
/// which this SDK never sends.
pub const flag_end_stream: u8 = 0x02;

pub const envelope_header_len: usize = 5;

/// Upper bound for a single unary response body (16 MiB).
pub const max_unary_body: usize = 16 * 1024 * 1024;
/// Upper bound for an error body kept for diagnostics (1 MiB).
pub const max_error_body: usize = 1024 * 1024;
/// Upper bound for a single streaming message payload (16 MiB).
pub const max_stream_message: usize = 16 * 1024 * 1024;

/// How an API failure should be interpreted.
pub const ErrorKind = enum {
    /// The server spoke Connect: `{"code": ..., "message": ..., "details": [...]}`.
    connect_error,
    /// A gateway/proxy answered with a non-JSON body before Connect traffic
    /// reached the server. Only the HTTP status and raw body survive.
    gateway_error,
};

/// Complete, machine-branchable failure information for one API call.
///
/// `TokulyClient.lastError()` returns the most recent value; it stays valid
/// until the next call on the same client.
pub const ErrorInfo = struct {
    kind: ErrorKind,
    /// HTTP status of the response (e.g. 429, 502).
    http_status: u16,
    /// Connect error code in snake_case (e.g. "resource_exhausted").
    /// Empty for gateway errors.
    code: []const u8 = "",
    /// Human-readable message from the server. Empty for gateway errors.
    message: []const u8 = "",
    /// Raw JSON of the Connect `details` array (`"[]"` when absent).
    details_json: []const u8 = "[]",
    /// Value of the `x-tokuly-error` response header, if present.
    reason: []const u8 = "",
    /// Raw body for non-JSON gateway errors. Empty otherwise.
    raw_body: []const u8 = "",
    /// All response headers (metadata), owned by the client's error arena.
    headers: []const std.http.Header = &.{},

    /// Case-insensitive response metadata lookup.
    pub fn header(self: ErrorInfo, name: []const u8) ?[]const u8 {
        return findHeader(self.headers, name);
    }
};

/// Errors returned for API-level failures. Use `TokulyClient.lastError()`
/// to inspect the full `ErrorInfo`.
pub const ApiError = error{TokulyApiError};

/// Known Connect error codes (snake_case, as sent over the wire).
pub const known_codes: []const []const u8 = &.{
    "canceled",          "unknown",            "invalid_argument",
    "deadline_exceeded", "not_found",          "already_exists",
    "permission_denied", "resource_exhausted", "failed_precondition",
    "aborted",           "out_of_range",       "unimplemented",
    "internal",          "unavailable",        "data_loss",
    "unauthenticated",
};

pub fn isKnownCode(code: []const u8) bool {
    for (known_codes) |known| {
        if (std.mem.eql(u8, known, code)) return true;
    }
    return false;
}

/// Encode one Connect streaming envelope: flags + big-endian length + payload.
pub fn encodeEnvelope(
    allocator: std.mem.Allocator,
    flags: u8,
    payload: []const u8,
) ![]u8 {
    const out = try allocator.alloc(u8, envelope_header_len + payload.len);
    out[0] = flags;
    std.mem.writeInt(u32, out[1..5], @intCast(payload.len), .big);
    @memcpy(out[envelope_header_len..], payload);
    return out;
}

/// Decode a 5-byte envelope header into flags and payload length.
pub fn decodeEnvelopeHeader(header: *const [envelope_header_len]u8) struct {
    flags: u8,
    length: u32,
} {
    return .{
        .flags = header[0],
        .length = std.mem.readInt(u32, header[1..5], .big),
    };
}

/// Incremental envelope splitter: feed arbitrary byte chunks, pull out
/// complete envelopes one at a time. Returned payloads are owned by the
/// caller (allocated from the `EnvelopeSplitter`'s allocator).
pub const EnvelopeSplitter = struct {
    allocator: std.mem.Allocator,
    buffer: std.ArrayList(u8),

    pub fn init(allocator: std.mem.Allocator) EnvelopeSplitter {
        return .{ .allocator = allocator, .buffer = .empty };
    }

    pub fn deinit(self: *EnvelopeSplitter) void {
        self.buffer.deinit(self.allocator);
    }

    pub fn feed(self: *EnvelopeSplitter, chunk: []const u8) !void {
        try self.buffer.appendSlice(self.allocator, chunk);
    }

    pub const Envelope = struct {
        flags: u8,
        payload: []u8,
    };

    /// Returns the next complete envelope, or null when more bytes are
    /// needed. The payload is heap-allocated; free it with the same
    /// allocator passed to `init`.
    pub fn next(self: *EnvelopeSplitter) !?Envelope {
        const items = self.buffer.items;
        if (items.len < envelope_header_len) return null;
        const header: *const [envelope_header_len]u8 = items[0..envelope_header_len];
        const decoded = decodeEnvelopeHeader(header);
        if (decoded.length > max_stream_message) return error.StreamMessageTooLarge;
        const total: usize = envelope_header_len + decoded.length;
        if (items.len < total) return null;
        const payload = try self.allocator.dupe(u8, items[envelope_header_len..total]);
        std.mem.copyForwards(u8, items, items[total..]);
        self.buffer.items.len -= total;
        return .{ .flags = decoded.flags, .payload = payload };
    }
};

/// Parsed Connect error parts owned by `allocator`. Never fails: malformed
/// JSON yields empty fields rather than an error, so callers can always
/// report *something*.
pub const ConnectErrorParts = struct {
    code: []const u8,
    message: []const u8,
    details_json: []const u8,
};

pub fn parseConnectErrorBody(
    allocator: std.mem.Allocator,
    body: []const u8,
) ConnectErrorParts {
    var parts = ConnectErrorParts{ .code = "", .message = "", .details_json = "[]" };
    const parsed = std.json.parseFromSlice(
        std.json.Value,
        allocator,
        body,
        .{},
    ) catch return parts;
    defer parsed.deinit();
    if (parsed.value != .object) return parts;
    const obj = parsed.value.object;
    if (obj.get("code")) |code| {
        if (code == .string) parts.code = allocator.dupe(u8, code.string) catch "";
    }
    if (obj.get("message")) |message| {
        if (message == .string) parts.message = allocator.dupe(u8, message.string) catch "";
    }
    if (obj.get("details")) |_| {
        // Keep the details JSON verbatim; re-scan the body slice instead of
        // re-serializing so field order/whitespace survive.
        const raw = extractDetailsRaw(body);
        parts.details_json = allocator.dupe(u8, raw) catch "[]";
    }
    return parts;
}

/// Extract the raw `details` array slice from a Connect error body, or "[]".
/// A tiny brace/bracket scanner is enough: details is a top-level array.
fn extractDetailsRaw(body: []const u8) []const u8 {
    const key = "\"details\"";
    const at = std.mem.indexOf(u8, body, key) orelse return "[]";
    var i = at + key.len;
    while (i < body.len and (body[i] == ' ' or body[i] == '\t' or body[i] == '\n' or body[i] == '\r' or body[i] == ':')) : (i += 1) {}
    if (i >= body.len or body[i] != '[') return "[]";
    var depth: usize = 0;
    var in_string = false;
    var escape = false;
    var j = i;
    while (j < body.len) : (j += 1) {
        const c = body[j];
        if (in_string) {
            if (escape) {
                escape = false;
            } else if (c == '\\') {
                escape = true;
            } else if (c == '"') {
                in_string = false;
            }
        } else if (c == '"') {
            in_string = true;
        } else if (c == '[') {
            depth += 1;
        } else if (c == ']') {
            depth -= 1;
            if (depth == 0) return body[i .. j + 1];
        }
    }
    return "[]";
}

/// True when `content_type` looks like JSON (Connect JSON errors included).
pub fn isJsonContentType(content_type: ?[]const u8) bool {
    const ct = content_type orelse return false;
    var it = std.mem.splitScalar(u8, ct, ';');
    const mime = std.mem.trim(u8, it.first(), " \t");
    if (std.ascii.eqlIgnoreCase(mime, "application/json")) return true;
    if (std.ascii.eqlIgnoreCase(mime, "application/connect+json")) return true;
    return false;
}

/// Case-insensitive header lookup over raw `name: value` pairs.
pub fn findHeader(headers: []const std.http.Header, name: []const u8) ?[]const u8 {
    for (headers) |header| {
        if (std.ascii.eqlIgnoreCase(header.name, name)) return header.value;
    }
    return null;
}

// ---------------------------------------------------------------------------
// Unit tests (pure wire logic; no network).
// ---------------------------------------------------------------------------

test "envelope round-trips flags and payload" {
    const allocator = std.testing.allocator;
    const payload = "{\"location\":{\"userId\":\"user-1\"}}";
    const framed = try encodeEnvelope(allocator, flag_data, payload);
    defer allocator.free(framed);
    try std.testing.expectEqual(@as(usize, 5 + payload.len), framed.len);
    try std.testing.expectEqual(flag_data, framed[0]);
    const decoded = decodeEnvelopeHeader(framed[0..5]);
    try std.testing.expectEqual(flag_data, decoded.flags);
    try std.testing.expectEqual(@as(u32, @intCast(payload.len)), decoded.length);
    try std.testing.expectEqualStrings(payload, framed[5..]);
}

test "end-stream envelope uses the end bit" {
    const allocator = std.testing.allocator;
    const end_payload = "{\"error\":{\"code\":\"permission_denied\"}}";
    const framed = try encodeEnvelope(allocator, flag_end_stream, end_payload);
    defer allocator.free(framed);
    const decoded = decodeEnvelopeHeader(framed[0..5]);
    try std.testing.expect(decoded.flags & flag_end_stream != 0);
}

test "splitter decodes one-byte-at-a-time feeds" {
    const allocator = std.testing.allocator;
    var splitter = EnvelopeSplitter.init(allocator);
    defer splitter.deinit();

    const first = try encodeEnvelope(allocator, flag_data, "{\"a\":1}");
    defer allocator.free(first);
    const second = try encodeEnvelope(allocator, flag_end_stream, "{}");
    defer allocator.free(second);

    // Feed every byte individually: incremental decoding must still work.
    for (first) |byte| {
        try splitter.feed(&.{byte});
        // Only the final byte completes the envelope.
        if (splitter.buffer.items.len < first.len) {
            try std.testing.expect(try splitter.next() == null);
        }
    }
    const first_out = (try splitter.next()).?;
    defer allocator.free(first_out.payload);
    try std.testing.expectEqual(flag_data, first_out.flags);
    try std.testing.expectEqualStrings("{\"a\":1}", first_out.payload);

    try splitter.feed(second);
    const second_out = (try splitter.next()).?;
    defer allocator.free(second_out.payload);
    try std.testing.expect(second_out.flags & flag_end_stream != 0);
    try std.testing.expectEqualStrings("{}", second_out.payload);
    try std.testing.expect(try splitter.next() == null);
}

test "splitter handles coalesced envelopes and partial headers" {
    const allocator = std.testing.allocator;
    var splitter = EnvelopeSplitter.init(allocator);
    defer splitter.deinit();

    const a = try encodeEnvelope(allocator, flag_data, "aa");
    defer allocator.free(a);
    const b = try encodeEnvelope(allocator, flag_data, "b");
    defer allocator.free(b);

    var both: std.ArrayList(u8) = .empty;
    defer both.deinit(allocator);
    try both.appendSlice(allocator, a);
    try both.appendSlice(allocator, b);

    // Split in the middle of the second header.
    try splitter.feed(both.items[0 .. a.len + 3]);
    const first_out = (try splitter.next()).?;
    defer allocator.free(first_out.payload);
    try std.testing.expectEqualStrings("aa", first_out.payload);
    try std.testing.expect(try splitter.next() == null);

    try splitter.feed(both.items[a.len + 3 ..]);
    const second_out = (try splitter.next()).?;
    defer allocator.free(second_out.payload);
    try std.testing.expectEqualStrings("b", second_out.payload);
}

test "connect error body keeps code, message and details" {
    const allocator = std.testing.allocator;
    const body =
        "{\"code\":\"resource_exhausted\",\"message\":\"too many handle checks\"," ++
        "\"details\":[{\"type\":\"google.protobuf.StringValue\",\"value\":\"RATE_LIMITED\"}]}";
    const parts = parseConnectErrorBody(allocator, body);
    defer {
        allocator.free(parts.code);
        allocator.free(parts.message);
        allocator.free(parts.details_json);
    }
    try std.testing.expectEqualStrings("resource_exhausted", parts.code);
    try std.testing.expectEqualStrings("too many handle checks", parts.message);
    try std.testing.expect(isKnownCode(parts.code));
    try std.testing.expectEqualStrings(
        "[{\"type\":\"google.protobuf.StringValue\",\"value\":\"RATE_LIMITED\"}]",
        parts.details_json,
    );
}

test "malformed error body degrades to empty fields" {
    const allocator = std.testing.allocator;
    // Nothing is heap-allocated for an unparseable body, so nothing to free.
    const parts = parseConnectErrorBody(allocator, "not json{{");
    try std.testing.expectEqualStrings("", parts.code);
    try std.testing.expectEqualStrings("", parts.message);
    try std.testing.expectEqualStrings("[]", parts.details_json);
}

test "content-type sniffing" {
    try std.testing.expect(isJsonContentType("application/json"));
    try std.testing.expect(isJsonContentType("application/json; charset=utf-8"));
    try std.testing.expect(isJsonContentType("application/connect+json"));
    try std.testing.expect(isJsonContentType("Application/JSON"));
    try std.testing.expect(!isJsonContentType("text/plain"));
    try std.testing.expect(!isJsonContentType(null));
}

test "header lookup is case-insensitive" {
    const headers: []const std.http.Header = &.{
        .{ .name = "Content-Type", .value = "application/json" },
        .{ .name = "X-Tokuly-Error", .value = "RATE_LIMITED" },
    };
    try std.testing.expectEqualStrings("RATE_LIMITED", findHeader(headers, "x-tokuly-error").?);
    try std.testing.expectEqualStrings("application/json", findHeader(headers, "content-type").?);
    try std.testing.expectEqual(@as(?[]const u8, null), findHeader(headers, "missing"));
}

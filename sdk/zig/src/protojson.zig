//! protoJSON convention helpers.
//!
//! The Connect JSON protocol speaks protoJSON: lowerCamelCase field names,
//! enums as `ENUM_VALUE` strings, int64/uint64 as decimal strings, bytes as
//! base64, `google.protobuf.Timestamp` as RFC 3339, and exactly one member
//! set per `oneof`. Requests and responses pass through this SDK as JSON
//! documents, so these helpers let callers (and the contract tests) build
//! and validate values the same way schema-aware SDKs do.

const std = @import("std");

/// Encode raw bytes the way protoJSON `bytes` fields look on the wire.
pub fn base64Encode(allocator: std.mem.Allocator, raw: []const u8) ![]u8 {
    const alphabet = std.base64.standard.alphabet_chars;
    const len = std.base64.standard.Encoder.calcSize(raw.len);
    const out = try allocator.alloc(u8, len);
    _ = std.base64.standard.Encoder.encode(out, raw);
    _ = alphabet;
    return out;
}

/// Decode a protoJSON `bytes` (base64) field.
pub fn base64Decode(allocator: std.mem.Allocator, encoded: []const u8) ![]u8 {
    const len = try std.base64.standard.Decoder.calcSizeForSlice(encoded);
    const out = try allocator.alloc(u8, len);
    errdefer allocator.free(out);
    try std.base64.standard.Decoder.decode(out, encoded);
    return out;
}

/// Render an i64 the way protoJSON `int64` fields look on the wire.
pub fn int64ToString(allocator: std.mem.Allocator, value: i64) ![]u8 {
    return std.fmt.allocPrint(allocator, "{d}", .{value});
}

/// True when `value` is a valid protoJSON int64/uint64 decimal string.
pub fn isInt64String(value: []const u8) bool {
    if (value.len == 0) return false;
    var rest = value;
    if (rest[0] == '-' or rest[0] == '+') {
        if (rest.len == 1) return false;
        rest = rest[1..];
    }
    for (rest) |c| {
        if (c < '0' or c > '9') return false;
    }
    return true;
}

/// True when `value` is shaped like a protoJSON enum name (SCREAMING_CASE).
pub fn isEnumName(value: []const u8) bool {
    if (value.len == 0) return false;
    for (value) |c| {
        const ok = (c >= 'A' and c <= 'Z') or (c >= '0' and c <= '9') or c == '_';
        if (!ok) return false;
    }
    return true;
}

/// True when `value` is shaped like an RFC 3339 UTC timestamp
/// (`YYYY-MM-DDTHH:MM:SSZ`, optional fractional seconds), as produced for
/// `google.protobuf.Timestamp` fields.
pub fn isTimestampString(value: []const u8) bool {
    // Minimal shape check: "2026-12-01T10:00:00Z" with optional ".frac".
    if (value.len < 20) return false;
    if (value[4] != '-' or value[7] != '-' or value[10] != 'T' or
        value[13] != ':' or value[16] != ':') return false;
    if (value[value.len - 1] != 'Z') return false;
    for ([_]usize{ 0, 1, 2, 3, 5, 6, 8, 9, 11, 12, 14, 15, 17, 18 }) |i| {
        if (value[i] < '0' or value[i] > '9') return false;
    }
    return true;
}

/// True when a JSON object has at most one of `fields` set to a non-null
/// value: the protoJSON encoding of a `oneof`.
pub fn isOneofExclusive(obj: std.json.ObjectMap, fields: []const []const u8) bool {
    var set: usize = 0;
    for (fields) |field| {
        if (obj.get(field)) |value| {
            if (value != .null) set += 1;
        }
    }
    return set <= 1;
}

test "bytes round-trip through base64" {
    const allocator = std.testing.allocator;
    const raw = &[_]u8{ 0x01, 0x02, 0x03 };
    const encoded = try base64Encode(allocator, raw);
    defer allocator.free(encoded);
    try std.testing.expectEqualStrings("AQID", encoded);
    const decoded = try base64Decode(allocator, encoded);
    defer allocator.free(decoded);
    try std.testing.expectEqualSlices(u8, raw, decoded);
}

test "int64 uses decimal strings" {
    const allocator = std.testing.allocator;
    const rendered = try int64ToString(allocator, 3600);
    defer allocator.free(rendered);
    try std.testing.expectEqualStrings("3600", rendered);
    try std.testing.expect(isInt64String("3600"));
    try std.testing.expect(isInt64String("-12"));
    try std.testing.expect(!isInt64String(""));
    try std.testing.expect(!isInt64String("36a0"));
    try std.testing.expect(!isInt64String("3.5"));
    try std.testing.expect(!isInt64String("--3"));
}

test "enum and timestamp shapes" {
    try std.testing.expect(isEnumName("PLATFORM_ANDROID"));
    try std.testing.expect(isEnumName("SPACE_AUDIENCE_FRIENDS"));
    try std.testing.expect(!isEnumName("platformAndroid"));
    try std.testing.expect(!isEnumName(""));

    try std.testing.expect(isTimestampString("2026-12-01T10:00:00Z"));
    try std.testing.expect(isTimestampString("2026-12-01T10:00:00.123Z"));
    try std.testing.expect(!isTimestampString("2026-12-01 10:00:00"));
    try std.testing.expect(!isTimestampString("tomorrow"));
}

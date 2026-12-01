//! Minimal in-process HTTP/1.1 mock server for the SDK's contract tests.
//!
//! Raw TCP on purpose: it exercises the real `std.http.Client` transport
//! (no in-process shortcuts) while staying dependency-free. Each response
//! carries `Connection: close` and the connection is closed afterwards, so
//! tests use one TokulyClient per call and never depend on pool reuse.

const std = @import("std");

pub const Header = struct {
    name: []const u8,
    value: []const u8,
};

pub const Ctx = struct {
    method: []const u8,
    path: []const u8,
    headers: []const Header,
    body: []const u8,
};

pub const Response = struct {
    status: u16 = 200,
    content_type: []const u8 = "application/json",
    extra_headers: []const Header = &.{},
    body: []const u8 = "{}",
    /// When true, the body is sent with `Transfer-Encoding: chunked` in
    /// small pieces with a short pause between them, exercising the
    /// client's incremental streaming decode.
    chunked: bool = false,
};

pub const Handler = *const fn (userdata: *anyopaque, ctx: Ctx) Response;

fn reasonPhrase(status: u16) []const u8 {
    return switch (status) {
        200 => "OK",
        400 => "Bad Request",
        401 => "Unauthorized",
        404 => "Not Found",
        409 => "Conflict",
        429 => "Too Many Requests",
        500 => "Internal Server Error",
        502 => "Bad Gateway",
        else => "Unknown",
    };
}

pub const MockServer = struct {
    allocator: std.mem.Allocator,
    net_server: std.net.Server,
    thread: ?std.Thread = null,
    running: std.atomic.Value(bool),
    handler: Handler,
    userdata: *anyopaque,

    pub fn init(allocator: std.mem.Allocator, handler: Handler, userdata: *anyopaque) !*MockServer {
        const address = try std.net.Address.parseIp("127.0.0.1", 0);
        const net_server = try address.listen(.{ .reuse_address = true });
        const self = try allocator.create(MockServer);
        self.* = .{
            .allocator = allocator,
            .net_server = net_server,
            .running = std.atomic.Value(bool).init(true),
            .handler = handler,
            .userdata = userdata,
        };
        self.thread = try std.Thread.spawn(.{}, acceptLoop, .{self});
        return self;
    }

    pub fn port(self: *MockServer) u16 {
        return self.net_server.listen_address.getPort();
    }

    pub fn url(self: *MockServer, buf: []u8) ![]u8 {
        return std.fmt.bufPrint(buf, "http://127.0.0.1:{d}", .{self.port()});
    }

    pub fn deinit(self: *MockServer) void {
        self.running.store(false, .release);
        // Unblock accept() with a throwaway connection.
        if (std.net.Address.parseIp("127.0.0.1", self.port())) |address| {
            if (std.net.tcpConnectToAddress(address)) |stream| {
                stream.close();
            } else |_| {}
        } else |_| {}
        if (self.thread) |thread| {
            thread.join();
            self.thread = null;
        }
        self.net_server.deinit();
        self.allocator.destroy(self);
    }

    fn acceptLoop(self: *MockServer) void {
        while (self.running.load(.acquire)) {
            const conn = self.net_server.accept() catch continue;
            self.handleConn(conn) catch {};
        }
    }

    fn handleConn(self: *MockServer, conn: std.net.Server.Connection) !void {
        defer conn.stream.close();
        var arena = std.heap.ArenaAllocator.init(self.allocator);
        defer arena.deinit();
        const aa = arena.allocator();

        // Read the head first (until \r\n\r\n), then exactly
        // content-length body bytes. Never read-until-EOF: clients use
        // keep-alive and will not half-close.
        var net_buf: [65536]u8 = undefined;
        var stream_reader = conn.stream.reader(&net_buf);
        const io_r = stream_reader.interface();

        var head_len: usize = 0;
        while (true) {
            const buffered = io_r.buffered();
            if (std.mem.indexOf(u8, buffered, "\r\n\r\n")) |i| {
                head_len = i + 4;
                break;
            }
            if (buffered.len >= net_buf.len) return error.HeadTooLarge;
            io_r.fillMore() catch return;
        }
        const head = try aa.dupe(u8, io_r.buffered()[0..head_len]);
        io_r.toss(head_len);

        var lines = std.mem.splitSequence(u8, head[0 .. head.len - 4], "\r\n");
        const request_line = lines.next() orelse return;
        var rl = std.mem.splitScalar(u8, request_line, ' ');
        const method = try aa.dupe(u8, rl.next() orelse return);
        const path = try aa.dupe(u8, rl.next() orelse return);

        var headers: std.ArrayList(Header) = .empty;
        var content_length: usize = 0;
        while (lines.next()) |line| {
            if (std.mem.indexOfScalar(u8, line, ':')) |colon| {
                const name = std.mem.trim(u8, line[0..colon], " \t");
                const value = std.mem.trim(u8, line[colon + 1 ..], " \t");
                headers.append(aa, .{ .name = name, .value = value }) catch return;
                if (std.ascii.eqlIgnoreCase(name, "content-length")) {
                    content_length = std.fmt.parseInt(usize, value, 10) catch 0;
                }
            }
        }

        var body = try aa.alloc(u8, content_length);
        var got: usize = 0;
        // Bytes already buffered past the head come first.
        while (got < content_length) {
            const avail = io_r.buffered();
            if (avail.len > 0) {
                const n = @min(avail.len, content_length - got);
                @memcpy(body[got .. got + n], avail[0..n]);
                io_r.toss(n);
                got += n;
            } else {
                io_r.fillMore() catch return;
            }
        }

        const ctx = Ctx{
            .method = method,
            .path = path,
            .headers = headers.items,
            .body = body,
        };
        const response = self.handler(self.userdata, ctx);
        try self.writeResponse(conn, response);
    }

    fn writeResponse(self: *MockServer, conn: std.net.Server.Connection, response: Response) !void {
        _ = self;
        var writer_buf: [8192]u8 = undefined;
        var writer = conn.stream.writer(&writer_buf);
        const w = &writer.interface;
        try w.print("HTTP/1.1 {d} {s}\r\n", .{ response.status, reasonPhrase(response.status) });
        try w.print("content-type: {s}\r\n", .{response.content_type});
        try w.writeAll("connection: close\r\n");
        for (response.extra_headers) |header| {
            try w.print("{s}: {s}\r\n", .{ header.name, header.value });
        }
        if (response.chunked) {
            try w.writeAll("transfer-encoding: chunked\r\n\r\n");
            try w.flush();
            // Small pieces with a pause: the client must decode
            // incrementally rather than waiting for the whole body.
            var offset: usize = 0;
            while (offset < response.body.len) {
                const piece = @min(7, response.body.len - offset);
                try w.print("{x}\r\n", .{piece});
                try w.writeAll(response.body[offset .. offset + piece]);
                try w.writeAll("\r\n");
                try w.flush();
                std.Thread.sleep(2 * std.time.ns_per_ms);
                offset += piece;
            }
            // A final empty chunk terminates the body.
            try w.writeAll("0\r\n\r\n");
            try w.flush();
        } else {
            try w.print("content-length: {d}\r\n\r\n", .{response.body.len});
            try w.writeAll(response.body);
            try w.flush();
        }
    }
};

/// Read helper: find a header in a recorded request context.
pub fn ctxHeader(ctx: Ctx, name: []const u8) ?[]const u8 {
    for (ctx.headers) |header| {
        if (std.ascii.eqlIgnoreCase(header.name, name)) return header.value;
    }
    return null;
}

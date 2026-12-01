# Tokuly Zig SDK

A Zig client for the whole Tokuly API (123 services / 1156 RPCs).

Japanese documentation is in [README.ja.md](README.ja.md).

## Support tier

**Tier 2: generated dynamic SDK (explicitly not a typed SDK).**

- Zig has no maintained, production-grade protobuf generator/runtime (nothing comparable to `protobuf-es` or `prost`), so message types are not generated as Zig structs. Requests and responses travel as **protoJSON documents** (`[]const u8` in, parsed JSON out).
- This is not a typeless draft: **wrappers for all 1156 RPCs** are generated from `sdk/catalog/rpcs.json` (the compiler-validated catalog derived from the protobuf `FileDescriptorSet`, never from `.proto` text). Callers never hand-write service or method name strings; names, paths, streaming kinds, and request/response type names are all fixed in generated code.
- If a mature Zig protobuf implementation appears, the plan is to swap in generated message types while keeping this transport/error/streaming layer.

## Requirements

- Zig 0.15.x (check with `zig version`; developed and verified with 0.15.2)
- No dependencies (stdlib only: `std.http.Client`, `std.json`, `std.net`)
- A bearer token is only needed for the real API. Tests run against a local mock only.

## Install / build / test / example

```bash
cd sdk/zig
zig build            # build the static library
zig build test       # all tests (local mock server only, no credentials)
zig build run-basic  # run the example (pass a base URL as an argument)
python3 tools/generate.py   # regenerate generated code (see below)
python3 tests/smoke.py      # offline smoke check, no Zig needed
```

After proto changes:

```bash
python3 ../../sdk/ir/generate.py  # regenerate IR/catalog (shared repo step)
python3 tools/generate.py         # regenerate src/generated/*.zig
git diff --stat src/generated/    # review the diff (never hand-edit generated files)
```

## Usage

```zig
const std = @import("std");
const tokuly = @import("tokuly");

var client = try tokuly.TokulyClient.init(allocator, .{
    .base_url = "https://api.tokuly.example",
    .access_token = "tok_...",
    .client_platform = "my-app/1.0 (zig)",
});
defer client.deinit();

// Generated wrapper (unary); no hand-written name strings.
var auth = client.service(tokuly.services.tokuly.identity.v1.AuthService);
var caps = try auth.get_auth_capabilities("{}");
defer caps.deinit();

// Low-level escape hatch for any service/method.
var doc = try client.callUnary(
    "tokuly.identity.v1.AuthService",
    "GetAuthCapabilities",
    "{}",
);
defer doc.deinit();

// Server streaming: each message is yielded as its envelope arrives.
var locations = client.service(tokuly.services.tokuly.geo.v1.LocationService);
var stream = try locations.watch_friend_locations("{}");
defer stream.deinit();
while (try stream.next()) |*message| {
    defer message.deinit();
    // message.value: std.json.Value
}
```

Tokens come from a static string (`accessToken`) or a synchronous callback (`tokenProvider`, which wins). No refresh-token rotation in this version, same as the other SDKs.

## Transport / error contract

- Unary: `POST {baseUrl}/{service}/{Method}` with `Content-Type: application/json`.
- Streaming (4 RPCs): `Content-Type: application/connect+json`; Connect envelopes (5-byte header + payload) decoded incrementally as they arrive. An end frame carrying `{"error": {...}}` is returned as an error.
- `connect-protocol-version: 1` on every RPC, plus `Authorization: Bearer <token>` and `x-tokuly-client` when configured.
- Failures surface as `error.TokulyApiError`; inspect `client.lastError()` for HTTP status, Connect `code`/`message`/`details`, all response headers, the `x-tokuly-error` reason, and the raw body of non-JSON gateway errors.
- Connect binary (`application/proto`) is not supported: without a Zig protobuf runtime, JSON is the only wire format.

The vectors in `sdk/contract/cases.json` are replayed against a local mock in `src/contract_tests.zig` (all 10 vectors: unary, headers, protoJSON conventions, errors, streaming success/error), plus a full sweep that invokes every catalogued RPC through its generated path.

## Generated code policy

`src/generated/catalog.zig` and `src/generated/services.zig` are **committed** generated output:

- Source of truth: `sdk/catalog/rpcs.json` (via `sdk/ir/api.json`), themselves generated from the protobuf `FileDescriptorSet` by `sdk/ir/generate.py`. The generator never parses `.proto` text.
- Generator: `tools/generate.py` (stdlib only). Output is deterministic — services and methods keep catalog order — so regeneration is byte-identical.
- Never hand-edit files under `src/generated/`. Regenerate with `python3 tools/generate.py` instead.
- Freshness is enforced two ways: `python3 tests/smoke.py` (no Zig needed; checks counts, descriptor SHA, wrapper presence, and regeneration reproducibility) and CI, which regenerates and fails on any diff (see `.github/workflows/sdk-zig.yml`).
- Size at the time of writing: ~900 KB total (`catalog.zig` ~364 KB, `services.zig` ~529 KB) for 123 services / 1156 RPCs. This is smaller than the TypeScript SDK's committed `src/gen` (~4.2 MB) and is kept committed so the package builds without running Python first.

The current descriptor SHA is recorded in `src/generated/catalog.zig` as `descriptor_sha256` and asserted in `src/contract_tests.zig` and `tests/smoke.py`.

## Limitations

1. **No generated message types** (Tier 2): protoJSON strings in, `std.json.Value` out. protoJSON conventions (int64-as-string, base64 bytes, RFC 3339 timestamps, string enums, single-member oneofs) are enforced by helpers in `src/protojson.zig` and the contract tests, but there is no strict schema validation (e.g. required-field checks).
2. **Connect JSON only**, no binary format.
3. **Redirects**: unary follows `std.http.Client` defaults; streams never follow redirects.
4. **`timeout_ms` is reserved**: current Zig `std.http.Client` exposes no timeout knob, so OS defaults apply. The field exists for API stability.
5. One in-flight call per client instance; use separate instances for concurrent use (they share the `lastError` slot).

## Layout

```text
sdk/zig/
  build.zig / build.zig.zon   dependency-free Zig package
  tools/generate.py            rpcs.json -> src/generated/*.zig (deterministic)
  src/tokuly.zig               public root (re-exports)
  src/config.zig               base URL / token / platform
  src/connect.zig              Connect constants, error parsing, envelope framing
  src/protojson.zig            protoJSON convention helpers
  src/client.zig               std.http.Client transport + Stream iterator
  src/generated/catalog.zig    generated: 123 services / 1156 RPC descriptors
  src/generated/services.zig   generated: wrapper for every RPC
  src/test_server.zig          test-only HTTP/1.1 mock
  src/contract_tests.zig       contract tests + full-coverage sweep
  tests/smoke.py               coverage/reproducibility check without Zig
  examples/basic.zig           minimal unary + streaming example
  README.ja.md                 Japanese translation of this document
```

## Third-party licences

This SDK vendors no third-party code. It uses only the Zig standard library plus the repository's own `sdk/ir` / `sdk/catalog` / `sdk/contract` inputs at generation time. The repository as a whole is MIT licensed (see the root `LICENSE`).

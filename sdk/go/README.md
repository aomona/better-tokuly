# Tokuly Go SDK

A Go client for the public Tokuly API. It speaks the Connect RPC protocol and covers the whole API surface (123 services / 1155 RPCs). Message schemas come from the compiler-validated `FileDescriptorSet` (`descriptors.bin`) loaded into the official `google.golang.org/protobuf` runtime; requests are schema-validated and normalized to canonical protoJSON (lowerCamelCase, string int64, base64 bytes, RFC 3339 timestamps, enum names, strict oneof) before sending.

- Unary RPCs are exposed as methods on generated per-service clients (requests/responses are protoJSON objects, `map[string]interface{}`).
- The 4 server-streaming RPCs return a `*tokuly.Stream` iterator (`Next()`); messages are decoded incrementally, never buffered until end-of-stream.
- Connect errors are returned as `*tokuly.ConnectError`, preserving HTTP status, code, message, details, metadata, `x-tokuly-error`, and the raw body of non-JSON gateway errors.
- Generated code is committed and reproducible; never hand-edit generated files.

Japanese documentation lives in [README.ja.md](README.ja.md).

## Requirements

- Go 1.18+
- Only dependency: `google.golang.org/protobuf v1.33.0` (see `go.sum`)

## Install

```bash
go get github.com/tokuly/tokuly-go
```

## Use

```go
package main

import (
    "context"
    "fmt"
    "os"
    "time"

    tokuly "github.com/tokuly/tokuly-go"
)

func main() {
    client, err := tokuly.NewClient(tokuly.Options{
        BaseURL:        "https://api.tokuly.com",
        AccessToken:    os.Getenv("TOKULY_ACCESS_TOKEN"),
        ClientPlatform: "my-go-app",
        Timeout:        10 * time.Second,
    })
    if err != nil { panic(err) }
    ctx := context.Background()

    // Unary call through the generated client.
    caps, err := client.AuthService().GetAuthCapabilities(ctx, nil)
    if err != nil { panic(err) }
    fmt.Println(caps["capabilities"])

    // Low-level escape hatch for any service/method.
    out, err := client.Service("tokuly.search.v1.SearchService").
        CallUnary(ctx, "Search", map[string]interface{}{"query": "tokuly"})
    _ = out

    // Server streaming (incremental delivery).
    stream, err := client.LocationService().WatchFriendLocations(ctx, nil)
    if err != nil { panic(err) }
    defer stream.Close()
    for stream.Next() {
        fmt.Println(stream.Message())
    }
    if err := stream.Err(); err != nil { panic(err) }
}
```

Pass rotating credentials with `TokenProvider` (called before every RPC). `Timeout` is also sent as `connect-timeout-ms` and enforced locally. `context` cancellation is honored.

```go
client, _ := tokuly.NewClient(tokuly.Options{
    BaseURL: "https://api.tokuly.com",
    TokenProvider: func(ctx context.Context) (string, error) {
        return fetchToken(ctx), nil
    },
    UseBinaryFormat: true, // unary as application/proto
})
```

Error branching:

```go
resp, err := client.AuthService().CheckHandle(ctx, map[string]interface{}{"handle": "alice"})
if cerr, ok := err.(*tokuly.ConnectError); ok {
    fmt.Println(cerr.HTTPStatus, cerr.Code, cerr.Message, cerr.Reason) // Reason is x-tokuly-error
    for _, d := range cerr.Details { fmt.Println(d.Type, d.String()) }
}
_ = resp
```

## Build / test / example

```bash
cd sdk/go
go build ./...
go vet ./...
go test ./...       # in-process contract tests, no real credentials needed
go run ./examples   # uses TOKULY_BASE_URL / TOKULY_ACCESS_TOKEN
```

Tests cover the equivalents of all 10 cases in `sdk/contract/cases.json` (paths, bearer auth, protoJSON lowerCamelCase, nested messages, enums, repeated fields, int64, bytes, timestamps, oneof, Connect errors, non-JSON gateway errors, streaming success/end errors), catalog completeness (123 services / 1155 RPCs, descriptor SHA match, reflection check of every generated accessor/method), a fixed envelope vector, incremental delivery, binary unary, timeout/cancel, and token/header propagation.

## Generated code

`catalog_gen.go`, `services_gen.go`, and `descriptors.bin` are committed generated output:

- `catalog_gen.go` — service/method tables plus descriptor SHA-256.
- `services_gen.go` — one method per RPC on a per-service client.
- `descriptors.bin` — copy of `sdk/ir/descriptors.bin`, SHA-256 verified.

They are committed (rather than built at install time) because the Go module must be self-contained for `go get`: it cannot reach back into `sdk/catalog` or `sdk/ir` outside the module. The total is about 1.5 MB (Go sources plus descriptor), smaller than the TypeScript SDK's 4.2 MB committed `src/gen`, so committing is reasonable. CI regenerates them and fails on any diff.

Regenerate:

```bash
cd sdk/go
python3 gen/generate.py   # from sdk/catalog/rpcs.json, verifies descriptor SHA-256
# or: go generate ./...
```

`doc.go` carries `//go:generate python3 gen/generate.py` so `go generate ./...` runs the same script. After proto changes, run `python3 sdk/ir/generate.py` from the repo root first, then regenerate here and review the diff. Never hand-edit the generated files.

## Support tier and limitations

- This is a Tier 1-class Go SDK: official protobuf runtime plus compiler-validated descriptors, with every RPC on a per-service client. It differs from the TypeScript reference in using an embedded descriptor plus dynamic messages instead of static `.pb.go` from `protoc-gen-go`, because no buf/protoc toolchain is available in this environment; this was the most faithful reproducible option. Send-side schema validation, canonical protoJSON, and binary framing give equivalent on-the-wire type safety.
- Requests/responses are `map[string]interface{}` protoJSON objects with lowerCamelCase names. Unknown request fields are rejected client-side (fail fast on typos); unknown response fields are tolerated for forward compatibility.
- With `UseBinaryFormat: true`, unary RPCs use `application/proto`. Server streaming uses `application/connect+json` envelopes in both modes (servers must accept either per the Connect spec, and the shared contract pins streaming to connect+json). Binary streaming envelopes are a possible future enhancement, not an API-coverage gap.
- No refresh-token rotation: return the current token from `TokenProvider`.
- If client/bidi streaming RPCs are added later, streaming calls for those kinds fail with an explicit error instead of silently disappearing.

## Third-party licences

No third-party files are vendored in this directory. The only runtime dependency (see `go.mod`/`go.sum`) is:

- `google.golang.org/protobuf v1.33.0` — BSD-3-Clause (https://github.com/protocolbuffers/protobuf-go/blob/v1.33.0/LICENSE)

Its test-only transitive dependencies recorded in `go.sum` are likewise BSD-licensed:

- `github.com/google/go-cmp v0.5.5` — BSD-3-Clause
- `golang.org/x/xerrors` — BSD-3-Clause

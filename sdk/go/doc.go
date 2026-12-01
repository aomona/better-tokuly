// Package tokuly is a Go client for the Tokuly public API.
//
// The SDK speaks the Connect RPC protocol (https://connectrpc.com/docs/protocol)
// and covers the whole Tokuly API surface: every service and RPC described in
// sdk/catalog/rpcs.json is reachable through a generated, idiomatic service
// client (see services_gen.go), in addition to the low-level generic escape
// hatch on Client.
//
// Wire format
//
// Unary RPCs use application/json by default, or application/proto when
// Options.UseBinaryFormat is set. Server-streaming RPCs use Connect
// length-prefixed envelopes (application/connect+json by default,
// application/connect+proto in binary mode) and are decoded incrementally:
// messages are yielded as they arrive, they are never buffered until the end
// of the stream.
//
// Message schemas come from the compiler-validated FileDescriptorSet
// (descriptors.bin, copied from sdk/ir/descriptors.bin), loaded at init time
// into the official google.golang.org/protobuf runtime. Requests are
// validated and normalized to canonical protoJSON (lowerCamelCase field
// names, string-encoded int64, base64 bytes, RFC 3339 timestamps, enum name
// strings, exactly one oneof member) before they are sent. Responses are
// decoded leniently so that servers can add new fields without breaking old
// clients.
//
// Errors
//
// Connect error responses are never returned as values. They are returned as
// *ConnectError, preserving the HTTP status, the Connect code and message,
// the error details array, the response metadata (headers), the
// x-tokuly-error machine-readable reason, and the raw body of non-JSON
// gateway errors.
//
// Generation
//
// catalog_gen.go and services_gen.go are generated from
// sdk/catalog/rpcs.json by gen/generate.py. descriptors.bin is copied from
// sdk/ir/descriptors.bin by the same script and verified by SHA-256. Do not
// edit generated files by hand; re-run the generator after proto changes.
//
//go:generate python3 gen/generate.py
package tokuly

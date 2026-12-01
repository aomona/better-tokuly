# Tokuly Nix SDK — server-streaming helpers (pure metadata).
#
# Connect server-streaming over application/connect+json uses 5-byte
# envelopes (1 flag byte + 4 big-endian length bytes) around JSON payloads:
#   flag 0x00: {"result": <protoJSON message>}   — one delivered message
#   flag 0x02: {"end": {...}}                    — terminal frame; may carry
#              {"end": {"error": {"code","message"}}} instead of metadata
# The incremental (never-buffer-whole-stream) decoding lives in
# bin/tokuly-stream. This file exposes the same constants and the streaming
# method inventory to pure Nix code (checks, docs, routing).
{ catalog }:
let
  envelopeFlagData = 0;
  envelopeFlagEnd = 2;
  streamingContentType = "application/connect+json";
  unaryContentType = "application/json";

  contentTypeFor = method:
    if method.serverStreaming then streamingContentType else unaryContentType;

  streams = catalog.streamingMethods;

  streamPaths = map (m: m.path) streams;
in {
  inherit envelopeFlagData envelopeFlagEnd streamingContentType
    unaryContentType contentTypeFor streams streamPaths;
}

## Connect protocol (v1, JSON mapping) helpers.
##
## The Nim SDK speaks the Connect protocol with the protoJSON mapping:
## unary RPCs use `application/json`, server-streaming RPCs use
## `application/connect+json` with length-prefixed envelopes:
## one flag byte, a 4-byte big-endian length, then the payload.
## Flag `0x00` is a data message, flag `0x02` is the end frame
## (`{"metadata": {...}, "error": {...}}`).

import std/[endians, json, strutils, tables]
import ./errors

const
  ConnectProtocolVersion* = "1"
  UnaryContentType* = "application/json"
  StreamContentType* = "application/connect+json"

  EnvelopeData* = 0x00.byte
  EnvelopeEnd* = 0x02.byte

type
  Envelope* = object
    flags*: byte
    payload*: string

proc encodeEnvelope*(payload: string, flags: byte = EnvelopeData): string =
  ## Encodes one Connect streaming envelope. Used by tests/mocks.
  var raw = newString(5 + payload.len)
  raw[0] = char(flags)
  var be: array[4, byte]
  var n = uint32(payload.len)
  bigEndian32(addr be[0], addr n)
  raw[1] = char(be[0])
  raw[2] = char(be[1])
  raw[3] = char(be[2])
  raw[4] = char(be[3])
  if payload.len > 0:
    copyMem(addr raw[5], unsafeAddr payload[0], payload.len)
  result = raw

proc decodeEnvelopes*(buf: string): seq[Envelope] =
  ## Incrementally decodes Connect streaming envelopes from a byte buffer.
  ## Raises `TokulyError` on truncated or malformed framing.
  var i = 0
  while i < buf.len:
    if buf.len - i < 5:
      raise newTokulyError(
        200, "internal",
        "truncated Connect envelope header (" & $(buf.len - i) &
          " of 5 bytes available)",
        rawBody = buf,
      )
    let flags = byte(buf[i])
    let b0 = uint32(uint8(buf[i + 1]))
    let b1 = uint32(uint8(buf[i + 2]))
    let b2 = uint32(uint8(buf[i + 3]))
    let b3 = uint32(uint8(buf[i + 4]))
    let ln = int((b0 shl 24) or (b1 shl 16) or (b2 shl 8) or b3)
    if buf.len - i - 5 < ln:
      raise newTokulyError(
        200, "internal",
        "truncated Connect envelope payload (need " & $ln & " bytes, have " &
          $(buf.len - i - 5) & ")",
        rawBody = buf,
      )
    result.add(Envelope(flags: flags, payload: buf[i + 5 ..< i + 5 + ln]))
    i += 5 + ln

proc lowerHeaders*(pairs: openArray[(string, string)]): Table[string, string] =
  ## Folds header pairs into a table keyed by lower-cased header name.
  ## Later values win, mirroring single-value lookup semantics.
  result = initTable[string, string]()
  for (k, v) in pairs:
    result[k.toLowerAscii()] = v

proc endFrameReason*(endJson: JsonNode): string =
  ## Best-effort extraction of an `x-tokuly-error` reason from an end-frame
  ## `{"metadata": {...}}` object. Metadata values may be plain strings or
  ## string arrays (Connect string-list encoding).
  if endJson.kind != JObject:
    return ""
  let meta = endJson.getOrDefault("metadata")
  if meta == nil or meta.kind != JObject:
    return ""
  for k, v in meta.pairs:
    if k.toLowerAscii() == "x-tokuly-error":
      case v.kind
      of JString:
        return v.str
      of JArray:
        if v.len > 0 and v[0].kind == JString:
          return v[0].str
      else:
        discard
  return ""

proc parseConnectError*(
  httpStatus: int, headers: Table[string, string], body: string
): ref TokulyError =
  ## Builds a `TokulyError` from a failed RPC response, preserving the Connect
  ## `code` / `message` / `details`, the headers, the `x-tokuly-error` reason,
  ## and the raw body for non-JSON responses.
  let reason = headers.getOrDefault("x-tokuly-error", "")
  var parsed: JsonNode = nil
  try:
    parsed = parseJson(body)
  except JsonParsingError:
    parsed = nil
  if parsed != nil and parsed.kind == JObject and parsed.hasKey("code"):
    let codeNode = parsed.getOrDefault("code")
    let code =
      case codeNode.kind
      of JString: codeNode.str
      of JInt: $codeNode.num
      else: "unknown"
    let msgNode = parsed.getOrDefault("message")
    let msg =
      if msgNode != nil and msgNode.kind == JString: msgNode.str
      else: "Connect error " & code
    let details = parsed.getOrDefault("details")
    return newTokulyError(httpStatus, code, msg, details, headers, reason)
  # Non-JSON (or non-Connect-JSON) body, e.g. a plain-text gateway error.
  let msg =
    if body.len > 0: "non-Connect error response (HTTP " & $httpStatus & "): " & body
    else: "empty error response (HTTP " & $httpStatus & ")"
  return newTokulyError(httpStatus, "", msg, nil, headers, reason, body)

proc parseEndFrameError*(
  headers: Table[string, string], endJson: JsonNode
): ref TokulyError =
  ## Builds a `TokulyError` from a Connect streaming end frame carrying
  ## `{"error": {"code": ..., "message": ..., "details": [...]}}`.
  ## Returns nil when the end frame carries no error.
  if endJson == nil or endJson.kind != JObject:
    return nil
  let err = endJson.getOrDefault("error")
  if err == nil or err.kind != JObject:
    return nil
  let codeNode = err.getOrDefault("code")
  let code =
    if codeNode != nil and codeNode.kind == JString: codeNode.str
    else: "unknown"
  let msgNode = err.getOrDefault("message")
  let msg =
    if msgNode != nil and msgNode.kind == JString: msgNode.str
    else: "stream error " & code
  let details = err.getOrDefault("details")
  var reason = headers.getOrDefault("x-tokuly-error", "")
  if reason.len == 0:
    reason = endFrameReason(endJson)
  return newTokulyError(200, code, msg, details, headers, reason)

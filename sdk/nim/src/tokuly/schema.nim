## Descriptor-driven request validation (Tier 2 dynamic SDK).
##
## The field tables come from `sdk/ir/api.json` via `tools/generate_services.py`
## and are embedded with `staticRead`, so no `.proto` parsing happens at
## runtime. Validation is opt-in (`TokulyClient.validateRequests` or the
## per-call `validate` flag) and checks protoJSON shapes: objects for messages,
## lowerCamelCase field names, repeated/enum/int64/bytes conventions, and a
## small set of well-known-type mappings. Unknown message types are skipped so
## newer descriptors never hard-fail old clients.

import std/[base64, json]
import ./errors

const schemaDataJson* = staticRead("schema_data.json")
  ## Vendored slim schema generated from `sdk/ir/api.json`. See `generated-info`
  ## in `tools/generate_services.py` for the exact descriptor hash.

var schemaCache: JsonNode

proc schemaDb(): JsonNode =
  if schemaCache.isNil:
    schemaCache = parseJson(schemaDataJson)
  result = schemaCache

proc schemaDescriptorSha256*(): string =
  ## Descriptor SHA-256 the vendored schema was generated from.
  result = schemaDb().getOrDefault("descriptorSha256").getStr("")

proc schemaMessageCount*(): int =
  ## Number of message schemas in the vendored schema.
  result = schemaDb().getOrDefault("messages").len

proc knownMessage*(messageType: string): bool =
  ## True when `messageType` has a vendored field table.
  result = schemaDb().getOrDefault("messages").hasKey(messageType)

proc failValidation(messageType, path, msg: string) {.noreturn.} =
  raise newTokulyValidationError(messageType, path, msg)

const MaxValidationDepth = 12

proc checkScalar(
  messageType, path, kind, typeName: string, enums: JsonNode, v: JsonNode
) =
  case kind
  of "string":
    if v.kind != JString:
      failValidation(messageType, path, "expected string")
  of "bool":
    if v.kind != JBool:
      failValidation(messageType, path, "expected bool")
  of "double", "float":
    if v.kind notin {JFloat, JInt}:
      failValidation(messageType, path, "expected number")
  of "int32", "uint32", "sint32", "fixed32", "sfixed32":
    if v.kind != JInt:
      failValidation(messageType, path, "expected integer (protoJSON number)")
  of "int64", "uint64", "sint64", "fixed64", "sfixed64":
    # protoJSON represents 64-bit integers as strings; accept plain numbers
    # leniently since JSON has no int64 literal.
    if v.kind notin {JString, JInt}:
      failValidation(messageType, path, "expected int64 as string or number")
  of "bytes":
    if v.kind != JString:
      failValidation(messageType, path, "expected bytes as base64 string")
    try:
      discard base64.decode(v.str)
    except ValueError:
      failValidation(messageType, path, "invalid base64 bytes")
  of "enum":
    if v.kind == JInt:
      discard
    elif v.kind == JString:
      if typeName.len > 0 and enums.hasKey(typeName):
        var ok = false
        for name in enums[typeName]:
          if name.getStr() == v.str:
            ok = true
            break
        if not ok:
          failValidation(
            messageType, path,
            "unknown enum value \"" & v.str & "\" for " & typeName,
          )
    else:
      failValidation(messageType, path, "expected enum name or number")
  else:
    # Forward-compatible: unknown scalar kinds pass through.
    discard

proc checkValue(
  messageType, path, kind, cardinality, typeName: string,
  isMap: bool, enums: JsonNode, v: JsonNode, depth: int,
)

proc validateMessageImpl(messageType: string, body: JsonNode, path: string,
    depth: int) =
  let db = schemaDb()
  let messages = db.getOrDefault("messages")
  if messages.isNil or not messages.hasKey(messageType):
    return # Unknown message: never hard-fail on newer descriptors.
  if body.kind != JObject:
    failValidation(messageType, path, "expected JSON object for message")
  let fields = messages[messageType].getOrDefault("fields")
  for k, v in body.pairs:
    if fields.isNil or not fields.hasKey(k):
      failValidation(
        messageType, if path.len > 0: path & "." & k else: k,
        "unknown field for " & messageType,
      )
    let spec = fields[k]
    checkValue(
      messageType, if path.len > 0: path & "." & k else: k,
      spec[0].getStr(), spec[1].getStr(),
      if spec[2].kind == JString: spec[2].getStr() else: "",
      spec[3].getBool(false), db.getOrDefault("enums"), v, depth,
    )

proc checkValue(
  messageType, path, kind, cardinality, typeName: string,
  isMap: bool, enums: JsonNode, v: JsonNode, depth: int,
) =
  if depth > MaxValidationDepth:
    return
  if isMap:
    # proto map<K,V> is a JSON object; keys/values are not enumerated here.
    if v.kind != JObject:
      failValidation(messageType, path, "expected JSON object for map field")
    return
  if cardinality == "repeated":
    if v.kind != JArray:
      failValidation(messageType, path, "expected array for repeated field")
    for i in 0 ..< v.len:
      checkValue(
        messageType, path & "[" & $i & "]", kind, "optional", typeName,
        false, enums, v[i], depth,
      )
    return
  case kind
  of "message":
    case typeName
    of "google.protobuf.Timestamp", "google.protobuf.Duration":
      if v.kind != JString:
        failValidation(messageType, path, "expected string for " & typeName)
    of "google.protobuf.Struct":
      if v.kind != JObject:
        failValidation(messageType, path, "expected object for Struct")
    of "google.protobuf.Value":
      discard # any JSON value
    of "google.protobuf.ListValue":
      if v.kind != JArray:
        failValidation(messageType, path, "expected array for ListValue")
    of "google.protobuf.Empty":
      if v.kind != JObject:
        failValidation(messageType, path, "expected object for Empty")
    of "google.protobuf.FieldMask":
      if v.kind != JString:
        failValidation(messageType, path, "expected string for FieldMask")
    of "google.protobuf.Any":
      if v.kind != JObject:
        failValidation(messageType, path, "expected object for Any")
    of "google.protobuf.DoubleValue", "google.protobuf.FloatValue":
      if v.kind notin {JFloat, JInt, JNull}:
        failValidation(messageType, path, "expected number or null")
    of "google.protobuf.Int64Value", "google.protobuf.UInt64Value":
      if v.kind notin {JString, JInt, JNull}:
        failValidation(messageType, path, "expected int64 string or null")
    of "google.protobuf.Int32Value", "google.protobuf.UInt32Value":
      if v.kind notin {JInt, JNull}:
        failValidation(messageType, path, "expected integer or null")
    of "google.protobuf.BoolValue":
      if v.kind notin {JBool, JNull}:
        failValidation(messageType, path, "expected bool or null")
    of "google.protobuf.StringValue":
      if v.kind notin {JString, JNull}:
        failValidation(messageType, path, "expected string or null")
    of "google.protobuf.BytesValue":
      if v.kind != JNull:
        checkScalar(messageType, path, "bytes", "", enums, v)
    else:
      if v.kind != JObject:
        failValidation(
          messageType, path, "expected object for message " & typeName
        )
      validateMessageImpl(typeName, v, path, depth + 1)
  else:
    checkScalar(messageType, path, kind, typeName, enums, v)

proc validateMessage*(messageType: string, body: JsonNode, path = "") =
  ## Validates a protoJSON request body against the vendored descriptor schema.
  ## Raises `TokulyValidationError` on mismatch. Unknown message types and
  ## scalar kinds pass through so the SDK never rejects newer server shapes.
  if body.isNil:
    failValidation(messageType, path, "request body is nil")
  validateMessageImpl(messageType, body, path, 0)

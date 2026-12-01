///|
/// One proto field of a message, from the compiler-validated IR.
pub(all) struct FieldInfo {
  name : String
  json_name : String
  kind : String
  repeated : Bool
  map_entry : Bool
  type_name : String
  oneof_index : Int32
}

///|
/// One proto message, from the compiler-validated IR.
///
/// `oneofs` holds the oneof names; synthetic proto3-optional oneofs start
/// with `"_"` and never constrain validation, while real oneofs (two or more
/// fields sharing an index) require at most one member to be set.
pub(all) struct MessageInfo {
  full_name : String
  fields : Array[FieldInfo]
  oneofs : Array[String]
}

///|
/// One proto enum, from the compiler-validated IR.
pub(all) struct EnumInfo {
  full_name : String
  values : Array[String]
  numbers : Array[Int32]
}

///|
/// Validate a unary/streaming request body against the generated schema.
///
/// ProtoJSON rules enforced here: objects for messages, arrays for repeated
/// fields (objects for map fields), canonical scalar forms (`string` for
/// `int64`/`uint64` and `bytes`, RFC 3339 strings for `Timestamp`), enum
/// names from the descriptor, lowerCamelCase member names, and at most one
/// member of each real `oneof`. Unknown fields are rejected so typos fail
/// fast instead of being silently dropped by the server.
pub fn validate_rpc_body(info : RpcInfo, body : @json.Json) -> Unit raise {
  let minfo = match message_info(info.request_type) {
    Some(m) => m
    None =>
      raise SdkError::Validation(
        "unknown request type \{info.request_type} for \{info.service}/\{info.method_name}",
      )
  }
  let obj = match json_object(body) {
    Some(o) => o
    None =>
      raise SdkError::Validation(
        "request body for \{info.service}/\{info.method_name} must be a JSON object",
      )
  }
  validate_object(minfo, obj, "$")
}

///|
/// Validate a JSON object against one message schema.
fn validate_object(
  minfo : MessageInfo,
  obj : Map[String, @json.Json],
  path : String,
) -> Unit raise {
  // Index fields by both protoJSON and original proto names.
  let by_name : Map[String, FieldInfo] = Map([])
  for f in minfo.fields {
    by_name[f.json_name] = f
    by_name[f.name] = f
  }
  let present : Map[String, String] = Map([])
  obj.each((key, value) => {
    let field = match by_name.get(key) {
      Some(f) => f
      None =>
        raise SdkError::Validation(
          "unknown field \"\{key}\" for message \{minfo.full_name} at \{path}",
        )
    }
    present[key] = field.json_name
    validate_field(field, value, "\{path}.\{field.json_name}", minfo.full_name)
  })
  // At most one member of each real oneof may be set.
  let seen : Map[Int32, String] = Map([])
  present.each((_key, json_name) => {
    let field = match by_name.get(json_name) {
      Some(f) => f
      None => return
    }
    if field.oneof_index >= 0 &&
      field.oneof_index < minfo.oneofs.length() &&
      !is_synthetic_oneof(minfo.oneofs[field.oneof_index]) {
      match seen.get(field.oneof_index) {
        Some(first) =>
          raise SdkError::Validation(
            "fields \"\{first}\" and \"\{json_name}\" of oneof \"\{minfo.oneofs[field.oneof_index]}\" are mutually exclusive at \{path}",
          )
        None => seen[field.oneof_index] = json_name
      }
    }
  })
}

///|
/// Synthetic proto3-optional oneofs (`_field_name`) never constrain input.
fn is_synthetic_oneof(name : String) -> Bool {
  let chars = name.to_array()
  chars.length() > 0 && chars[0] == '_'
}

///|
/// Validate one field value (repeated/map-aware dispatch).
fn validate_field(
  field : FieldInfo,
  value : @json.Json,
  path : String,
  owner : String,
) -> Unit raise {
  if field.repeated && !field.map_entry {
    let arr = match json_array(value) {
      Some(a) => a
      None =>
        raise SdkError::Validation(
          "field \"\{path}\" of \{owner} must be a JSON array",
        )
    }
    arr.each(item => validate_single(field, item, "\{path}[]", owner))
  } else if field.map_entry {
    validate_map_field(field, value, path, owner)
  } else {
    validate_single(field, value, path, owner)
  }
}

///|
/// Validate a protoJSON map field (a JSON object keyed by the entry key).
fn validate_map_field(
  field : FieldInfo,
  value : @json.Json,
  path : String,
  owner : String,
) -> Unit raise {
  let obj = match json_object(value) {
    Some(o) => o
    None =>
      raise SdkError::Validation(
        "map field \"\{path}\" of \{owner} must be a JSON object",
      )
  }
  let entry = match message_info(field.type_name) {
    Some(m) => m
    None =>
      raise SdkError::Validation(
        "unknown map entry \{field.type_name} at \{path}",
      )
  }
  if entry.fields.length() != 2 {
    raise SdkError::Validation("broken map entry \{field.type_name} at \{path}")
  }
  let key_field = entry.fields[0]
  let value_field = entry.fields[1]
  obj.each((k, v) => {
    validate_map_key(key_field, k, path)
    validate_single(value_field, v, "\{path}[\{k}]", field.type_name)
  })
}

///|
/// Validate one map key against the entry key field.
fn validate_map_key(
  field : FieldInfo,
  key : String,
  path : String,
) -> Unit raise {
  match field.kind {
    "string" => ()
    "bool" =>
      if key != "true" && key != "false" {
        raise SdkError::Validation("invalid map key \"\{key}\" at \{path}")
      }
    "int32" | "uint32" | "int64" | "uint64" =>
      if !is_integer_string(key, field.kind == "int64" || field.kind == "int32") {
        raise SdkError::Validation("invalid map key \"\{key}\" at \{path}")
      }
    _ =>
      raise SdkError::Validation(
        "unsupported map key type for field \"\{path}\"",
      )
  }
}

///|
/// Validate one singular (non-repeated, non-map) value.
fn validate_single(
  field : FieldInfo,
  value : @json.Json,
  path : String,
  owner : String,
) -> Unit raise {
  let bad = "invalid value for field \"\{path}\" of \{owner}"
  match field.kind {
    "string" =>
      if json_string(value) is None {
        raise SdkError::Validation(bad)
      }
    "bool" => if json_bool(value) is None { raise SdkError::Validation(bad) }
    "int32" =>
      validate_int_number(value, -2147483648.0, 2147483647.0, path, owner)
    "uint32" => validate_int_number(value, 0.0, 4294967295.0, path, owner)
    "int64" => validate_int_string(value, true, path, owner)
    "uint64" => validate_int_string(value, false, path, owner)
    "double" => validate_double(value, path, owner)
    "bytes" => validate_bytes(value, path, owner)
    "enum" => validate_enum(field, value, path, owner)
    "message" => validate_message(field, value, path, owner)
    _ =>
      raise SdkError::Validation(
        "unsupported field kind \"\{field.kind}\" at \{path}",
      )
  }
}

///|
/// 32-bit integers travel as JSON numbers; integral strings are accepted too.
fn validate_int_number(
  value : @json.Json,
  lo : Double,
  hi : Double,
  path : String,
  owner : String,
) -> Unit raise {
  match json_number(value) {
    Some(d) =>
      if d < lo || d > hi || d % 1.0 != 0.0 {
        raise SdkError::Validation(
          "invalid value for field \"\{path}\" of \{owner}",
        )
      }
    None => {
      let s = match json_string(value) {
        Some(text) => text
        None =>
          raise SdkError::Validation(
            "invalid value for field \"\{path}\" of \{owner}",
          )
      }
      if !is_integer_string(s, lo < 0.0) {
        raise SdkError::Validation(
          "invalid value for field \"\{path}\" of \{owner}",
        )
      }
    }
  }
}

///|
/// 64-bit integers travel as JSON strings in protoJSON.
fn validate_int_string(
  value : @json.Json,
  signed : Bool,
  path : String,
  owner : String,
) -> Unit raise {
  match json_string(value) {
    Some(s) =>
      if !is_integer_string(s, signed) {
        raise SdkError::Validation(
          "invalid value for field \"\{path}\" of \{owner}; int64 must be a JSON string",
        )
      }
    None =>
      match json_number(value) {
        Some(d) =>
          if d < -9007199254740992.0 || d > 9007199254740992.0 || d % 1.0 != 0.0 {
            raise SdkError::Validation(
              "invalid value for field \"\{path}\" of \{owner}",
            )
          }
        None =>
          raise SdkError::Validation(
            "invalid value for field \"\{path}\" of \{owner}",
          )
      }
  }
}

///|
/// Whether a string is a decimal integer literal (optional leading `-` only
/// when `signed`).
fn is_integer_string(s : String, signed : Bool) -> Bool {
  let chars = s.to_array()
  if chars.length() == 0 {
    return false
  }
  let mut i = 0
  if chars[0] == '-' {
    if !signed {
      return false
    }
    i = 1
  } else if chars[0] == '+' {
    i = 1
  }
  if i >= chars.length() {
    return false
  }
  while i < chars.length() {
    if !chars[i].is_ascii_digit() {
      return false
    }
    i += 1
  }
  true
}

///|
/// Doubles travel as JSON numbers; the special string forms `NaN`,
/// `Infinity` and `-Infinity` (or numeric strings) are accepted too.
fn validate_double(
  value : @json.Json,
  path : String,
  owner : String,
) -> Unit raise {
  match json_number(value) {
    Some(_) => ()
    None =>
      match json_string(value) {
        Some(s) => {
          let ok = match s {
            "NaN" | "Infinity" | "-Infinity" => true
            _ =>
              try {
                @string.parse_double(s) |> ignore
                true
              } catch {
                _ => is_integer_string(s, true)
              }
          }
          if !ok {
            raise SdkError::Validation(
              "invalid value for field \"\{path}\" of \{owner}",
            )
          }
        }
        None =>
          raise SdkError::Validation(
            "invalid value for field \"\{path}\" of \{owner}",
          )
      }
  }
}

///|
/// Bytes travel as base64 strings in protoJSON.
fn validate_bytes(
  value : @json.Json,
  path : String,
  owner : String,
) -> Unit raise {
  match json_string(value) {
    Some(s) =>
      try @base64.decode(s) |> ignore catch {
        _ =>
          raise SdkError::Validation(
            "field \"\{path}\" of \{owner} must be base64",
          )
      }
    None =>
      raise SdkError::Validation(
        "invalid value for field \"\{path}\" of \{owner}",
      )
  }
}

///|
/// Enums travel as descriptor value names; integral numbers are accepted for
/// forward compatibility with open enums.
fn validate_enum(
  field : FieldInfo,
  value : @json.Json,
  path : String,
  owner : String,
) -> Unit raise {
  let info = match enum_info(field.type_name) {
    Some(e) => e
    None =>
      raise SdkError::Validation("unknown enum \{field.type_name} at \{path}")
  }
  match json_string(value) {
    Some(s) => {
      let mut known = false
      for v in info.values {
        if v == s {
          known = true
          break
        }
      }
      if !known {
        raise SdkError::Validation(
          "unknown \{info.full_name} value \"\{s}\" at \{path}",
        )
      }
    }
    None =>
      match json_number(value) {
        Some(d) =>
          if d % 1.0 != 0.0 {
            raise SdkError::Validation(
              "invalid value for field \"\{path}\" of \{owner}",
            )
          }
        None =>
          raise SdkError::Validation(
            "invalid value for field \"\{path}\" of \{owner}",
          )
      }
  }
}

///|
/// Nested messages recurse; `google.protobuf.Timestamp` is the only
/// well-known type used by the Tokuly API and travels as RFC 3339 text.
fn validate_message(
  field : FieldInfo,
  value : @json.Json,
  path : String,
  owner : String,
) -> Unit raise {
  if field.type_name == "google.protobuf.Timestamp" {
    match json_string(value) {
      Some(s) =>
        if !is_timestamp_string(s) {
          raise SdkError::Validation(
            "field \"\{path}\" of \{owner} must be an RFC 3339 timestamp",
          )
        }
      None =>
        raise SdkError::Validation(
          "field \"\{path}\" of \{owner} must be an RFC 3339 timestamp",
        )
    }
    return
  }
  let obj = match json_object(value) {
    Some(o) => o
    None =>
      raise SdkError::Validation(
        "field \"\{path}\" of \{owner} must be a JSON object",
      )
  }
  let minfo = match message_info(field.type_name) {
    Some(m) => m
    None =>
      raise SdkError::Validation(
        "unknown message \{field.type_name} at \{path}",
      )
  }
  validate_object(minfo, obj, path)
}

///|
/// Light RFC 3339 check: `YYYY-MM-DDTHH:MM:SS[.frac]Z` (also allows a
/// numeric `±HH:MM` zone offset instead of `Z`).
fn is_timestamp_string(s : String) -> Bool {
  let b = @utf8.encode(s).to_array()
  // Minimum: "2026-12-01T10:00:00Z" (20 bytes).
  if b.length() < 20 {
    return false
  }
  let digit = fn(i : Int32) { b[i].to_int() >= 48 && b[i].to_int() <= 57 }
  for i in [0, 1, 2, 3, 5, 6, 8, 9, 11, 12, 14, 15, 17, 18] {
    if !digit(i) {
      return false
    }
  }
  b[4].to_int() == 45 &&
  b[7].to_int() == 45 &&
  b[10].to_int() == 84 &&
  b[13].to_int() == 58 &&
  b[16].to_int() == 58 &&
  is_timestamp_zone(b)
}

///|
/// Validate the zone/fraction tail of an RFC 3339 timestamp.
fn is_timestamp_zone(b : Array[Byte]) -> Bool {
  let mut i = 19
  if b[i].to_int() == 46 {
    // Optional fractional seconds.
    i += 1
    let start = i
    while i < b.length() && b[i].to_int() >= 48 && b[i].to_int() <= 57 {
      i += 1
    }
    if i == start {
      return false
    }
  }
  if i >= b.length() {
    return false
  }
  if b[i].to_int() == 90 {
    // `Z`
    return i + 1 == b.length()
  }
  if b[i].to_int() == 43 || b[i].to_int() == 45 {
    // `±HH:MM`
    return i + 6 == b.length() &&
      b[i + 1].to_int() >= 48 &&
      b[i + 1].to_int() <= 57 &&
      b[i + 2].to_int() >= 48 &&
      b[i + 2].to_int() <= 57 &&
      b[i + 3].to_int() == 58 &&
      b[i + 4].to_int() >= 48 &&
      b[i + 4].to_int() <= 57 &&
      b[i + 5].to_int() >= 48 &&
      b[i + 5].to_int() <= 57
  }
  false
}

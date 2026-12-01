///|
/// Non-deprecated accessors for `@json.Json` documents.
///
/// The `Json::as_*` family is deprecated upstream; these helpers express the
/// same intent through pattern matching on the `Json` variants.
pub fn json_string(json : @json.Json) -> String? {
  if json is String(s) {
    Some(s)
  } else {
    None
  }
}

///|
/// Read a JSON number as a `Double`.
pub fn json_number(json : @json.Json) -> Double? {
  if json is Number(n, ..) {
    Some(n)
  } else {
    None
  }
}

///|
/// Read a JSON boolean (`True` / `False` variants).
pub fn json_bool(json : @json.Json) -> Bool? {
  if json is True {
    Some(true)
  } else if json is False {
    Some(false)
  } else {
    None
  }
}

///|
/// Read a JSON array.
pub fn json_array(json : @json.Json) -> Array[@json.Json]? {
  if json is Array(items) {
    Some(items)
  } else {
    None
  }
}

///|
/// Read a JSON object as a string-keyed map.
pub fn json_object(json : @json.Json) -> Map[String, @json.Json]? {
  if json is Object(obj) {
    Some(obj)
  } else {
    None
  }
}

///|
/// Read one member of a JSON object.
pub fn json_field(json : @json.Json, key : String) -> @json.Json? {
  if json is Object(obj) {
    obj.get(key)
  } else {
    None
  }
}

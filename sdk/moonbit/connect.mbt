///|
/// Connect protocol constants.
pub let connect_protocol_version : String = "1"

///|
/// Content type of a unary Connect-JSON request/response body.
pub let content_type_json : String = "application/json"

///|
/// Content type of a Connect streaming request/response body.
pub let content_type_connect_json : String = "application/connect+json"

///|
/// Response header carrying the machine-readable Tokuly error reason.
pub let tokuly_error_header : String = "x-tokuly-error"

///|
/// Client platform metadata header.
pub let tokuly_client_header : String = "x-tokuly-client"

///|
/// Build the request path for an RPC: `/fully.qualified.Service/Method`.
pub fn rpc_path(service : String, method_name : String) -> String {
  "/\{service}/\{method_name}"
}

///|
/// Build the full request URL for an RPC.
pub fn rpc_url(
  base_url : String,
  service : String,
  method_name : String,
) -> String {
  let base = trim_trailing_slash(base_url)
  "\{base}/\{service}/\{method_name}"
}

///|
/// Remove trailing `/` characters from a base URL.
pub fn trim_trailing_slash(url : String) -> String {
  let chars = url.to_array()
  let mut end = chars.length()
  while end > 0 && chars[end - 1] == '/' {
    end -= 1
  }
  if end == chars.length() {
    url
  } else {
    String::from_array(chars.exact_view(end~))
  }
}

///|
/// Lower-case an ASCII string (used to canonicalize header names).
pub fn ascii_lowercase(s : String) -> String {
  let bytes = @utf8.encode(s).to_array()
  for i in 0..<bytes.length() {
    let b = bytes[i].to_int()
    if b >= 65 && b <= 90 {
      bytes[i] = (b + 32).to_byte()
    }
  }
  // ASCII output is valid UTF-8 by construction.
  @utf8.decode(Bytes::from_array(bytes)) catch {
    _ => s
  }
}

///|
/// Decode UTF-8 bytes into text.
pub fn utf8_text(buf : Bytes) -> String raise {
  @utf8.decode(buf) catch {
    _ => raise SdkError::Transport("body is not valid UTF-8")
  }
}

///|
/// Encode text as UTF-8 bytes (helper for envelope construction).
pub fn utf8_bytes(text : String) -> Bytes {
  @utf8.encode(text)
}

///|
/// Build the HTTP headers for a unary Connect-JSON call.
pub fn unary_headers(
  token : String?,
  platform : String?,
  timeout_ms : Int32?,
) -> @http.Headers {
  base_headers(token, platform, timeout_ms, content_type_json)
}

///|
/// Build the HTTP headers for a server-streaming Connect-JSON call.
pub fn stream_headers(
  token : String?,
  platform : String?,
  timeout_ms : Int32?,
) -> @http.Headers {
  base_headers(token, platform, timeout_ms, content_type_connect_json)
}

///|
/// Shared header construction for unary and streaming calls.
fn base_headers(
  token : String?,
  platform : String?,
  timeout_ms : Int32?,
  content_type : String,
) -> @http.Headers {
  let headers : @http.Headers = Map([
    (@http.CaseInsensitiveString("content-type"), content_type),
    (
      @http.CaseInsensitiveString("connect-protocol-version"),
      connect_protocol_version,
    ),
  ])
  if token is Some(t) {
    headers[@http.CaseInsensitiveString("authorization")] = "Bearer \{t}"
  }
  if platform is Some(p) {
    headers[@http.CaseInsensitiveString(tokuly_client_header)] = p
  }
  if timeout_ms is Some(ms) {
    headers[@http.CaseInsensitiveString("connect-timeout-ms")] = "\{ms}"
  }
  headers
}

///|
/// Encode one Connect streaming envelope: 1 flag byte followed by the
/// big-endian 32-bit payload length and the payload itself.
///
/// `is_end` selects the end-stream flag (`0x02`); data frames use `0x00`.
pub fn encode_envelope(payload : Bytes, is_end : Bool) -> Bytes {
  let body = payload.to_array()
  let n = body.length()
  let header = [
    (if is_end { 0x02 } else { 0x00 }).to_byte(),
    ((n >> 24) & 0xFF).to_byte(),
    ((n >> 16) & 0xFF).to_byte(),
    ((n >> 8) & 0xFF).to_byte(),
    (n & 0xFF).to_byte(),
  ]
  for b in body {
    header.push(b)
  }
  Bytes::from_array(header)
}

///|
/// Encode the request body of a server-streaming call: one data envelope
/// with the JSON request followed by the client end-stream marker.
pub fn encode_stream_request(body_text : String) -> Bytes {
  let out = encode_envelope(@utf8.encode(body_text), false).to_array()
  out.append(encode_envelope(@utf8.encode("{}"), true).to_array())
  Bytes::from_array(out)
}

///|
/// Decode one envelope header at `offset`.
/// Returns `(flags, payload_length, next_offset)` on success.
pub fn decode_envelope_header(
  buf : ArrayView[Byte],
  offset : Int32,
) -> (Int32, Int32, Int32)? {
  if offset + 5 > buf.length() {
    None
  } else {
    let flags = buf[offset].to_int()
    let len = (buf[offset + 1].to_int() << 24) |
      (buf[offset + 2].to_int() << 16) |
      (buf[offset + 3].to_int() << 8) |
      buf[offset + 4].to_int()
    if len < 0 {
      None
    } else {
      Some((flags, len, offset + 5))
    }
  }
}

///|
/// Split a complete streaming body into `(data_payloads, end_payload)`.
///
/// Returns `None` when framing is truncated or an end frame is missing.
pub fn split_stream_frames(buf : Bytes) -> (Array[Bytes], Bytes)? {
  let raw = buf.to_array()
  let payloads : Array[Bytes] = []
  let mut offset = 0
  while true {
    match decode_envelope_header(raw, offset) {
      None => return None
      Some((flags, len, next)) => {
        if next + len > raw.length() {
          return None
        }
        let payload = Bytes::from_array(
          raw.exact_view(start=next, end=next + len),
        )
        offset = next + len
        if flags.land(0x02) != 0 {
          return Some((payloads, payload))
        } else if flags.land(0x01) != 0 {
          // Compressed frames are not produced by Tokuly servers.
          return None
        } else {
          payloads.push(payload)
        }
      }
    }
  } nobreak {
    abort("unreachable")
  }
}

///|
/// Outcome of the end-stream frame of a server-streaming call.
pub enum StreamEnd {
  Ok(Map[String, String])
  Err(TokulyError)
}

///|
/// Parse a JSON document, returning `None` instead of raising on failure.
pub fn parse_json_opt(text : String) -> @json.Json? {
  Some(@json.parse(text)) catch {
    _ => None
  }
}

///|
/// Parse the JSON payload of an end-stream frame.
///
/// `http_status` and `headers` come from the HTTP response itself; an end
/// frame carrying `"error"` becomes `StreamEnd::Err`, otherwise `StreamEnd::Ok`
/// with the decoded `"metadata"` object (possibly empty).
pub fn parse_end_frame(
  payload_text : String,
  http_status : Int32,
  headers : Map[String, String],
) -> StreamEnd raise {
  let json = match parse_json_opt(payload_text) {
    Some(j) => j
    None =>
      raise SdkError::Transport("invalid end-stream JSON: \{payload_text}")
  }
  let obj = match json_object(json) {
    Some(o) => o
    None =>
      raise SdkError::Transport("invalid end-stream JSON: \{payload_text}")
  }
  match obj.get("error") {
    Some(err_json) => {
      let (code, message, details) = parse_error_body(err_json)
      Err(
        TokulyError::connect(
          http_status,
          code,
          message,
          details,
          headers.get(tokuly_error_header).unwrap_or(""),
          headers,
        ),
      )
    }
    None => {
      let meta : Map[String, String] = Map([])
      match obj.get("metadata") {
        Some(meta_json) =>
          if json_object(meta_json) is Some(m) {
            m.each(fn(k, v) { if json_string(v) is Some(s) { meta[k] = s } })
          }
        None => ()
      }
      Ok(meta)
    }
  }
}

///|
/// Split a Connect error JSON value into `(code, message, details)`.
pub fn parse_error_body(
  err : @json.Json,
) -> (String, String, Array[@json.Json]) {
  let obj = match json_object(err) {
    Some(o) => o
    None => return ("", "", [])
  }
  let code = match obj.get("code") {
    Some(c) => json_string(c).unwrap_or("")
    None => ""
  }
  let message = match obj.get("message") {
    Some(m) => json_string(m).unwrap_or("")
    None => ""
  }
  let details = match obj.get("details") {
    Some(d) => json_array(d).unwrap_or([])
    None => []
  }
  (code, message, details)
}

///|
/// Build a `TokulyError` from a failed HTTP response.
///
/// A JSON body with `code`/`message` becomes a Connect error; any other body
/// becomes a raw (non-JSON gateway) error. `x-tokuly-error` is preserved as
/// `reason` in both cases.
pub fn error_from_response(
  http_status : Int32,
  headers : Map[String, String],
  body_text : String,
) -> TokulyError {
  let reason = headers.get(tokuly_error_header).unwrap_or("")
  match parse_json_opt(body_text) {
    Some(json) => {
      let (code, message, details) = parse_error_body(json)
      if code == "" && message == "" {
        TokulyError::raw(http_status, body_text, reason, headers)
      } else {
        TokulyError::connect(
          http_status, code, message, details, reason, headers,
        )
      }
    }
    None => TokulyError::raw(http_status, body_text, reason, headers)
  }
}

///|
/// Copy response headers into a plain map with lower-cased names, so lookups
/// such as `x-tokuly-error` work regardless of server casing.
pub fn headers_to_map(headers : @http.Headers) -> Map[String, String] {
  let out : Map[String, String] = Map([])
  headers.each(fn(k, v) { out[ascii_lowercase(k.to_string())] = v })
  out
}

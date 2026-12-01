///|
/// Idiomatic MoonBit client for the Tokuly API.
///
/// Requests and responses are protoJSON `@json.Json` values validated against
/// descriptor-derived field tables (`validate.mbt`, tables in `gen_*` files).
/// Unary RPCs resolve to a single JSON document; server-streaming RPCs
/// resolve to a `StreamReader` whose `next_message` decodes Connect
/// envelopes incrementally instead of buffering the whole stream.
pub(all) struct ClientOptions {
  base_url : String
  access_token : String?
  token_provider : (() -> String?)?
  client_platform : String?
  timeout_ms : Int32?
  extra_headers : Map[String, String]
  validate_requests : Bool
}

///|
/// Default options: only `base_url` is required. Request validation is on.
pub fn default_options(base_url : String) -> ClientOptions {
  {
    base_url,
    access_token: None,
    token_provider: None,
    client_platform: None,
    timeout_ms: None,
    extra_headers: Map([]),
    validate_requests: true,
  }
}

///|
/// A Tokuly API client bound to one base URL and credential set.
pub struct Client {
  options : ClientOptions
  http : @http.Client
}

///|
/// Build a client from explicit options.
pub fn Client::new(options : ClientOptions) -> Client {
  { options, http: @http.Client::Client(), }
}

///|
/// Resolve the bearer token: fixed token first, then the token provider.
pub fn Client::resolve_token(self : Client) -> String? {
  match self.options.access_token {
    Some(t) => Some(t)
    None =>
      match self.options.token_provider {
        Some(p) => p()
        None => None
      }
  }
}

///|
/// Merge configured extra headers into Connect request headers.
fn Client::request_headers(self : Client, streaming : Bool) -> @http.Headers {
  let token = self.resolve_token()
  let headers = if streaming {
    stream_headers(token, self.options.client_platform, self.options.timeout_ms)
  } else {
    unary_headers(token, self.options.client_platform, self.options.timeout_ms)
  }
  self.options.extra_headers.each(fn(k, v) {
    headers[@http.CaseInsensitiveString(k)] = v
  })
  headers
}

///|
/// Call a unary RPC and decode the JSON response document.
///
/// Raises `SdkError::Api` for Connect/gateway errors (all wire details are
/// preserved), `SdkError::Transport` for I/O failures, and
/// `SdkError::Validation` when the request body does not match the
/// descriptor-derived schema. Server-streaming methods must use
/// `call_stream` instead.
pub async fn Client::call(
  self : Client,
  service : String,
  method_name : String,
  body : @json.Json,
) -> @json.Json {
  match find_rpc(service, method_name) {
    Some(info) => {
      if !(info.kind is Unary) {
        raise SdkError::Validation(
          "\{service}/\{method_name} is server-streaming; use call_stream instead",
        )
      }
      if self.options.validate_requests {
        validate_rpc_body(info, body)
      }
    }
    None => ()
  }
  let headers = self.request_headers(false)
  let url = rpc_url(self.options.base_url, service, method_name)
  let (resp, msg) = self.http.request_binary(
    Post,
    url,
    @utf8.encode(body.stringify()),
    extra_headers=headers,
  ) catch {
    SdkError::_ as e => raise e
    Failure(details) => raise SdkError::Transport(details)
    _ => raise SdkError::Transport("http request failed")
  }
  let status = resp.code.to_int()
  let headers_map = headers_to_map(resp.headers)
  let text = msg.text() catch {
    _ => raise SdkError::Transport("response body is not valid UTF-8")
  }
  if status >= 200 && status < 300 {
    match parse_json_opt(text) {
      Some(json) => json
      None =>
        raise SdkError::Transport(
          "invalid JSON response document (http \{status})",
        )
    }
  } else {
    raise SdkError::Api(error_from_response(status, headers_map, text))
  }
}

///|
/// Call a server-streaming RPC and return an incremental `StreamReader`.
///
/// The request is sent as one enveloped JSON message plus the client
/// end-stream marker (`Content-Type: application/connect+json`). Messages are
/// decoded frame by frame via `StreamReader::next_message`; nothing is
/// buffered up front.
pub async fn Client::call_stream(
  self : Client,
  service : String,
  method_name : String,
  body : @json.Json,
) -> StreamReader {
  match find_rpc(service, method_name) {
    Some(info) => {
      if !(info.kind is ServerStreaming) {
        raise SdkError::Validation(
          "\{service}/\{method_name} is not server-streaming; use call instead",
        )
      }
      if self.options.validate_requests {
        validate_rpc_body(info, body)
      }
    }
    None => ()
  }
  let headers = self.request_headers(true)
  let url = rpc_url(self.options.base_url, service, method_name)
  let conn = self.http.request_stream(Post, url, extra_headers=headers) catch {
    SdkError::_ as e => raise e
    Failure(details) => raise SdkError::Transport(details)
    _ => raise SdkError::Transport("http request failed")
  }
  let resp = try {
    conn.write(encode_stream_request(body.stringify()))
    conn.end_request()
  } catch {
    SdkError::_ as e => {
      conn.close()
      raise e
    }
    Failure(details) => {
      conn.close()
      raise SdkError::Transport(details)
    }
    _ => {
      conn.close()
      raise SdkError::Transport("http request failed")
    }
  }
  let status = resp.code.to_int()
  let headers_map = headers_to_map(resp.headers)
  if status < 200 || status >= 300 {
    let text = utf8_text(conn.read_all()) catch { _ => "" }
    conn.close()
    raise SdkError::Api(error_from_response(status, headers_map, text))
  }
  StreamReader::{
    conn: Some(conn),
    buf: [],
    ended: false,
    http_status: status,
    headers: headers_map,
  }
}

///|
/// Incremental reader for one server-streaming call.
///
/// Each `next_message` returns the next data-frame JSON document, or `None`
/// once the server end-stream frame arrives. A terminal stream error raises
/// `SdkError::Api` with the Connect code/message preserved; truncation or
/// framing violations raise `SdkError::Transport`.
pub struct StreamReader {
  mut conn : @http.ClientConnection?
  mut buf : Array[Byte]
  mut ended : Bool
  http_status : Int32
  headers : Map[String, String]
}

///|
/// HTTP status of the streaming response.
pub fn StreamReader::http_status(self : StreamReader) -> Int32 {
  self.http_status
}

///|
/// Decoded response headers of the streaming response.
pub fn StreamReader::headers(self : StreamReader) -> Map[String, String] {
  self.headers
}

///|
/// Whether the terminal end-stream frame has been consumed.
pub fn StreamReader::is_ended(self : StreamReader) -> Bool {
  self.ended
}

///|
/// Close the underlying connection. Idempotent.
pub fn StreamReader::close(self : StreamReader) -> Unit {
  match self.conn {
    Some(c) => {
      self.conn = None
      c.close()
    }
    None => ()
  }
}

///|
/// Read the next streaming message, or `None` at end of stream.
pub async fn StreamReader::next_message(self : StreamReader) -> @json.Json? {
  if self.ended {
    return None
  }
  while true {
    match decode_envelope_header(self.buf, 0) {
      Some((flags, len, next)) => {
        let missing = next + len - self.buf.length()
        if missing > 0 {
          self.fill(missing)
          continue
        }
        let payload = Bytes::from_array(
          self.buf.exact_view(start=next, end=next + len),
        )
        self.buf = Array::from_iter(
          self.buf.exact_view(start=next + len).iter(),
        )
        if flags.land(0x02) != 0 {
          self.ended = true
          self.close()
          match
            parse_end_frame(utf8_text(payload), self.http_status, self.headers) {
            Ok(_) => return None
            Err(api) => raise SdkError::Api(api)
          }
        } else if flags.land(0x01) != 0 {
          self.close()
          raise SdkError::Transport(
            "compressed stream frames are not supported",
          )
        } else {
          match parse_json_opt(utf8_text(payload)) {
            Some(json) => return Some(json)
            None => {
              self.close()
              raise SdkError::Transport("invalid stream message JSON")
            }
          }
        }
      }
      None => {
        // Not even a full 5-byte envelope header is buffered yet.
        let missing = 5 - self.buf.length()
        self.fill(missing)
        continue
      }
    }
  } nobreak {
    abort("unreachable")
  }
}

///|
/// Collect all remaining stream messages into an array.
pub async fn StreamReader::collect(self : StreamReader) -> Array[@json.Json] {
  let out : Array[@json.Json] = []
  while self.next_message() is Some(msg) {
    out.push(msg)
  }
  out
}

///|
/// Read exactly `n` more bytes from the connection into the buffer.
async fn StreamReader::fill(self : StreamReader, n : Int32) -> Unit {
  match self.conn {
    Some(c) => {
      let chunk = c.read_exactly(n) catch {
        @io.ReaderError::UnexpectedEof =>
          raise SdkError::Transport("stream ended before the end-stream frame")
        @io.ReaderError::TransportError(_, ..) =>
          raise SdkError::Transport("stream connection failed")
        @io.ReaderError::LengthLimitExceeded =>
          raise SdkError::Transport("stream frame exceeds size limit")
        @io.ReaderError::MalformedText =>
          raise SdkError::Transport("stream bytes are not valid")
        @io.ReaderError::.. => raise SdkError::Transport("stream read failed")
      }
      self.buf.append(chunk.to_array())
    }
    None => raise SdkError::Transport("stream is already closed")
  }
}

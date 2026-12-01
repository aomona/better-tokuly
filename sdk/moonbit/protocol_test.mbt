///|
/// Wire-protocol unit tests: URLs, headers, envelopes, errors, end frames.
/// These cover the Connect framing rules without touching the network.

///|
fn utf8_text_checked(buf : Bytes) -> String {
  @tokulysdk.utf8_text(buf) catch {
    _ => abort("invalid utf-8 in test")
  }
}

///|
fn must_parse_protocol(text : String) -> @json.Json {
  @json.parse(text) catch {
    _ => abort("invalid test JSON: \{text}")
  }
}

///|
test "rpc url building trims trailing slashes" {
  assert_eq(
    @tokulysdk.rpc_url(
      "https://api.tokuly.example/", "tokuly.identity.v1.AuthService", "CheckHandle",
    ),
    "https://api.tokuly.example/tokuly.identity.v1.AuthService/CheckHandle",
  )
  assert_eq(
    @tokulysdk.rpc_url(
      "https://api.tokuly.example///", "tokuly.geo.v1.LocationService", "WatchFriendLocations",
    ),
    "https://api.tokuly.example/tokuly.geo.v1.LocationService/WatchFriendLocations",
  )
  assert_eq(
    @tokulysdk.rpc_path("tokuly.geo.v1.LocationService", "WatchLiveShare"),
    "/tokuly.geo.v1.LocationService/WatchLiveShare",
  )
}

///|
test "unary headers carry connect metadata and bearer token" {
  let headers = @tokulysdk.unary_headers(
    Some("contract-token"),
    Some("moonbit-test"),
    Some(5000),
  )
  assert_eq(headers.get("content-type"), Some("application/json"))
  // Header lookup is case-insensitive.
  assert_eq(headers.get("Content-Type"), Some("application/json"))
  assert_eq(headers.get("connect-protocol-version"), Some("1"))
  assert_eq(headers.get("authorization"), Some("Bearer contract-token"))
  assert_eq(headers.get("x-tokuly-client"), Some("moonbit-test"))
  assert_eq(headers.get("connect-timeout-ms"), Some("5000"))
}

///|
test "streaming headers use the connect envelope content type" {
  let headers = @tokulysdk.stream_headers(None, None, None)
  assert_eq(headers.get("content-type"), Some("application/connect+json"))
  assert_eq(headers.get("connect-protocol-version"), Some("1"))
  assert_eq(headers.get("authorization"), None)
}

///|
test "decode envelope header reads flags and length" {
  let full = @tokulysdk.encode_envelope(
    @tokulysdk.utf8_bytes("{\"a\":1}"),
    false,
  )
  match @tokulysdk.decode_envelope_header(full.to_array(), 0) {
    Some((flags, len, next)) => {
      assert_eq(flags, 0)
      assert_eq(len, 7)
      assert_eq(next, 5)
    }
    None => fail("expected a decodable header")
  }
  assert_eq(@tokulysdk.decode_envelope_header([], 0), None)
  assert_eq(@tokulysdk.decode_envelope_header(full.to_array()[0:4], 0), None)
}

///|
test "split stream frames separates data and end frames" {
  let first = @tokulysdk.encode_envelope(
    @tokulysdk.utf8_bytes("{\"location\":{\"userId\":\"user-1\"}}"),
    false,
  )
  let second = @tokulysdk.encode_envelope(
    @tokulysdk.utf8_bytes("{\"location\":{\"userId\":\"user-2\"}}"),
    false,
  )
  let end = @tokulysdk.encode_envelope(@tokulysdk.utf8_bytes("{}"), true)
  let combined = first.to_array()
  combined.append(second.to_array())
  combined.append(end.to_array())
  match @tokulysdk.split_stream_frames(Bytes::from_array(combined)) {
    Some((payloads, end_payload)) => {
      assert_eq(payloads.length(), 2)
      assert_eq(
        utf8_text_checked(payloads[0]),
        "{\"location\":{\"userId\":\"user-1\"}}",
      )
      assert_eq(utf8_text_checked(end_payload), "{}")
    }
    None => fail("expected decodable frames")
  }
}

///|
test "split stream frames rejects truncation and compression" {
  let full = @tokulysdk.encode_envelope(@tokulysdk.utf8_bytes("{}"), false)
  // Truncated payload.
  let cut = Bytes::from_array(full.to_array().exact_view(end=7))
  assert_eq(@tokulysdk.split_stream_frames(cut), None)
  // Missing end frame.
  assert_eq(@tokulysdk.split_stream_frames(full), None)
  // Compressed flag.
  let end = @tokulysdk.encode_envelope(@tokulysdk.utf8_bytes("{}"), true)
  let both = @tokulysdk.encode_envelope(@tokulysdk.utf8_bytes("A"), false).to_array()
  // Flip the data flag to the compressed flag on the first envelope.
  both[0] = (1).to_byte()
  both.append(end.to_array())
  assert_eq(@tokulysdk.split_stream_frames(Bytes::from_array(both)), None)
}

///|
test "parse error body keeps code message and details" {
  let err = must_parse_protocol(
    "{\"code\":\"resource_exhausted\",\"message\":\"too many handle checks\",\"details\":[{\"type\":\"x\",\"value\":\"RATE_LIMITED\"}]}",
  )
  let (code, message, details) = @tokulysdk.parse_error_body(err)
  assert_eq(code, "resource_exhausted")
  assert_eq(message, "too many handle checks")
  assert_eq(details.length(), 1)
}

///|
test "error from connect response preserves reason and status" {
  let headers : Map[String, String] = Map([("x-tokuly-error", "RATE_LIMITED")])
  let api = @tokulysdk.error_from_response(
    429, headers, "{\"code\":\"resource_exhausted\",\"message\":\"too many handle checks\",\"details\":[]}",
  )
  assert_eq(api.http_status, 429)
  assert_eq(api.code, "resource_exhausted")
  assert_eq(api.message, "too many handle checks")
  assert_eq(api.reason, "RATE_LIMITED")
  assert_eq(api.raw_body, "")
  assert_eq(api.headers.get("x-tokuly-error"), Some("RATE_LIMITED"))
}

///|
test "error from non json response keeps status and raw body" {
  let api = @tokulysdk.error_from_response(502, Map([]), "bad gateway")
  assert_eq(api.http_status, 502)
  assert_eq(api.raw_body, "bad gateway")
  assert_eq(api.message, "bad gateway")
  // A JSON document without code/message is not a Connect error either.
  let api2 = @tokulysdk.error_from_response(200, Map([]), "{\"ok\":true}")
  assert_eq(api2.raw_body, "{\"ok\":true}")
}

///|
test "parse end frame handles ok metadata and stream errors" {
  match @tokulysdk.parse_end_frame("{\"metadata\":{}}", 200, Map([])) {
    Ok(meta) => assert_eq(meta.length(), 0)
    Err(_) => fail("expected ok end frame")
  }
  match
    @tokulysdk.parse_end_frame(
      "{\"error\":{\"code\":\"permission_denied\",\"message\":\"location sharing is disabled\"}}",
      200,
      Map([]),
    ) {
    Ok(_) => fail("expected stream error")
    Err(api) => {
      assert_eq(api.code, "permission_denied")
      assert_eq(api.message, "location sharing is disabled")
    }
  }
  let failed = try {
    @tokulysdk.parse_end_frame("not json", 200, Map([])) |> ignore
    false
  } catch {
    _ => true
  }
  assert_true(failed)
}

///|
test "headers to map preserves values under lowercase names" {
  let headers = @tokulysdk.unary_headers(Some("t"), Some("P"), None)
  let flat = @tokulysdk.headers_to_map(headers)
  assert_eq(flat.get("authorization"), Some("Bearer t"))
  assert_eq(flat.get("x-tokuly-client"), Some("P"))
  assert_eq(flat.get("content-type"), Some("application/json"))
}

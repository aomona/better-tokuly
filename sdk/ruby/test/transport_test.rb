# frozen_string_literal: true

require_relative "test_helper"

# Unit tests for the Connect envelope codec, error mapping, request
# coercion and client configuration. No network is used here.
class TransportTest < Minitest::Test
  def test_envelope_encode_decode_roundtrip
    payload = "hello-bytes".b
    frame = Tokuly::ConnectEnvelope.encode(payload)
    assert_equal "\x00".b + [payload.bytesize].pack("N") + payload, frame
    frames, rest = Tokuly::ConnectEnvelope.decode_all(frame + "\x00".b)
    assert_equal [[0, payload]], frames
    assert_equal "\x00".b, rest
  end

  def test_envelope_parser_is_incremental
    parser = Tokuly::ConnectEnvelope::Parser.new
    f1 = Tokuly::ConnectEnvelope.encode("one")
    f2 = Tokuly::ConnectEnvelope.encode("two", flags: 0x02)
    assert_empty parser.feed(f1[0, 3])
    frames = parser.feed(f1[3..] + f2)
    assert_equal [[0, "one"], [2, "two"]], frames
  end

  def test_envelope_parser_rejects_compressed_and_unknown_flags
    parser = Tokuly::ConnectEnvelope::Parser.new
    assert_raises(Tokuly::ConnectError) do
      parser.feed(Tokuly::ConnectEnvelope.encode("x", flags: 0x01))
    end
    assert_raises(Tokuly::ConnectError) do
      parser.feed(Tokuly::ConnectEnvelope.encode("x", flags: 0x07))
    end
  end

  def test_connect_error_from_http_json
    err = Tokuly::ConnectError.from_http(
      429, { "X-Tokuly-Error" => "RATE_LIMITED", "Content-Type" => "application/json" },
      '{"code":"resource_exhausted","message":"slow down","details":[{"type":"t","value":"v"}]}'
    )
    assert_equal "resource_exhausted", err.code
    assert_equal "slow down", err.message
    assert_equal 429, err.http_status
    assert_equal "RATE_LIMITED", err.reason
    assert_equal [{ "type" => "t", "value" => "v" }], err.details
    assert_match(/resource_exhausted/, err.to_s)
  end

  def test_connect_error_from_http_non_json
    err = Tokuly::ConnectError.from_http(502, { "content-type" => "text/plain" }, "bad gateway")
    assert_nil err.code
    assert_equal 502, err.http_status
    assert_equal "bad gateway", err.raw_body
    assert_equal "bad gateway", err.message
  end

  def test_connect_error_from_end_frame
    err = Tokuly::ConnectError.from_end_frame(
      { "metadata" => {}, "error" => { "code" => "permission_denied", "message" => "nope" } }, {}
    )
    assert_equal "permission_denied", err.code
    assert_equal "nope", err.message
    assert_nil Tokuly::ConnectError.from_end_frame({ "metadata" => {} }, {})
  end

  def test_coerce_accepts_message_hash_and_kwargs
    klass = Tokuly.message("tokuly.identity.v1.SignInRequest")
    msg = Tokuly::Messages.coerce("tokuly.identity.v1.SignInRequest",
                                  klass.new(identifier: "a"), {})
    assert_equal "a", msg.identifier
    msg = Tokuly::Messages.coerce("tokuly.identity.v1.SignInRequest",
                                  { identifier: "b" }, { password: "p" })
    assert_equal "b", msg.identifier
    assert_equal "p", msg.password
    # lowerCamelCase keys work, including nested messages
    msg = Tokuly::Messages.coerce("tokuly.identity.v1.SignInRequest", {},
                                  "addAccount" => true)
    assert_equal true, msg.add_account
    msg = Tokuly::Messages.coerce(
      "tokuly.identity.v1.SignInRequest", {},
      client: { "deviceName" => "Pixel", "platform" => "PLATFORM_ANDROID" }
    )
    assert_equal "Pixel", msg.client.device_name
    assert_raises(TypeError) do
      Tokuly::Messages.coerce("tokuly.identity.v1.SignInRequest", Object.new, {})
    end
  end

  def test_coerce_timestamp_and_enum
    msg = Tokuly::Messages.coerce("tokuly.spaces.v1.UpdateSpaceRequest", {},
                                  scheduled_at: Time.utc(2026, 12, 1, 10, 0, 0))
    assert_equal Time.utc(2026, 12, 1, 10, 0, 0).to_i, msg.scheduled_at.seconds
    msg = Tokuly::Messages.coerce("tokuly.social.v1.UpdateFollowPrefsRequest", {},
                                  notify_level: :FOLLOW_NOTIFY_LEVEL_ALL, mute_seconds: 30)
    assert_equal :FOLLOW_NOTIFY_LEVEL_ALL, msg.notify_level
    assert_equal 30, msg.mute_seconds
  end

  def test_base_url_trailing_slash_and_token_resolution
    client = Tokuly::Client.new(base_url: "https://api.example.com///",
                                access_token: -> { "tok" })
    assert_equal "https://api.example.com", client.base_url
    assert_equal "tok", client.resolve_access_token
    assert_nil Tokuly::Client.new(base_url: "https://x").resolve_access_token
  end

  def test_transport_error_on_connection_refused
    client = Tokuly::Client.new(base_url: "http://127.0.0.1:1", access_token: "x",
                               open_timeout: 1, timeout: 1)
    assert_raises(Tokuly::TransportError) do
      client.call("tokuly.identity.v1.AuthService", "GetAuthCapabilities", {})
    end
  end
end

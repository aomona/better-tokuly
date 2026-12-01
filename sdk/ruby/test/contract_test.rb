# frozen_string_literal: true

require_relative "test_helper"
require "net/http"
require "uri"

# Wire-level contract tests driven by the shared language-neutral vectors
# in `sdk/contract/cases.json`. Every vector runs in Connect-binary and
# Connect-JSON modes against the in-process mock (no credentials needed).
class ContractTest < Minitest::Test
  def setup
    @server = ContractMock::Server.new
  end

  def teardown
    @server.close
  end

  def make_client(binary:, token: "contract-token", **rest)
    Tokuly::Client.new(base_url: @server.url, access_token: token,
                       use_binary_format: binary, **rest)
  end

  def last_request
    body = Net::HTTP.get(URI("#{@server.url}/__contract/requests"))
    JSON.parse(body)["requests"].last
  end

  def reset_requests
    uri = URI("#{@server.url}/__contract/reset")
    Net::HTTP.post(uri, "{}", "content-type" => "application/json")
  end

  [true, false].each do |binary|
    mode = binary ? "binary" : "json"

    define_method("test_#{mode}_auth_capabilities_success") do
      res = make_client(binary: binary).call(
        "tokuly.identity.v1.AuthService", "GetAuthCapabilities", {}
      )
      assert_equal true, res.capabilities.passkeys_available
      req = last_request
      assert_equal "/tokuly.identity.v1.AuthService/GetAuthCapabilities", req["path"]
      assert_equal binary ? "application/proto" : "application/json", req["headers"]["content-type"]
      assert_equal "1", req["headers"]["connect-protocol-version"]
      assert_equal "Bearer contract-token", req["headers"]["authorization"]
    end

    define_method("test_#{mode}_sign_in_nested_scalars") do
      auth = make_client(binary: binary).service("tokuly.identity.v1.AuthService")
      res = auth.sign_in(
        identifier: "alice",
        password: "secret",
        client: {
          platform: :PLATFORM_ANDROID,
          device_name: "Pixel 10",
          app_version: "1.0.0",
          device_id: "device-1",
          locale: "ja-JP",
          time_zone: "Asia/Tokyo"
        },
        add_account: false
      )
      assert_equal "access-token", res.access_token
      assert_equal "refresh-token", res.refresh_token
      assert_equal false, res.mfa_required
      assert_equal "session-1", res.session_id
      body = last_request["body"]
      # protoJSON lowerCamelCase is preserved on the wire in both modes.
      assert_equal "Pixel 10", body.dig("client", "deviceName")
      assert_equal "PLATFORM_ANDROID", body.dig("client", "platform")
      assert_equal "Asia/Tokyo", body.dig("client", "timeZone")
    end

    define_method("test_#{mode}_update_space_well_known_types") do
      res = make_client(binary: binary).call(
        "tokuly.spaces.v1.SpaceService", "UpdateSpace",
        space_id: "space-1", title: "勉強会",
        tags: %w[study friends], set_tags: true,
        audience: "SPACE_AUDIENCE_FRIENDS",
        scheduled_at: Time.utc(2026, 12, 1, 10, 0, 0)
      )
      assert res.is_a?(Tokuly.message("tokuly.spaces.v1.UpdateSpaceResponse"))
      body = last_request["body"]
      assert_equal %w[study friends], body["tags"]
      assert_equal "2026-12-01T10:00:00Z", body["scheduledAt"]
      assert_equal "SPACE_AUDIENCE_FRIENDS", body["audience"]
    end

    define_method("test_#{mode}_follow_prefs_int64") do
      res = make_client(binary: binary).call(
        "tokuly.social.v1.FollowService", "UpdateFollowPrefs",
        user_id: "user-1", muted: true, mute_seconds: 3600,
        notify_level: :FOLLOW_NOTIFY_LEVEL_ALL
      )
      assert res.is_a?(Tokuly.message("tokuly.social.v1.UpdateFollowPrefsResponse"))
      # int64 is a protoJSON string on the wire in both modes.
      assert_equal "3600", last_request["body"]["muteSeconds"]
    end

    define_method("test_#{mode}_cut_out_subject_bytes") do
      res = make_client(binary: binary).call(
        "tokuly.stamp.v1.StampLibraryService", "CutOutSubject",
        image: "\x01\x02\x03".b
      )
      assert res.is_a?(Tokuly.message("tokuly.stamp.v1.CutOutSubjectResponse"))
      # bytes are base64 protoJSON on the wire in both modes.
      assert_equal "AQID", last_request["body"]["image"]
    end

    define_method("test_#{mode}_block_sender_oneof") do
      reset_requests
      res = make_client(binary: binary).call(
        "tokuly.ask.v1.QuestionBoxService", "BlockSender",
        question_id: "question-1"
      )
      assert res.is_a?(Tokuly.message("tokuly.ask.v1.BlockSenderResponse"))
      # Exactly one oneof member is serialized.
      assert_equal({ "questionId" => "question-1" }, last_request["body"])
    end

    define_method("test_#{mode}_connect_error") do
      err = assert_raises(Tokuly::ConnectError) do
        make_client(binary: binary).call(
          "tokuly.identity.v1.AuthService", "CheckHandle", handle: "rate-limited"
        )
      end
      assert_equal 429, err.http_status
      assert_equal "resource_exhausted", err.code
      assert_equal "too many handle checks", err.message
      assert_equal "RATE_LIMITED", err.reason
      assert_equal [{ "type" => "google.protobuf.StringValue", "value" => "RATE_LIMITED" }],
                   err.details.map { |d| d.select { |k, _| %w[type value].include?(k) } }
      assert_equal "RATE_LIMITED", err.headers["x-tokuly-error"]
    end

    define_method("test_#{mode}_non_json_error") do
      err = assert_raises(Tokuly::ConnectError) do
        make_client(binary: binary).call(
          "tokuly.identity.v1.AuthService", "VerifyEmail", token: "gateway-error"
        )
      end
      assert_equal 502, err.http_status
      assert_nil err.code
      assert_equal "bad gateway", err.raw_body
      assert_match(/bad gateway/, err.message)
    end

    define_method("test_#{mode}_watch_friend_locations_stream") do
      svc = make_client(binary: binary).service("tokuly.geo.v1.LocationService")
      enum = svc.watch_friend_locations({})
      assert_kind_of Enumerator, enum
      messages = enum.to_a
      assert_equal 2, messages.length
      assert_equal "user-1", messages[0].location.user_id
      assert_equal "user-2", messages[1].location.user_id
      req = last_request
      assert_equal "/tokuly.geo.v1.LocationService/WatchFriendLocations", req["path"]
      assert_equal binary ? "application/connect+proto" : "application/connect+json",
                   req["headers"]["content-type"]
      assert_equal "1", req["headers"]["connect-protocol-version"]
    end

    define_method("test_#{mode}_watch_stream_block_form") do
      seen = []
      make_client(binary: binary)
        .service("tokuly.geo.v1.LocationService")
        .watch_friend_locations({}) { |msg| seen << msg.location.user_id }
      assert_equal %w[user-1 user-2], seen
    end

    define_method("test_#{mode}_watch_live_share_stream_error") do
      enum = make_client(binary: binary).service("tokuly.geo.v1.LocationService")
                     .watch_live_share(token: "expired-token")
      err = assert_raises(Tokuly::ConnectError) { enum.to_a }
      assert_equal "permission_denied", err.code
      assert_equal "location sharing is disabled", err.message
    end
  end

  def test_token_provider_is_resolved_per_request
    tokens = %w[first second].cycle
    client = make_client(binary: false, token: -> { tokens.next })
    client.call("tokuly.identity.v1.AuthService", "GetAuthCapabilities", {})
    assert_equal "Bearer first", last_request["headers"]["authorization"]
    client.call("tokuly.identity.v1.AuthService", "GetAuthCapabilities", {})
    assert_equal "Bearer second", last_request["headers"]["authorization"]
  end

  def test_client_platform_header
    client = make_client(binary: false, client_platform: "ruby-sdk-test/0.1.0")
    client.call("tokuly.identity.v1.AuthService", "GetAuthCapabilities", {})
    assert_equal "ruby-sdk-test/0.1.0", last_request["headers"]["x-tokuly-client"]
  end

  def test_unknown_service_and_rpc
    client = make_client(binary: false)
    assert_raises(Tokuly::UnknownService) { client.service("tokuly.nope.v1.NopeService") }
    assert_raises(Tokuly::UnknownRpc) do
      client.call("tokuly.identity.v1.AuthService", "Nope", {})
    end
  end
end

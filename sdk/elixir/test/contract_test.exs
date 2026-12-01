defmodule Tokuly.ContractTest do
  @moduledoc """
  Wire-behavior tests mirroring `sdk/contract/cases.json`.

  Each case asserts the Connect request shape (path, protocol headers,
  protoJSON lowerCamelCase body) and the SDK-side decoding of success,
  Connect error, gateway error, and server-streaming responses — without
  any real Tokuly credentials or network access.
  """

  use ExUnit.Case, async: true

  alias Tokuly.Test.Support

  defp contract_handler(request) do
    case {Support.request_path(request), Support.request_body(request)} do
      {"/tokuly.identity.v1.AuthService/GetAuthCapabilities", %{}} ->
        Support.json_ok(%{"capabilities" => %{"passkeysAvailable" => true}})

      {"/tokuly.identity.v1.AuthService/SignIn", %{"identifier" => "alice"}} ->
        Support.json_ok(%{
          "accessToken" => "access-token",
          "refreshToken" => "refresh-token",
          "mfaRequired" => false,
          "sessionId" => "session-1"
        })

      {"/tokuly.spaces.v1.SpaceService/UpdateSpace", %{"spaceId" => "space-1"}} ->
        Support.json_ok(%{})

      {"/tokuly.social.v1.FollowService/UpdateFollowPrefs", %{"userId" => "user-1"}} ->
        Support.json_ok(%{})

      {"/tokuly.stamp.v1.StampLibraryService/CutOutSubject", %{"image" => "AQID"}} ->
        Support.json_ok(%{"artworkId" => "artwork-1"})

      {"/tokuly.ask.v1.QuestionBoxService/BlockSender", %{"questionId" => "question-1"}} ->
        Support.json_ok(%{})

      {"/tokuly.identity.v1.AuthService/CheckHandle", %{"handle" => "rate-limited"}} ->
        {:ok,
         %{
           status: 429,
           headers: [{"content-type", "application/json"}, {"x-tokuly-error", "RATE_LIMITED"}],
           body:
             Tokuly.Json.encode!(%{
               "code" => "resource_exhausted",
               "message" => "too many handle checks",
               "details" => [
                 %{"type" => "google.protobuf.StringValue", "value" => "RATE_LIMITED"}
               ]
             })
         }}

      {"/tokuly.identity.v1.AuthService/VerifyEmail", %{"token" => "gateway-error"}} ->
        {:ok, %{status: 502, headers: [{"content-type", "text/plain"}], body: "bad gateway"}}

      {"/tokuly.geo.v1.LocationService/WatchFriendLocations", %{}} ->
        body =
          Tokuly.Stream.encode_frame(
            Tokuly.Json.encode!(%{"location" => %{"userId" => "user-1"}})
          ) <>
            Tokuly.Stream.encode_frame(
              Tokuly.Json.encode!(%{"location" => %{"userId" => "user-2"}})
            ) <>
            Tokuly.Stream.encode_frame(Tokuly.Json.encode!(%{}), true)

        {:ok, %{status: 200, headers: [{"content-type", "application/connect+json"}], body: body}}

      {"/tokuly.geo.v1.LocationService/WatchLiveShare", %{"token" => "expired-token"}} ->
        body =
          Tokuly.Stream.encode_frame(
            Tokuly.Json.encode!(%{
              "error" => %{
                "code" => "permission_denied",
                "message" => "location sharing is disabled"
              }
            }),
            true
          )

        {:ok, %{status: 200, headers: [{"content-type", "application/connect+json"}], body: body}}

      {path, body} ->
        {:ok,
         %{
           status: 500,
           headers: [{"content-type", "application/json"}],
           body:
             Tokuly.Json.encode!(%{
               "code" => "internal",
               "message" => "unstubbed #{path} #{inspect(body)}"
             })
         }}
    end
  end

  setup do
    {client, requests} = Support.mock_client(&contract_handler/1)
    {:ok, client: client, requests: requests}
  end

  test "auth-capabilities-success: empty unary request, bearer token, Connect headers", %{
    client: client,
    requests: requests
  } do
    alias Tokuly.Services.Identity.V1.AuthService

    assert {:ok, %{"capabilities" => %{"passkeysAvailable" => true}}} =
             AuthService.get_auth_capabilities(client, %{})

    request =
      Support.find_request(requests.(), "/tokuly.identity.v1.AuthService/GetAuthCapabilities")

    assert request.method == "POST"
    assert Support.request_header(request, "content-type") == "application/json"
    assert Support.request_header(request, "connect-protocol-version") == "1"
    assert Support.request_header(request, "authorization") == "Bearer contract-token"
    assert Support.request_body(request) == %{}
  end

  test "sign-in-nested-scalars: nested message, enums, repeated, booleans stay lowerCamelCase", %{
    client: client,
    requests: requests
  } do
    alias Tokuly.Services.Identity.V1.AuthService

    input = %{
      identifier: "alice",
      password: "secret",
      client: %{
        platform: "PLATFORM_ANDROID",
        device_name: "Pixel 10",
        app_version: "1.0.0",
        device_id: "device-1",
        locale: "ja-JP",
        time_zone: "Asia/Tokyo"
      },
      add_account: false
    }

    assert {:ok, %{"accessToken" => "access-token", "sessionId" => "session-1"}} =
             AuthService.sign_in(client, input)

    request = Support.find_request(requests.(), "/tokuly.identity.v1.AuthService/SignIn")
    body = Support.request_body(request)

    assert body["identifier"] == "alice"
    assert body["addAccount"] == false
    assert body["client"]["platform"] == "PLATFORM_ANDROID"
    assert body["client"]["deviceName"] == "Pixel 10"
    assert body["client"]["timeZone"] == "Asia/Tokyo"
    refute Map.has_key?(body, "device_name")
  end

  test "update-space-well-known-types: Timestamp, repeated, enum, boolean", %{
    client: client,
    requests: requests
  } do
    alias Tokuly.Services.Spaces.V1.SpaceService

    input = %{
      space_id: "space-1",
      title: "勉強会",
      tags: ["study", "friends"],
      set_tags: true,
      audience: "SPACE_AUDIENCE_FRIENDS",
      scheduled_at: ~U[2026-12-01 10:00:00Z]
    }

    assert {:ok, %{}} = SpaceService.update_space(client, input)

    request = Support.find_request(requests.(), "/tokuly.spaces.v1.SpaceService/UpdateSpace")
    body = Support.request_body(request)

    assert body["spaceId"] == "space-1"
    assert body["title"] == "勉強会"
    assert body["tags"] == ["study", "friends"]
    assert body["setTags"] == true
    assert body["audience"] == "SPACE_AUDIENCE_FRIENDS"
    assert body["scheduledAt"] == "2026-12-01T10:00:00Z"
  end

  test "follow-prefs-int64: integers become protoJSON int64 strings", %{
    client: client,
    requests: requests
  } do
    alias Tokuly.Services.Social.V1.FollowService

    assert {:ok, %{}} =
             FollowService.update_follow_prefs(client, %{
               user_id: "user-1",
               muted: true,
               mute_seconds: 3600,
               notify_level: "FOLLOW_NOTIFY_LEVEL_ALL"
             })

    request =
      Support.find_request(requests.(), "/tokuly.social.v1.FollowService/UpdateFollowPrefs")

    body = Support.request_body(request)

    assert body["muteSeconds"] == "3600"
    assert body["notifyLevel"] == "FOLLOW_NOTIFY_LEVEL_ALL"
  end

  test "cut-out-subject-bytes: binaries become base64", %{client: client, requests: requests} do
    alias Tokuly.Services.Stamp.V1.StampLibraryService

    assert {:ok, %{"artworkId" => "artwork-1"}} =
             StampLibraryService.cut_out_subject(client, %{image: <<1, 2, 3>>})

    request =
      Support.find_request(requests.(), "/tokuly.stamp.v1.StampLibraryService/CutOutSubject")

    assert Support.request_body(request) == %{"image" => "AQID"}
  end

  test "block-sender-oneof: exactly one oneof member is serialized", %{
    client: client,
    requests: requests
  } do
    alias Tokuly.Services.Ask.V1.QuestionBoxService

    assert {:ok, %{}} = QuestionBoxService.block_sender(client, %{question_id: "question-1"})

    request = Support.find_request(requests.(), "/tokuly.ask.v1.QuestionBoxService/BlockSender")

    assert Support.request_body(request) == %{"questionId" => "question-1"}
  end

  test "connect-error: status/code/message/details/reason are preserved", %{client: client} do
    alias Tokuly.Services.Identity.V1.AuthService

    assert {:error, error} = AuthService.check_handle(client, %{handle: "rate-limited"})

    assert error.http_status == 429
    assert error.code == "resource_exhausted"
    assert error.message == "too many handle checks"
    assert error.reason == "RATE_LIMITED"

    assert error.details == [
             %{"type" => "google.protobuf.StringValue", "value" => "RATE_LIMITED"}
           ]

    assert %Tokuly.Error{} = error
    assert Exception.message(error) =~ "resource_exhausted"
    assert Exception.message(error) =~ "RATE_LIMITED"

    assert_raise Tokuly.Error, fn ->
      AuthService.check_handle!(client, %{handle: "rate-limited"})
    end
  end

  test "non-json-error: gateway failures keep status and raw body", %{client: client} do
    alias Tokuly.Services.Identity.V1.AuthService

    assert {:error, error} = AuthService.verify_email(client, %{token: "gateway-error"})

    assert error.http_status == 502
    assert error.raw_body == "bad gateway"
    assert error.reason == nil
  end

  test "watch-friend-locations-stream: data frames then end frame", %{
    client: client,
    requests: requests
  } do
    alias Tokuly.Services.Geo.V1.LocationService

    assert {:ok, stream} = LocationService.watch_friend_locations(client, %{})

    assert Enum.to_list(stream) == [
             %{"location" => %{"userId" => "user-1"}},
             %{"location" => %{"userId" => "user-2"}}
           ]

    request =
      Support.find_request(requests.(), "/tokuly.geo.v1.LocationService/WatchFriendLocations")

    assert Support.request_header(request, "content-type") == "application/connect+json"
    assert Support.request_header(request, "connect-protocol-version") == "1"
  end

  test "watch-live-share-stream-error: end-frame error raises on enumeration", %{client: client} do
    alias Tokuly.Services.Geo.V1.LocationService

    assert {:ok, stream} = LocationService.watch_live_share(client, %{token: "expired-token"})

    error =
      assert_raise Tokuly.Error, fn ->
        Enum.to_list(stream)
      end

    assert error.code == "permission_denied"
    assert error.message == "location sharing is disabled"
  end
end

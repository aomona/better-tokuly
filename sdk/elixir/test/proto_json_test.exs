defmodule Tokuly.ProtoJsonTest do
  use ExUnit.Case, async: true

  alias Tokuly.ProtoJson

  test "snake_case atoms become lowerCamelCase keys" do
    assert {:ok, normalized} =
             ProtoJson.normalize(
               %{space_id: "space-1", set_tags: true, add_account: false},
               "tokuly.spaces.v1.UpdateSpaceRequest"
             )

    assert normalized["spaceId"] == "space-1"
    assert normalized["setTags"] == true
    # `false` is a real value and must survive normalization (only nil is dropped).
    assert normalized["addAccount"] == false
  end

  test "nil values are dropped" do
    assert {:ok, %{}} =
             ProtoJson.normalize(%{space_id: nil}, "tokuly.spaces.v1.UpdateSpaceRequest")
  end

  test "int64 integers become decimal strings" do
    assert {:ok, %{"muteSeconds" => "3600"}} =
             ProtoJson.normalize(
               %{mute_seconds: 3600},
               "tokuly.social.v1.UpdateFollowPrefsRequest"
             )

    assert {:ok, %{"muteSeconds" => "3600"}} =
             ProtoJson.normalize(
               %{mute_seconds: "3600"},
               "tokuly.social.v1.UpdateFollowPrefsRequest"
             )
  end

  test "binaries become base64, valid base64 passes through" do
    assert {:ok, %{"image" => "AQID"}} =
             ProtoJson.normalize(%{image: <<1, 2, 3>>}, "tokuly.stamp.v1.CutOutSubjectRequest")

    assert {:ok, %{"image" => "AQID"}} =
             ProtoJson.normalize(%{image: "AQID"}, "tokuly.stamp.v1.CutOutSubjectRequest")
  end

  test "DateTime becomes an RFC 3339 timestamp" do
    assert {:ok, %{"scheduledAt" => "2026-12-01T10:00:00Z"}} =
             ProtoJson.normalize(
               %{scheduled_at: ~U[2026-12-01 10:00:00Z]},
               "tokuly.spaces.v1.UpdateSpaceRequest"
             )
  end

  test "nested messages are normalized recursively" do
    assert {:ok, %{"client" => %{"deviceName" => "Pixel"}}} =
             ProtoJson.normalize(
               %{client: %{device_name: "Pixel"}},
               "tokuly.identity.v1.SignInRequest"
             )
  end

  test "repeated fields must be lists" do
    assert {:error, reason} =
             ProtoJson.normalize(%{tags: "study"}, "tokuly.spaces.v1.UpdateSpaceRequest")

    assert reason =~ "tags"
  end

  test "real oneof conflicts are rejected" do
    assert {:error, reason} =
             ProtoJson.normalize(
               %{question_id: "q-1", flame_id: "f-1"},
               "tokuly.ask.v1.BlockSenderRequest"
             )

    assert reason =~ "oneof target"
  end

  test "single oneof member is fine" do
    assert {:ok, %{"flameId" => "f-1"}} =
             ProtoJson.normalize(%{flame_id: "f-1"}, "tokuly.ask.v1.BlockSenderRequest")
  end

  test "normalize passes unknown fields through (forward compatibility)" do
    assert {:ok, %{"futureField" => 1}} =
             ProtoJson.normalize(%{future_field: 1}, "tokuly.spaces.v1.UpdateSpaceRequest")
  end

  test "validate rejects unknown fields" do
    assert {:error, reason} =
             ProtoJson.validate(%{future_field: 1}, "tokuly.spaces.v1.UpdateSpaceRequest")

    assert reason =~ "unknown field"
  end

  test "validate rejects unknown enum names but allows numbers" do
    assert {:error, _} =
             ProtoJson.validate(
               %{audience: "SPACE_AUDIENCE_NOPE"},
               "tokuly.spaces.v1.UpdateSpaceRequest"
             )

    assert :ok =
             ProtoJson.validate(
               %{audience: "SPACE_AUDIENCE_FRIENDS"},
               "tokuly.spaces.v1.UpdateSpaceRequest"
             )
  end

  test "validate rejects malformed int64 strings and timestamps" do
    assert {:error, _} =
             ProtoJson.validate(
               %{mute_seconds: "three"},
               "tokuly.social.v1.UpdateFollowPrefsRequest"
             )

    assert {:error, _} =
             ProtoJson.validate(
               %{scheduled_at: "not-a-time"},
               "tokuly.spaces.v1.UpdateSpaceRequest"
             )

    assert :ok =
             ProtoJson.validate(
               %{scheduled_at: "2026-12-01T10:00:00Z"},
               "tokuly.spaces.v1.UpdateSpaceRequest"
             )
  end

  test "enum atoms are stringified" do
    assert {:ok, %{"audience" => "SPACE_AUDIENCE_FRIENDS"}} =
             ProtoJson.normalize(
               %{audience: :SPACE_AUDIENCE_FRIENDS},
               "tokuly.spaces.v1.UpdateSpaceRequest"
             )
  end

  test "non-map input is rejected" do
    assert {:error, _} = ProtoJson.normalize(["nope"], "tokuly.spaces.v1.UpdateSpaceRequest")
    assert {:error, _} = ProtoJson.validate("nope", "tokuly.spaces.v1.UpdateSpaceRequest")
  end

  test "unknown messages pass through with stringified keys" do
    assert {:ok, %{"anything" => 1}} =
             ProtoJson.normalize(%{anything: 1}, "tokuly.unknown.v1.Nope")

    assert :ok = ProtoJson.validate(%{anything: 1}, "tokuly.unknown.v1.Nope")
  end

  test "bang variants raise" do
    assert_raise ArgumentError, fn ->
      ProtoJson.normalize!(%{tags: "study"}, "tokuly.spaces.v1.UpdateSpaceRequest")
    end

    assert_raise ArgumentError, fn ->
      ProtoJson.validate!(%{nope: 1}, "tokuly.spaces.v1.UpdateSpaceRequest")
    end
  end

  test "snake_to_camel/1" do
    assert ProtoJson.snake_to_camel("space_id") == "spaceId"
    assert ProtoJson.snake_to_camel("set_tags") == "setTags"
    assert ProtoJson.snake_to_camel("identifier") == "identifier"
    assert ProtoJson.snake_to_camel("totp_code") == "totpCode"
  end
end

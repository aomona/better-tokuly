defmodule Tokuly.StreamTest do
  use ExUnit.Case, async: true

  alias Tokuly.Stream

  test "encodes and splits data and end frames" do
    body =
      Stream.encode_frame(~s({"a":1})) <>
        Stream.encode_frame(~s({"b":2})) <>
        Stream.encode_frame(~s({}), true)

    assert {:ok, {[~s({"a":1}), ~s({"b":2})], ~s({})}} = Stream.split(body)
  end

  test "frames/1 decodes lazily without holding decoded messages" do
    body =
      Stream.encode_frame(~s({"n":1})) <>
        Stream.encode_frame(~s({"n":2})) <>
        Stream.encode_frame(~s({}), true)

    frames = Stream.frames(body)

    # Only the first frame is consumed; trailing garbage is never touched.
    garbage = Stream.encode_frame(~s({"n":1})) <> "GARBAGE"
    assert Enum.take(Stream.frames(garbage), 1) == [data: ~s({"n":1})]

    assert [data: ~s({"n":1}), data: ~s({"n":2}), end: ~s({})] =
             body |> Stream.frames() |> Enum.map(fn {kind, payload} -> {kind, payload} end)

    assert Enum.take(frames, 2) == [data: ~s({"n":1}), data: ~s({"n":2})]
  end

  test "truncated input raises Tokuly.Error" do
    assert_raise Tokuly.Error, fn ->
      <<0, 0, 0, 0, 10, "short">> |> Stream.frames() |> Enum.to_list()
    end

    assert {:error, %Tokuly.Error{code: "internal"}} = Stream.split(<<0, 0, 0, 0, 10, "short">>)
  end

  test "decode_end/2 handles missing, clean, and error ends" do
    assert :ok = Stream.decode_end(nil, [])
    assert :ok = Stream.decode_end(~s({"metadata": {}}), [])

    assert {:error, error} =
             Stream.decode_end(
               ~s({"error": {"code": "permission_denied", "message": "nope"}}),
               http_status: 200,
               headers: [{"x-tokuly-error", "SHARE_DISABLED"}]
             )

    assert error.code == "permission_denied"
    assert error.message == "nope"
    assert error.reason == "SHARE_DISABLED"

    assert {:error, %Tokuly.Error{code: "internal"}} = Stream.decode_end("not json", [])
  end
end

defmodule Tokuly.JsonTest do
  use ExUnit.Case, async: true

  alias Tokuly.Json

  test "round-trips nested structures" do
    value = %{
      "name" => "勉強会 🎉",
      "count" => 42,
      "ratio" => 1.5,
      "tags" => ["a", "b"],
      "nested" => %{"x" => true, "y" => nil},
      "empty" => %{},
      "list" => []
    }

    assert {:ok, encoded} = Json.encode(value)
    assert {:ok, ^value} = Json.decode(encoded)
  end

  test "encodes atom keys and values" do
    assert {:ok, encoded} = Json.encode(%{space_id: :space_1, ok: true})
    assert {:ok, %{"space_id" => "space_1", "ok" => true}} = Json.decode(encoded)
  end

  test "escapes control characters and quotes" do
    assert {:ok, encoded} = Json.encode(%{"text" => "a\"b\\c\nd\te\x01f"})
    assert {:ok, %{"text" => "a\"b\\c\nd\te\x01f"}} = Json.decode(encoded)
    assert encoded =~ "\\u0001"
  end

  test "decodes unicode escapes including surrogate pairs" do
    assert {:ok, "A日😀"} = Json.decode(~s("A\\u65E5\\ud83d\\ude00"))
    assert {:ok, %{"emoji" => "🎉"}} = Json.decode(~s({"emoji": "\\ud83c\\udf89"}))
  end

  test "decodes numbers" do
    assert {:ok, 3600} = Json.decode("3600")
    assert {:ok, -12} = Json.decode("-12")
    assert {:ok, 1.5} = Json.decode("1.5")
    assert {:ok, 1.0e3} = Json.decode("1e3")

    assert {:ok, %{"big" => 9_223_372_036_854_775_807}} =
             Json.decode(~s({"big": 9223372036854775807}))
  end

  test "rejects invalid input" do
    assert {:error, _} = Json.decode("")
    assert {:error, _} = Json.decode("{unclosed")
    assert {:error, _} = Json.decode(~s({"a": 1} trailing))
    assert {:error, _} = Json.decode("\"\\x\"")
    assert {:error, _} = Json.decode("\"\\ud800\"")
    assert {:error, _} = Json.decode("nul")
    assert {:error, _} = Json.decode(123)
  end

  test "encode rejects unsupported values" do
    assert {:error, _} = Json.encode({:tuple})
    assert {:error, _} = Json.encode(%{{"tuple"} => 1})

    assert_raise ArgumentError, fn -> Json.encode!({:tuple}) end
    assert_raise ArgumentError, fn -> Json.decode!("nope") end
  end

  test "duplicate keys resolve to the last value" do
    assert {:ok, %{"a" => 2}} = Json.decode(~s({"a": 1, "a": 2}))
  end
end

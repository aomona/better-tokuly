defmodule Tokuly.ClientTest do
  use ExUnit.Case, async: true

  alias Tokuly.Test.Support

  defp echo_handler(request) do
    {:ok, %{status: 200, headers: [{"content-type", "application/json"}], body: request.body}}
  end

  test "requires base_url" do
    assert_raise ArgumentError, fn -> Tokuly.new([]) end

    assert %Tokuly.Client{base_url: "https://api.example.test"} =
             Tokuly.new("https://api.example.test/")
  end

  test "sends bearer, platform, custom, and protocol headers" do
    {client, requests} =
      Support.mock_client(&echo_handler/1,
        access_token: "token-123",
        client_platform: "elixir-test",
        headers: %{"x-app" => "sdk-test"}
      )

    assert {:ok, _} =
             Tokuly.call(client, "tokuly.identity.v1.AuthService", "CheckHandle", %{
               handle: "alice"
             })

    [request] = requests.()
    assert Support.request_header(request, "authorization") == "Bearer token-123"
    assert Support.request_header(request, "x-tokuly-client") == "elixir-test"
    assert Support.request_header(request, "x-app") == "sdk-test"
    assert Support.request_header(request, "connect-protocol-version") == "1"
    assert Support.request_header(request, "content-type") == "application/json"
  end

  test "token provider functions resolve per request" do
    {:ok, agent} = Agent.start_link(fn -> "first" end)

    {client, requests} =
      Support.mock_client(&echo_handler/1,
        access_token: fn -> Agent.get(agent, & &1) end
      )

    assert {:ok, _} = Tokuly.call(client, "tokuly.identity.v1.AuthService", "CheckHandle", %{})
    Agent.update(agent, fn _ -> "second" end)
    assert {:ok, _} = Tokuly.call(client, "tokuly.identity.v1.AuthService", "CheckHandle", %{})

    assert Enum.map(requests.(), &Support.request_header(&1, "authorization")) == [
             "Bearer first",
             "Bearer second"
           ]
  end

  test "anonymous calls omit authorization" do
    {client, requests} = Support.mock_client(&echo_handler/1, access_token: nil)

    assert {:ok, _} = Tokuly.call(client, "tokuly.identity.v1.AuthService", "CheckHandle", %{})
    [request] = requests.()
    assert Support.request_header(request, "authorization") == nil
  end

  test "per-call headers and timeout override" do
    {client, requests} =
      Support.mock_client(
        fn request -> {:ok, %{status: 200, headers: [], body: request.body}} end,
        []
      )

    client = %{client | access_token: nil}

    assert {:ok, _} =
             Tokuly.call(
               client,
               "tokuly.identity.v1.AuthService",
               "CheckHandle",
               %{},
               headers: [{"x-trace", "1"}],
               timeout_ms: 5_000
             )

    [request] = requests.()
    assert Support.request_header(request, "x-trace") == "1"
    assert request.timeout_ms == 5_000
  end

  test "method accepts proto, camel, and snake forms plus service modules" do
    {client, _} = Support.mock_client(&echo_handler/1)
    alias Tokuly.Services.Identity.V1.AuthService

    for method <- ["CheckHandle", "checkHandle", :check_handle, "check_handle"] do
      assert {:ok, %{}} = Tokuly.call(client, "tokuly.identity.v1.AuthService", method, %{})
    end

    assert {:ok, %{}} = Tokuly.call(client, AuthService, :check_handle, %{})
  end

  test "unknown service/method and kind mismatches are unimplemented errors" do
    {client, _} = Support.mock_client(&echo_handler/1)

    assert {:error, %Tokuly.Error{code: "unimplemented"}} =
             Tokuly.call(client, "tokuly.nope.v1.NopeService", "Nope", %{})

    assert {:error, %Tokuly.Error{code: "unimplemented"}} =
             Tokuly.call(client, "tokuly.identity.v1.AuthService", "Nope", %{})

    assert {:error, %Tokuly.Error{code: "unimplemented"}} =
             Tokuly.call(client, "tokuly.geo.v1.LocationService", "WatchFriendLocations", %{})

    assert {:error, %Tokuly.Error{code: "unimplemented"}} =
             Tokuly.stream(client, "tokuly.identity.v1.AuthService", "CheckHandle", %{})
  end

  test "invalid input is an invalid_argument error, not a request" do
    {client, requests} = Support.mock_client(&echo_handler/1)

    assert {:error, %Tokuly.Error{code: "invalid_argument"}} =
             Tokuly.call(client, "tokuly.identity.v1.AuthService", "CheckHandle", ["nope"])

    assert requests.() == []
  end

  test "transport failures become unavailable errors" do
    {client, _} =
      Support.mock_client(fn _ -> {:error, %{reason: :econnrefused, message: "nope"}} end)

    assert {:error, %Tokuly.Error{code: "unavailable"}} =
             Tokuly.call(client, "tokuly.identity.v1.AuthService", "CheckHandle", %{})
  end

  test "call! raises, stream! unwraps" do
    {client, _} =
      Support.mock_client(fn _ ->
        {:ok,
         %{
           status: 403,
           headers: [{"content-type", "application/json"}],
           body: Tokuly.Json.encode!(%{"code" => "permission_denied", "message" => "no"})
         }}
      end)

    assert_raise Tokuly.Error, fn ->
      Tokuly.call!(client, "tokuly.identity.v1.AuthService", "CheckHandle", %{})
    end

    assert_raise Tokuly.Error, fn ->
      Tokuly.stream!(client, "tokuly.identity.v1.AuthService", "CheckHandle", %{})
    end
  end
end

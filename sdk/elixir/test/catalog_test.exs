defmodule Tokuly.CatalogTest do
  @moduledoc """
  Asserts the generated coverage: every service and RPC from the shared
  catalog is reachable through idiomatic Elixir modules.
  """

  use ExUnit.Case, async: true

  test "descriptor hash is shared across generated modules" do
    sha = Tokuly.Catalog.descriptor_sha256()
    assert sha == Tokuly.Descriptors.descriptor_sha256()
    assert sha =~ ~r/\A[0-9a-f]{64}\z/
  end

  test "covers the complete API surface: 123 services / 1156 RPCs" do
    assert Tokuly.Catalog.service_count() == 123
    assert Tokuly.Catalog.rpc_count() == 1156
    assert length(Tokuly.Catalog.services()) == 123

    total =
      Tokuly.Catalog.services()
      |> Enum.map(fn service -> length(service.methods) end)
      |> Enum.sum()

    assert total == 1156
  end

  test "server-streaming RPCs are all represented (4 over 3 services)" do
    streaming = Tokuly.Catalog.streaming_rpcs()
    assert length(streaming) == 4

    assert Enum.sort(Enum.map(streaming, &{&1.service, &1.name})) == [
             {"tokuly.geo.v1.LocationService", "WatchFriendLocations"},
             {"tokuly.geo.v1.LocationService", "WatchLiveShare"},
             {"tokuly.media.v1.MediaService", "WatchAsset"},
             {"tokuly.social.v1.FriendService", "DiscoverNearby"}
           ]

    for rpc <- streaming do
      assert rpc.kind == :server_streaming
      assert String.starts_with?(rpc.path, "/")
    end
  end

  test "every RPC has a well-formed Connect path and types" do
    for service <- Tokuly.Catalog.services(),
        rpc <- service.methods do
      assert rpc.path == "/#{rpc.service}/#{rpc.name}", "bad path for #{rpc.service}/#{rpc.name}"
      assert rpc.request_type != nil and rpc.request_type != ""
      assert rpc.response_type != nil and rpc.response_type != ""
      assert rpc.kind in [:unary, :server_streaming]
    end
  end

  test "every service maps to an existing Elixir module" do
    for service <- Tokuly.Catalog.services() do
      module = service.module
      assert is_atom(module)
      assert Code.ensure_loaded?(module), "module #{inspect(module)} is not compiled"
      assert module.service_name() == service.name
      assert length(module.rpcs()) == length(service.methods)
    end
  end

  test "every RPC is reachable via Client.lookup_rpc in all name forms" do
    for service <- Tokuly.Catalog.services(),
        rpc <- service.methods do
      assert {:ok, found} = Tokuly.Client.lookup_rpc(service.name, rpc.name)
      assert found.path == rpc.path

      assert {:ok, _} = Tokuly.Client.lookup_rpc(service.name, rpc.camel_name)
      assert {:ok, _} = Tokuly.Client.lookup_rpc(service.name, String.to_atom(rpc.snake_name))

      kind = if rpc.kind == :unary, do: :unary, else: :server_streaming
      assert {:ok, _} = Tokuly.Client.lookup_rpc(service.name, rpc.name) |> require_kind(kind)
    end
  end

  test "generated coverage matches the committed catalog when available" do
    catalog_path = Path.join([__DIR__, "..", "..", "catalog", "rpcs.json"])

    if File.exists?(catalog_path) do
      {:ok, catalog} = catalog_path |> File.read!() |> Tokuly.Json.decode()

      assert catalog["serviceCount"] == Tokuly.Catalog.service_count()
      assert catalog["methodCount"] == Tokuly.Catalog.rpc_count()
      assert catalog["descriptorSha256"] == Tokuly.Catalog.descriptor_sha256()

      catalog_services = catalog["services"] |> Enum.map(& &1["name"]) |> Enum.sort()
      assert catalog_services == Tokuly.Catalog.service_names() |> Enum.sort()
    else
      :ok
    end
  end

  defp require_kind({:ok, rpc}, kind) do
    expected = if kind == :unary, do: :unary, else: :server_streaming
    assert rpc.kind == expected
    {:ok, rpc}
  end
end

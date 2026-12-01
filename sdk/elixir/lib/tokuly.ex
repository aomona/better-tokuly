defmodule Tokuly do
  @moduledoc """
  Tokuly API SDK for Elixir.

  Tier 2 generated dynamic SDK: the full Tokuly API surface (123 services /
  1156 RPCs, see `Tokuly.Catalog`) is available through generated
  service modules under `Tokuly.Services.*`, backed by descriptor-driven
  protoJSON encoding (`Tokuly.ProtoJson`) and the Connect JSON protocol
  (`Tokuly.Client`).

  ## Quick start

      client = Tokuly.new(
        base_url: "https://api.tokuly.example",
        access_token: "tokuly-token"
      )

      {:ok, caps} =
        Tokuly.Services.Identity.V1.AuthService.get_auth_capabilities(client, %{})

  Streaming RPCs return a lazy `Enumerable`:

      {:ok, locations} =
        Tokuly.Services.Geo.V1.LocationService.watch_friend_locations(client, %{})

      Enum.each(locations, &IO.inspect/1)

  Messages are plain maps with protoJSON (lowerCamelCase) keys. Both atom
  and string keys are accepted as input; `Tokuly.ProtoJson` normalizes
  `snake_case` atoms to lowerCamelCase using the generated descriptors.
  """

  @doc """
  Builds a `Tokuly.Client` from the given options.

  See `Tokuly.Client.new/1` for the accepted options.
  """
  @spec new(Tokuly.Client.options() | String.t()) :: Tokuly.Client.t()
  def new(base_url) when is_binary(base_url), do: Tokuly.Client.new(base_url)
  def new(opts) when is_list(opts), do: Tokuly.Client.new(opts)

  @doc """
  Performs a unary RPC. Returns `{:ok, map}` or `{:error, %Tokuly.Error{}}`.

  See `Tokuly.Client.call/5`.
  """
  @spec call(Tokuly.Client.t(), String.t(), String.t() | atom(), map(), keyword()) ::
          {:ok, map()} | {:error, Tokuly.Error.t()}
  def call(client, service, method, input, opts \\ []) do
    Tokuly.Client.call(client, service, method, input, opts)
  end

  @doc """
  Performs a unary RPC, raising `Tokuly.Error` on failure.

  See `Tokuly.Client.call!/5`.
  """
  @spec call!(Tokuly.Client.t(), String.t(), String.t() | atom(), map(), keyword()) :: map()
  def call!(client, service, method, input, opts \\ []) do
    Tokuly.Client.call!(client, service, method, input, opts)
  end

  @doc """
  Performs a server-streaming RPC, returning a lazy `Enumerable` of message maps.

  See `Tokuly.Client.stream/5`.
  """
  @spec stream(Tokuly.Client.t(), String.t(), String.t() | atom(), map(), keyword()) ::
          {:ok, Enumerable.t()} | {:error, Tokuly.Error.t()}
  def stream(client, service, method, input, opts \\ []) do
    Tokuly.Client.stream(client, service, method, input, opts)
  end

  @doc """
  Same as `stream/5`, raising `Tokuly.Error` when the call itself fails.

  See `Tokuly.Client.stream!/5`.
  """
  @spec stream!(Tokuly.Client.t(), String.t(), String.t() | atom(), map(), keyword()) ::
          Enumerable.t()
  def stream!(client, service, method, input, opts \\ []) do
    Tokuly.Client.stream!(client, service, method, input, opts)
  end

  @doc "Returns the SDK version."
  @spec version() :: String.t()
  def version, do: "0.1.0"
end

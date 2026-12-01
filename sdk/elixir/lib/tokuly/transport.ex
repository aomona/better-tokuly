defmodule Tokuly.Transport do
  @moduledoc """
  HTTP transport for the Connect protocol.

  The default adapter is built on `:httpc` from Erlang/OTP's `:inets`
  (standard library, no extra dependencies). Any function with the shape

      (request -> {:ok, response} | {:error, reason})

  can be injected as `:http_adapter` (see `Tokuly.Client.new/1`), where

    * `request` is `%{method: "POST", url: binary, headers: [{binary, binary}],
      body: binary, timeout_ms: pos_integer}`
    * `response` is `%{status: 200..599, headers: [{binary, binary}], body: binary}`
    * `reason` is `%{reason: atom, message: binary}` describing a
      transport-level failure.

  Injecting an adapter is how tests and custom environments (proxies,
  recording, Finch/Mint-based streaming) hook into the SDK without
  touching the wire protocol logic in `Tokuly.Client`.
  """

  @type header :: {binary(), binary()}
  @type request :: %{
          method: binary(),
          url: binary(),
          headers: [header()],
          body: binary(),
          timeout_ms: pos_integer()
        }
  @type response :: %{status: non_neg_integer(), headers: [header()], body: binary()}
  @type adapter :: (request() -> {:ok, response()} | {:error, map()})

  @doc "Returns the default `:httpc`-based adapter."
  @spec default_adapter() :: adapter()
  def default_adapter do
    fn request -> perform(request) end
  end

  @doc false
  @spec perform(request()) :: {:ok, response()} | {:error, map()}
  def perform(%{url: url, headers: headers, body: body, timeout_ms: timeout_ms}) do
    _ = Application.ensure_all_started(:inets)
    _ = Application.ensure_all_started(:ssl)
    _ = Application.ensure_all_started(:crypto)

    url_charlist = String.to_charlist(url)
    content_type = find_content_type(headers) |> String.to_charlist()

    http_headers =
      Enum.map(headers, fn {name, value} ->
        {String.to_charlist(name), String.to_charlist(value)}
      end)

    http_options = [{:timeout, timeout_ms}, {:connect_timeout, min(timeout_ms, 10_000)}]
    options = [{:body_format, :binary}]

    request =
      {:post, {url_charlist, http_headers, content_type, body}, http_options, options}

    case :httpc.request(request) do
      {:ok, {{_version, status, _reason}, resp_headers, resp_body}} ->
        {:ok,
         %{
           status: status,
           headers: normalize_headers(resp_headers),
           body: IO.iodata_to_binary(resp_body)
         }}

      {:error, reason} ->
        {:error, %{reason: :transport_error, message: "http request failed: #{inspect(reason)}"}}
    end
  end

  defp find_content_type(headers) do
    case header_value(headers, "content-type") do
      nil -> "application/json"
      value -> value
    end
  end

  @doc """
  Case-insensitive header lookup. `headers` may use binaries or charlists.
  """
  @spec header_value([header()] | [{charlist(), charlist()}], binary()) :: binary() | nil
  def header_value(headers, name) do
    wanted = String.downcase(name)

    Enum.find_value(headers, fn {key, value} ->
      if key |> to_string() |> String.downcase() == wanted do
        to_string(value)
      end
    end)
  end

  defp normalize_headers(headers) do
    Enum.map(headers, fn {key, value} -> {to_string(key), to_string(value)} end)
  end
end

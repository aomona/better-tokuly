defmodule Tokuly.Client do
  @moduledoc """
  Connect-protocol client for the Tokuly API.

  Requests are `POST {baseUrl}/{fully.qualified.Service}/{Method}` with a
  protoJSON body. Unary RPCs use `content-type: application/json`;
  server-streaming RPCs use `content-type: application/connect+json` with
  Connect envelope framing (see `Tokuly.Stream`).

  ## Options (`new/1`)

    * `:base_url` (required) — e.g. `"https://api.tokuly.example"`.
      A trailing slash is stripped.
    * `:access_token` — a bearer token string, a zero-arity function
      returning a token (or `nil`), or `nil` for anonymous calls. The
      function form is resolved on every request; token refresh rotation
      itself is left to the caller.
    * `:timeout_ms` — request timeout in milliseconds (default `30_000`).
    * `:client_platform` — value sent as `x-tokuly-client` (SDK platform tag).
    * `:headers` — extra request headers (map or keyword list).
    * `:http_adapter` — custom transport; see `Tokuly.Transport`. Defaults
      to the `:httpc`-based adapter.

  ## Errors

  `call/5` returns `{:error, %Tokuly.Error{}}` for Connect errors, gateway
  failures, and transport problems; `call!/5` raises. Streaming RPCs return
  `{:ok, stream}` and surface end-stream failures by raising `Tokuly.Error`
  during enumeration.
  """

  @type token_provider :: (-> String.t() | nil)
  @type options :: [
          base_url: String.t(),
          access_token: String.t() | token_provider() | nil,
          timeout_ms: pos_integer(),
          client_platform: String.t() | nil,
          headers: map() | keyword() | nil,
          http_adapter: Tokuly.Transport.adapter() | nil
        ]

  @type t :: %__MODULE__{
          base_url: String.t(),
          access_token: String.t() | token_provider() | nil,
          timeout_ms: pos_integer(),
          client_platform: String.t() | nil,
          headers: [{String.t(), String.t()}],
          http_adapter: Tokuly.Transport.adapter()
        }

  defstruct [:base_url, :access_token, :timeout_ms, :client_platform, :headers, :http_adapter]

  @default_timeout_ms 30_000

  @doc "Builds a client. Raises `ArgumentError` when `:base_url` is missing."
  @spec new(options() | String.t()) :: t()
  def new(base_url) when is_binary(base_url), do: new(base_url: base_url)

  def new(opts) when is_list(opts) do
    base_url =
      case Keyword.get(opts, :base_url) do
        nil -> raise ArgumentError, "Tokuly.Client.new/1 requires :base_url"
        url -> String.trim_trailing(to_string(url), "/")
      end

    %__MODULE__{
      base_url: base_url,
      access_token: Keyword.get(opts, :access_token),
      timeout_ms: Keyword.get(opts, :timeout_ms, @default_timeout_ms),
      client_platform: Keyword.get(opts, :client_platform),
      headers: normalize_headers(Keyword.get(opts, :headers)),
      http_adapter: Keyword.get(opts, :http_adapter) || Tokuly.Transport.default_adapter()
    }
  end

  @doc """
  Performs a unary RPC.

  `service` is the fully-qualified name (e.g.
  `"tokuly.identity.v1.AuthService"`); `method` is the proto RPC name
  (`"CheckHandle"`) or its snake_case form (`:check_handle`).
  `input` is a map with atom or string keys (see `Tokuly.ProtoJson`).

  Returns `{:ok, response_map}` or `{:error, %Tokuly.Error{}}`.
  """
  @spec call(t(), String.t() | module(), String.t() | atom(), map(), keyword()) ::
          {:ok, map()} | {:error, Tokuly.Error.t()}
  def call(%__MODULE__{} = client, service, method, input, opts \\ []) do
    with {:ok, rpc} <- lookup_rpc(service, method, :unary),
         {:ok, body} <- encode_input(input, rpc.request_type) do
      url = client.base_url <> rpc.path

      request = %{
        method: "POST",
        url: url,
        headers: request_headers(client, "application/json", opts),
        body: body,
        timeout_ms: Keyword.get(opts, :timeout_ms, client.timeout_ms)
      }

      case client.http_adapter.(request) do
        {:ok, response} -> decode_unary(response)
        {:error, reason} -> {:error, transport_error(reason)}
      end
    end
  end

  @doc "Same as `call/5`, raising `Tokuly.Error` on failure."
  @spec call!(t(), String.t() | module(), String.t() | atom(), map(), keyword()) :: map()
  def call!(%__MODULE__{} = client, service, method, input, opts \\ []) do
    case call(client, service, method, input, opts) do
      {:ok, response} -> response
      {:error, error} -> raise error
    end
  end

  @doc """
  Performs a server-streaming RPC.

  Returns `{:ok, stream}` where `stream` is a lazy `Enumerable` of decoded
  message maps, or `{:error, %Tokuly.Error{}}` when the call itself fails.
  A failure delivered in the end-stream frame raises `Tokuly.Error` when
  the stream is enumerated.
  """
  @spec stream(t(), String.t() | module(), String.t() | atom(), map(), keyword()) ::
          {:ok, Enumerable.t()} | {:error, Tokuly.Error.t()}
  def stream(%__MODULE__{} = client, service, method, input, opts \\ []) do
    with {:ok, rpc} <- lookup_rpc(service, method, :server_streaming),
         {:ok, body} <- encode_input(input, rpc.request_type) do
      url = client.base_url <> rpc.path

      request = %{
        method: "POST",
        url: url,
        headers: request_headers(client, "application/connect+json", opts),
        body: body,
        timeout_ms: Keyword.get(opts, :timeout_ms, client.timeout_ms)
      }

      case client.http_adapter.(request) do
        {:ok, response} -> decode_stream(response)
        {:error, reason} -> {:error, transport_error(reason)}
      end
    end
  end

  @doc """
  Same as `stream/5`, raising `Tokuly.Error` when the call itself fails.

  Note the returned stream is still lazy: failures delivered in the
  end-stream frame raise during enumeration.
  """
  @spec stream!(t(), String.t() | module(), String.t() | atom(), map(), keyword()) ::
          Enumerable.t()
  def stream!(%__MODULE__{} = client, service, method, input, opts \\ []) do
    case stream(client, service, method, input, opts) do
      {:ok, stream} -> stream
      {:error, error} -> raise error
    end
  end

  @doc """
  Looks up an RPC without checking its streaming kind.

  Returns `{:ok, rpc}` or `{:error, %Tokuly.Error{}}` with code
  `"unimplemented"` for unknown services or methods.
  """
  @spec lookup_rpc(String.t() | module(), String.t() | atom()) ::
          {:ok, map()} | {:error, Tokuly.Error.t()}
  def lookup_rpc(service, method) do
    service_name = service_name(service)

    case Tokuly.Catalog.lookup(service_name, method) do
      {:ok, rpc} ->
        {:ok, rpc}

      {:error, :unknown_service} ->
        {:error,
         Tokuly.Error.from_connect(%{
           code: "unimplemented",
           message: "unknown service #{inspect(service_name)}"
         })}

      {:error, :unknown_method} ->
        {:error,
         Tokuly.Error.from_connect(%{
           code: "unimplemented",
           message: "unknown method #{inspect(method)} on #{service_name}"
         })}
    end
  end

  @doc false
  @spec lookup_rpc(String.t() | module(), String.t() | atom(), :unary | :server_streaming) ::
          {:ok, map()} | {:error, Tokuly.Error.t()}
  def lookup_rpc(service, method, kind) do
    with {:ok, rpc} <- lookup_rpc(service, method),
         :ok <- check_kind(rpc, kind) do
      {:ok, rpc}
    else
      {:error, {:kind_mismatch, _rpc}} ->
        expected = if kind == :unary, do: "unary", else: "server-streaming"

        {:error,
         Tokuly.Error.from_connect(%{
           code: "unimplemented",
           message: "#{service_name(service)}/#{method} is not a #{expected} RPC"
         })}

      {:error, %Tokuly.Error{}} = error ->
        error
    end
  end

  defp service_name(service) when is_binary(service), do: service

  defp service_name(service) when is_atom(service) do
    # Remote calls auto-load modules, but function_exported?/3 does not, so
    # ensure the module is loaded before probing for service_name/0.
    _ = Code.ensure_loaded?(service)

    if function_exported?(service, :service_name, 0) do
      service.service_name()
    else
      raise ArgumentError, "unknown Tokuly service module #{inspect(service)}"
    end
  end

  defp check_kind(%{kind: :unary}, :unary), do: :ok
  defp check_kind(%{kind: :server_streaming}, :server_streaming), do: :ok
  defp check_kind(rpc, _kind), do: {:error, {:kind_mismatch, rpc}}

  defp encode_input(input, request_type) when is_map(input) do
    case Tokuly.ProtoJson.normalize(input, request_type) do
      {:ok, normalized} ->
        case Tokuly.Json.encode(normalized) do
          {:ok, body} -> {:ok, body}
          {:error, reason} -> {:error, client_error("failed to encode request: #{reason}")}
        end

      {:error, reason} ->
        {:error, client_error(reason)}
    end
  end

  defp encode_input(_input, _request_type) do
    {:error, client_error("request input must be a map")}
  end

  defp client_error(message) do
    Tokuly.Error.from_connect(%{code: "invalid_argument", message: message})
  end

  defp transport_error(%{message: message}) do
    Tokuly.Error.from_connect(%{code: "unavailable", message: message})
  end

  defp transport_error(reason) do
    Tokuly.Error.from_connect(%{
      code: "unavailable",
      message: "http request failed: #{inspect(reason)}"
    })
  end

  defp request_headers(client, content_type, opts) do
    extra = opts |> Keyword.get(:headers) |> normalize_headers()

    base = [
      {"content-type", content_type},
      {"connect-protocol-version", "1"}
    ]

    base =
      case resolve_token(client.access_token) do
        nil -> base
        token -> base ++ [{"authorization", "Bearer #{token}"}]
      end

    base =
      case client.client_platform do
        nil -> base
        platform -> base ++ [{"x-tokuly-client", platform}]
      end

    base ++ client.headers ++ extra
  end

  defp resolve_token(nil), do: nil
  defp resolve_token(token) when is_binary(token), do: token
  defp resolve_token(fun) when is_function(fun, 0), do: fun.()

  defp normalize_headers(nil), do: []

  defp normalize_headers(headers) when is_map(headers),
    do: normalize_headers(Map.to_list(headers))

  defp normalize_headers(headers) when is_list(headers) do
    Enum.map(headers, fn {key, value} -> {to_string(key), to_string(value)} end)
  end

  defp decode_unary(%{status: status, headers: headers, body: body}) do
    cond do
      status in 200..299 ->
        case Tokuly.Json.decode(body) do
          {:ok, decoded} when is_map(decoded) ->
            {:ok, decoded}

          {:ok, _} ->
            {:error,
             Tokuly.Error.from_connect(%{
               http_status: status,
               code: "internal",
               message: "unexpected non-object success response",
               headers: headers,
               raw_body: body
             })}

          {:error, _} ->
            {:error,
             Tokuly.Error.from_connect(%{
               http_status: status,
               code: "internal",
               message: "invalid JSON success response",
               headers: headers,
               raw_body: body
             })}
        end

      true ->
        {:error, decode_error_body(status, headers, body)}
    end
  end

  defp decode_error_body(status, headers, body) do
    reason = Tokuly.Transport.header_value(headers, "x-tokuly-error")

    case Tokuly.Json.decode(body) do
      {:ok, %{"code" => code} = decoded} when is_binary(code) ->
        Tokuly.Error.from_connect(%{
          http_status: status,
          code: code,
          message: Map.get(decoded, "message"),
          details: Map.get(decoded, "details"),
          headers: headers,
          reason: reason
        })

      {:ok, decoded} when is_map(decoded) ->
        Tokuly.Error.from_connect(%{
          http_status: status,
          code: "unknown",
          message: "request failed with status #{status}",
          headers: headers,
          reason: reason,
          raw_body: body
        })

      {:error, _} ->
        Tokuly.Error.from_connect(%{
          http_status: status,
          code: "unknown",
          message: "non-JSON error response with status #{status}",
          headers: headers,
          reason: reason,
          raw_body: body
        })
    end
  end

  defp decode_stream(%{status: status, headers: headers, body: body}) do
    if status in 200..299 do
      case Tokuly.Stream.split(body) do
        {:ok, {data_payloads, end_payload}} ->
          {:ok, lazy_messages(data_payloads, end_payload, status, headers)}

        {:error, _} = error ->
          error
      end
    else
      {:error, decode_error_body(status, headers, body)}
    end
  end

  # End-stream failures surface when the stream is enumerated, matching the
  # incremental nature of server streaming: with a truly incremental
  # transport the end frame is not known until the stream is consumed.
  defp lazy_messages(data_payloads, end_payload, status, headers) do
    Stream.resource(
      fn -> {data_payloads, end_payload} end,
      fn
        {[], end_payload} ->
          case Tokuly.Stream.decode_end(end_payload, http_status: status, headers: headers) do
            :ok -> {:halt, nil}
            {:error, error} -> raise error
          end

        {[payload | rest], end_payload} ->
          {[decode_message!(payload, status, headers)], {rest, end_payload}}
      end,
      fn _ -> :ok end
    )
  end

  defp decode_message!(payload, status, headers) do
    case Tokuly.Json.decode(payload) do
      {:ok, message} when is_map(message) ->
        message

      _ ->
        raise Tokuly.Error,
          http_status: status,
          code: "internal",
          message: "invalid JSON message in stream",
          headers: headers,
          raw_body: payload
    end
  end
end

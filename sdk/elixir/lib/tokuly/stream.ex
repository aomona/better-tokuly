defmodule Tokuly.Stream do
  @moduledoc """
  Connect streaming envelope framing (`application/connect+json`).

  A server-streaming response body is a sequence of frames. Each frame is a
  5-byte envelope — 1 flag byte followed by the 4-byte big-endian payload
  length — and then the payload:

    * flag `0x00`: a data frame; the payload is one protoJSON message.
    * flag `0x02`: the end-stream frame; the payload is a JSON object of the
      form `%{"metadata" => %{...}, "error" => %{"code" => ..., ...} | nil}`.

  `Tokuly.Client.stream/5` decodes frames lazily: the envelope is consumed
  frame by frame (`frames/1`), so callers never need to hold every decoded
  message in memory at once. Note the default `:httpc` adapter still buffers
  the raw HTTP body; inject a custom `:http_adapter` for end-to-end
  incremental reads.
  """

  @data_flag 0x00
  @end_flag 0x02

  @doc "Encodes one frame (used by tests and example stubs)."
  @spec encode_frame(binary(), boolean()) :: binary()
  def encode_frame(payload, end_stream? \\ false) when is_binary(payload) do
    flag = if end_stream?, do: @end_flag, else: @data_flag
    <<flag, byte_size(payload)::32, payload::binary>>
  end

  @doc """
  Returns a lazy `Stream` that decodes one envelope frame at a time from
  `binary`, emitting `{:data, payload}` / `{:end, payload}` tuples.
  Raises `Tokuly.Error` on truncated input.
  """
  @spec frames(binary()) :: Enumerable.t()
  def frames(binary) when is_binary(binary) do
    Stream.unfold(binary, fn
      "" ->
        nil

      <<flag, length::32, rest::binary>> when byte_size(rest) >= length ->
        <<payload::binary-size(length), remaining::binary>> = rest
        kind = if flag == @end_flag, do: :end, else: :data
        {{kind, payload}, remaining}

      _truncated ->
        raise Tokuly.Error,
          code: "internal",
          message: "truncated Connect streaming frame"
    end)
  end

  @doc """
  Eagerly splits `binary` into `{:ok, data_payloads, end_payload_or_nil}`.
  """
  @spec split(binary()) ::
          {:ok, [binary()], binary() | nil} | {:error, Tokuly.Error.t()}
  def split(binary) when is_binary(binary) do
    {:ok, Enum.to_list(frames(binary)) |> partition()}
  rescue
    e in Tokuly.Error -> {:error, e}
  end

  defp partition(frames) do
    {data, ends} =
      Enum.split_with(frames, fn
        {:data, _} -> true
        {:end, _} -> false
      end)

    data_payloads = Enum.map(data, fn {:data, payload} -> payload end)

    end_payload =
      case ends do
        [{:end, payload} | _] -> payload
        [] -> nil
      end

    {data_payloads, end_payload}
  end

  @doc """
  Decodes an end-stream payload into `:ok` or `{:error, %Tokuly.Error{}}`.
  """
  @spec decode_end(binary() | nil, keyword()) :: :ok | {:error, Tokuly.Error.t()}
  def decode_end(nil, _opts), do: :ok

  def decode_end(payload, opts) when is_binary(payload) do
    case Tokuly.Json.decode(payload) do
      {:ok, %{"error" => error}} when is_map(error) ->
        {:error,
         Tokuly.Error.from_connect(%{
           http_status: Keyword.get(opts, :http_status, 200),
           code: Map.get(error, "code"),
           message: Map.get(error, "message"),
           details: Map.get(error, "details"),
           headers: Keyword.get(opts, :headers, []),
           reason:
             Keyword.get(opts, :headers, [])
             |> Tokuly.Transport.header_value("x-tokuly-error")
         })}

      {:ok, _} ->
        :ok

      {:error, _} ->
        {:error,
         Tokuly.Error.from_connect(%{
           http_status: Keyword.get(opts, :http_status, 200),
           code: "internal",
           message: "invalid Connect end-stream payload",
           headers: Keyword.get(opts, :headers, []),
           raw_body: payload
         })}
    end
  end
end

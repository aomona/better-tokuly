defmodule Tokuly.Error do
  @moduledoc """
  Error raised/returned for failed Tokuly API calls.

  A `Tokuly.Error` always preserves the machine-readable failure context
  shared by every Tokuly SDK:

    * `:http_status` — the HTTP status code (or `nil` for transport failures).
    * `:code` — the Connect error `code` (e.g. `"resource_exhausted"`).
    * `:message` — the Connect error `message`.
    * `:details` — the Connect error `details` list (list of decoded maps).
    * `:headers` — the response headers as a list of `{name, value}` tuples.
    * `:reason` — the machine-readable reason from the `x-tokuly-error`
      response header (if present).
    * `:raw_body` — the raw response body when it is not JSON, or the raw
      transport failure description.
  """

  defexception [:http_status, :code, :message, :details, :headers, :reason, :raw_body]

  @type t :: %__MODULE__{
          http_status: non_neg_integer() | nil,
          code: String.t() | nil,
          message: String.t() | nil,
          details: list() | nil,
          headers: [{String.t(), String.t()}],
          reason: String.t() | nil,
          raw_body: String.t() | nil
        }

  @impl Exception
  def message(%__MODULE__{} = error) do
    parts =
      [
        error.code && "code=#{error.code}",
        error.http_status && "http_status=#{error.http_status}",
        error.reason && "reason=#{error.reason}",
        error.message
      ]
      |> Enum.reject(&is_nil/1)

    case parts do
      [] -> "tokuly request failed"
      _ -> "tokuly request failed: " <> Enum.join(parts, " ")
    end
  end

  @doc false
  @spec from_connect(map()) :: t()
  def from_connect(attrs) when is_map(attrs) do
    %__MODULE__{
      http_status: Map.get(attrs, :http_status),
      code: Map.get(attrs, :code),
      message: Map.get(attrs, :message),
      details: Map.get(attrs, :details),
      headers: Map.get(attrs, :headers, []),
      reason: Map.get(attrs, :reason),
      raw_body: Map.get(attrs, :raw_body)
    }
  end
end

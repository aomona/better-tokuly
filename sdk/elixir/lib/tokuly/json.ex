defmodule Tokuly.Json do
  @moduledoc """
  Minimal pure-Elixir JSON codec (no Hex dependencies).

  Used for Connect JSON request/response bodies. Maps with atom keys are
  encoded using the atom names as-is; key normalization (snake_case to
  protoJSON lowerCamelCase) happens in `Tokuly.ProtoJson` before encoding.
  """

  @doc "Decodes a JSON binary. Returns `{:ok, term}` or `{:error, reason}`."
  @spec decode(binary()) :: {:ok, term()} | {:error, String.t()}
  def decode(binary) when is_binary(binary) do
    case parse_value(skip_ws(binary)) do
      {:ok, value, rest} ->
        case skip_ws(rest) do
          "" -> {:ok, value}
          _ -> {:error, "trailing data after JSON value"}
        end

      {:error, _} = error ->
        error
    end
  end

  def decode(_), do: {:error, "JSON input must be a binary"}

  @doc "Decodes a JSON binary, raising on invalid input."
  @spec decode!(binary()) :: term()
  def decode!(binary) do
    case decode(binary) do
      {:ok, value} -> value
      {:error, reason} -> raise ArgumentError, "invalid JSON: #{reason}"
    end
  end

  @doc "Encodes a term to a JSON binary. Returns `{:ok, binary}` or `{:error, reason}`."
  @spec encode(term()) :: {:ok, binary()} | {:error, String.t()}
  def encode(term) do
    {:ok, encode!(term)}
  rescue
    e in ArgumentError -> {:error, Exception.message(e)}
  end

  @doc "Encodes a term to a JSON binary, raising on unsupported values."
  @spec encode!(term()) :: binary()
  def encode!(nil), do: "null"
  def encode!(true), do: "true"
  def encode!(false), do: "false"

  def encode!(value) when is_integer(value), do: Integer.to_string(value)

  def encode!(value) when is_float(value) do
    Float.to_string(value)
  end

  def encode!(value) when is_binary(value), do: encode_string(value)
  def encode!(value) when is_atom(value), do: encode_string(Atom.to_string(value))

  def encode!(value) when is_list(value) do
    "[" <> Enum.map_join(value, ",", &encode!/1) <> "]"
  end

  def encode!(%{__struct__: struct} = value) do
    raise ArgumentError, "cannot encode struct #{inspect(struct)} to JSON: #{inspect(value)}"
  end

  def encode!(value) when is_map(value) do
    "{" <>
      (value
       |> Enum.map(fn {k, v} -> encode_string(key_to_string(k)) <> ":" <> encode!(v) end)
       |> Enum.join(",")) <> "}"
  end

  def encode!(value) do
    raise ArgumentError, "cannot encode to JSON: #{inspect(value)}"
  end

  defp key_to_string(key) when is_binary(key), do: key
  defp key_to_string(key) when is_atom(key), do: Atom.to_string(key)

  defp key_to_string(key) do
    raise ArgumentError, "object keys must be strings or atoms: #{inspect(key)}"
  end

  defp encode_string(value) do
    escaped =
      value
      |> :binary.bin_to_list()
      |> Enum.map_join("", &escape_byte/1)

    "\"" <> escaped <> "\""
  end

  # Escaping operates on raw bytes: valid UTF-8 multibyte sequences pass
  # through untouched (JSON allows unescaped UTF-8), ASCII controls are
  # escaped, and the handful of named escapes are used where defined.
  defp escape_byte(?"), do: "\\\""
  defp escape_byte(?\\), do: "\\\\"
  defp escape_byte(0x08), do: "\\b"
  defp escape_byte(0x09), do: "\\t"
  defp escape_byte(0x0A), do: "\\n"
  defp escape_byte(0x0C), do: "\\f"
  defp escape_byte(0x0D), do: "\\r"

  defp escape_byte(byte) when byte < 0x20 do
    "\\u" <> String.pad_leading(Integer.to_string(byte, 16), 4, "0")
  end

  defp escape_byte(byte), do: <<byte>>

  defp skip_ws(<<c, rest::binary>>) when c in [?\s, ?\t, ?\n, ?\r], do: skip_ws(rest)
  defp skip_ws(binary), do: binary

  defp parse_value(""), do: {:error, "unexpected end of JSON input"}
  defp parse_value(<<"{", rest::binary>>), do: parse_object(skip_ws(rest), %{})
  defp parse_value(<<"[", rest::binary>>), do: parse_array(skip_ws(rest), [])
  defp parse_value(<<"\"", _::binary>> = binary), do: parse_string(binary, "")

  defp parse_value(<<"true", rest::binary>>), do: {:ok, true, rest}
  defp parse_value(<<"false", rest::binary>>), do: {:ok, false, rest}
  defp parse_value(<<"null", rest::binary>>), do: {:ok, nil, rest}
  defp parse_value(<<"-", _::binary>> = binary), do: parse_number(binary)
  defp parse_value(<<c, _::binary>> = binary) when c in ?0..?9, do: parse_number(binary)
  defp parse_value(_), do: {:error, "unexpected character in JSON input"}

  defp parse_object(<<"}", rest::binary>>, acc), do: {:ok, acc, rest}

  defp parse_object(binary, acc) do
    with {:ok, key, rest} <- parse_string(skip_ws(binary), ""),
         <<":", after_colon::binary>> <- skip_ws(rest),
         {:ok, value, after_value} <- parse_value(skip_ws(after_colon)) do
      acc = Map.put(acc, key, value)

      case skip_ws(after_value) do
        <<",", next::binary>> -> parse_object(skip_ws(next), acc)
        <<"}", next::binary>> -> {:ok, acc, next}
        _ -> {:error, "expected , or } in JSON object"}
      end
    else
      _ -> {:error, "invalid JSON object"}
    end
  end

  defp parse_array(<<"]", rest::binary>>, acc), do: {:ok, Enum.reverse(acc), rest}

  defp parse_array(binary, acc) do
    with {:ok, value, rest} <- parse_value(binary) do
      case skip_ws(rest) do
        <<",", next::binary>> -> parse_array(skip_ws(next), [value | acc])
        <<"]", next::binary>> -> {:ok, Enum.reverse([value | acc]), next}
        _ -> {:error, "expected , or ] in JSON array"}
      end
    end
  end

  defp parse_string(<<"\"", rest::binary>>, acc), do: parse_string_content(rest, acc)
  defp parse_string(_, _), do: {:error, "expected JSON string"}

  defp parse_string_content(<<"\"", rest::binary>>, acc), do: {:ok, acc, rest}

  defp parse_string_content(<<"\\u", hex::binary-size(4), rest::binary>>, acc) do
    with {high, ""} <- Integer.parse(hex, 16) do
      cond do
        high in 0xD800..0xDBFF ->
          case rest do
            <<"\\u", low_hex::binary-size(4), rest2::binary>> ->
              with {low, ""} <- Integer.parse(low_hex, 16),
                   true <- low in 0xDC00..0xDFFF do
                codepoint = 0x10000 + (high - 0xD800) * 0x400 + (low - 0xDC00)
                parse_string_content(rest2, acc <> <<codepoint::utf8>>)
              else
                _ -> {:error, "invalid low surrogate in JSON string"}
              end

            _ ->
              {:error, "missing low surrogate in JSON string"}
          end

        high in 0xDC00..0xDFFF ->
          {:error, "unexpected low surrogate in JSON string"}

        true ->
          parse_string_content(rest, acc <> <<high::utf8>>)
      end
    else
      _ -> {:error, "invalid \\u escape in JSON string"}
    end
  end

  defp parse_string_content(<<"\\", esc, rest::binary>>, acc) do
    case esc do
      ?" -> parse_string_content(rest, acc <> "\"")
      ?\\ -> parse_string_content(rest, acc <> "\\")
      ?/ -> parse_string_content(rest, acc <> "/")
      ?b -> parse_string_content(rest, acc <> <<0x08>>)
      ?f -> parse_string_content(rest, acc <> <<0x0C>>)
      ?n -> parse_string_content(rest, acc <> "\n")
      ?r -> parse_string_content(rest, acc <> "\r")
      ?t -> parse_string_content(rest, acc <> "\t")
      _ -> {:error, "invalid escape in JSON string"}
    end
  end

  defp parse_string_content(<<c, rest::binary>>, acc) when c >= 0x20 do
    parse_string_content(rest, acc <> <<c>>)
  end

  defp parse_string_content(_, _), do: {:error, "invalid JSON string"}

  defp parse_number(binary) do
    {token, rest} = take_number(binary, "")

    cond do
      token in ["", "-", "+", "."] ->
        {:error, "invalid JSON number"}

      String.contains?(token, ["e", "E", "."]) ->
        case Float.parse(token) do
          {float, ""} -> {:ok, float, rest}
          _ -> {:error, "invalid JSON number #{inspect(token)}"}
        end

      true ->
        case Integer.parse(token) do
          {int, ""} -> {:ok, int, rest}
          _ -> {:error, "invalid JSON number #{inspect(token)}"}
        end
    end
  end

  defp take_number(<<c, rest::binary>>, acc)
       when c in ?0..?9 or c in [?-, ?+, ?., ?e, ?E] do
    take_number(rest, acc <> <<c>>)
  end

  defp take_number(binary, acc), do: {acc, binary}
end

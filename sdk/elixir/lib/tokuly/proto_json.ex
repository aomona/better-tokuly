defmodule Tokuly.ProtoJson do
  @moduledoc """
  Descriptor-driven protoJSON normalization and validation.

  The Tokuly API speaks Connect JSON, where field names are protoJSON
  lowerCamelCase names (e.g. `spaceId`, never `space_id`). This module
  converts idiomatic Elixir input — maps with `snake_case` atom or string
  keys — into wire-ready maps using the generated descriptors
  (`Tokuly.Descriptors`, produced from `sdk/ir/api.json`), and converts
  Elixir values into their canonical protoJSON representation:

    * `int64` / `uint64` integers become decimal strings.
    * `bytes` binaries become base64 strings.
    * `DateTime` / `NaiveDateTime` values for `google.protobuf.Timestamp`
      fields become RFC 3339 strings.
    * enum atoms become their proto value names.
    * nested message maps are normalized recursively.
    * map fields accept maps; repeated fields must be lists.
    * setting more than one member of a real `oneof` is an error.

  `normalize/2` is lenient about forward compatibility: unknown fields pass
  through untouched (the server may know newer fields than this SDK), while
  structurally invalid values are rejected. `validate/2` is strict: it also
  rejects unknown fields, unknown enum names, and malformed `int64`,
  `bytes`, and `Timestamp` strings.
  """

  @timestamp "google.protobuf.Timestamp"
  @struct "google.protobuf.Struct"
  @value "google.protobuf.Value"

  @doc """
  Normalizes `input` for the message `full_name`.

  Returns `{:ok, map}` with lowerCamelCase string keys, or
  `{:error, reason}` for structurally invalid input.
  """
  @spec normalize(map(), String.t()) :: {:ok, map()} | {:error, String.t()}
  def normalize(input, full_name) when is_map(input) and is_binary(full_name) do
    process_map(input, full_name, false)
  end

  def normalize(_input, _full_name), do: {:error, "request input must be a map"}

  @doc "Same as `normalize/2`, raising on invalid input."
  @spec normalize!(map(), String.t()) :: map()
  def normalize!(input, full_name) do
    case normalize(input, full_name) do
      {:ok, normalized} -> normalized
      {:error, reason} -> raise ArgumentError, "invalid #{full_name}: #{reason}"
    end
  end

  @doc """
  Strictly validates `input` for the message `full_name`.

  Returns `:ok` or `{:error, reason}`.
  """
  @spec validate(map(), String.t()) :: :ok | {:error, String.t()}
  def validate(input, full_name) when is_map(input) and is_binary(full_name) do
    case process_map(input, full_name, true) do
      {:ok, _} -> :ok
      {:error, _} = error -> error
    end
  end

  def validate(_input, _full_name), do: {:error, "request input must be a map"}

  @doc "Same as `validate/2`, raising on invalid input."
  @spec validate!(map(), String.t()) :: :ok
  def validate!(input, full_name) do
    case validate(input, full_name) do
      :ok -> :ok
      {:error, reason} -> raise ArgumentError, "invalid #{full_name}: #{reason}"
    end
  end

  defp process_map(input, full_name, strict?) do
    case Tokuly.Descriptors.message(full_name) do
      nil ->
        {:ok, stringify_keys(input)}

      descriptor ->
        with {:ok, pairs} <- process_fields(input, descriptor, full_name, strict?),
             :ok <- check_oneofs(pairs, descriptor, full_name) do
          {:ok, Map.new(pairs)}
        end
    end
  end

  defp process_fields(input, descriptor, full_name, strict?) do
    Enum.reduce_while(input, {:ok, []}, fn {key, value}, {:ok, acc} ->
      case resolve_key(key, descriptor) do
        nil when strict? ->
          {:halt, {:error, "unknown field #{inspect(key)} for #{full_name}"}}

        nil ->
          {:cont, {:ok, [{unknown_key(key), value} | acc]}}

        json_name ->
          if is_nil(value) do
            {:cont, {:ok, acc}}
          else
            spec = Map.fetch!(descriptor.fields, json_name)

            case normalize_value(value, spec, json_name, full_name, strict?) do
              {:ok, normalized} -> {:cont, {:ok, [{json_name, normalized} | acc]}}
              {:error, _} = error -> {:halt, error}
            end
          end
      end
    end)
  end

  defp resolve_key(key, descriptor) when is_atom(key),
    do: resolve_name(Atom.to_string(key), descriptor)

  defp resolve_key(key, descriptor) when is_binary(key), do: resolve_name(key, descriptor)
  defp resolve_key(_key, _descriptor), do: nil

  defp resolve_name(name, descriptor) do
    cond do
      Map.has_key?(descriptor.fields, name) ->
        name

      true ->
        # Generated descriptors are keyed by protoJSON lowerCamelCase; the
        # IR contains no field whose jsonName differs from the generic
        # snake_case conversion, so this fallback is complete.
        camel = snake_to_camel(name)
        if Map.has_key?(descriptor.fields, camel), do: camel, else: nil
    end
  end

  # Unknown fields pass through for forward compatibility. Atom keys are
  # Elixir-convention snake_case, so the generic snake_case conversion is the
  # best-effort wire name; binary keys are kept verbatim.
  defp unknown_key(key) when is_atom(key), do: key |> Atom.to_string() |> snake_to_camel()
  defp unknown_key(key) when is_binary(key), do: key
  defp unknown_key(key), do: inspect(key)

  # {kind, cardinality, type_name, _oneof_index, map_entry?}
  defp normalize_value(value, {:message, :repeated, type, _, true}, _field, _parent, strict?) do
    normalize_map_field(value, type, strict?)
  end

  defp normalize_value(value, {_kind, :repeated, type, _, false} = spec, field, parent, strict?) do
    if is_list(value) do
      Enum.reduce_while(value, {:ok, []}, fn item, {:ok, acc} ->
        case normalize_scalar(
               item,
               put_cardinality(spec, :optional),
               field,
               parent,
               strict?,
               type
             ) do
          {:ok, normalized} -> {:cont, {:ok, [normalized | acc]}}
          {:error, _} = error -> {:halt, error}
        end
      end)
      |> case do
        {:ok, items} -> {:ok, Enum.reverse(items)}
        error -> error
      end
    else
      {:error, "field #{field} of #{parent} must be a list"}
    end
  end

  defp normalize_value(value, spec, field, parent, strict?) do
    normalize_scalar(value, spec, field, parent, strict?, elem(spec, 2))
  end

  defp put_cardinality({kind, _card, type, oneof, map_entry}, card),
    do: {kind, card, type, oneof, map_entry}

  defp normalize_scalar(value, {:int64, _, _, _, _}, field, parent, strict?, _type) do
    normalize_int64(value, field, parent, strict?)
  end

  defp normalize_scalar(value, {:uint64, _, _, _, _}, field, parent, strict?, _type) do
    normalize_int64(value, field, parent, strict?)
  end

  defp normalize_scalar(value, {:int32, _, _, _, _}, field, parent, _strict?, _type) do
    if is_integer(value),
      do: {:ok, value},
      else: {:error, "field #{field} of #{parent} must be an integer"}
  end

  defp normalize_scalar(value, {:uint32, _, _, _, _}, field, parent, _strict?, _type) do
    if is_integer(value),
      do: {:ok, value},
      else: {:error, "field #{field} of #{parent} must be an integer"}
  end

  defp normalize_scalar(value, {:double, _, _, _, _}, field, parent, _strict?, _type) do
    if is_number(value),
      do: {:ok, value},
      else: {:error, "field #{field} of #{parent} must be a number"}
  end

  defp normalize_scalar(value, {:float, _, _, _, _}, field, parent, _strict?, _type) do
    if is_number(value),
      do: {:ok, value},
      else: {:error, "field #{field} of #{parent} must be a number"}
  end

  defp normalize_scalar(value, {:bool, _, _, _, _}, field, parent, _strict?, _type) do
    if is_boolean(value),
      do: {:ok, value},
      else: {:error, "field #{field} of #{parent} must be a boolean"}
  end

  defp normalize_scalar(value, {:string, _, _, _, _}, field, parent, _strict?, _type) do
    if is_binary(value),
      do: {:ok, value},
      else: {:error, "field #{field} of #{parent} must be a string"}
  end

  defp normalize_scalar(value, {:bytes, _, _, _, _}, field, parent, _strict?, _type) do
    cond do
      is_binary(value) and base64?(value) -> {:ok, value}
      is_binary(value) -> {:ok, Base.encode64(value)}
      true -> {:error, "field #{field} of #{parent} must be a binary or base64 string"}
    end
  end

  defp normalize_scalar(value, {:enum, _, _, _, _} = _spec, field, parent, strict?, type) do
    normalize_enum(value, field, parent, strict?, type)
  end

  defp normalize_scalar(value, {:message, _, _, _, _}, field, parent, strict?, type) do
    normalize_message_value(value, field, parent, strict?, type)
  end

  defp normalize_scalar(_value, {kind, _, _, _, _}, field, parent, _strict?, _type) do
    {:error, "unsupported kind #{kind} for field #{field} of #{parent}"}
  end

  defp normalize_int64(value, _field, _parent, _strict?) when is_integer(value) do
    {:ok, Integer.to_string(value)}
  end

  defp normalize_int64(value, field, parent, strict?) when is_binary(value) do
    if strict? and not Regex.match?(~r/^-?\d+$/, value) do
      {:error, "field #{field} of #{parent} must be an int64 decimal string"}
    else
      {:ok, value}
    end
  end

  defp normalize_int64(value, field, parent, _strict?) do
    {:error,
     "field #{field} of #{parent} must be an integer or decimal string, got #{inspect(value)}"}
  end

  defp base64?(value) do
    case Base.decode64(value, ignore: :whitespace) do
      {:ok, _} ->
        true

      :error ->
        rem(byte_size(value), 4) == 0 and Regex.match?(~r/\A[A-Za-z0-9+\/]*={0,2}\z/, value)
    end
  end

  defp normalize_enum(value, _field, _parent, _strict?, _type) when is_atom(value) do
    {:ok, Atom.to_string(value)}
  end

  defp normalize_enum(value, _field, _parent, _strict?, _type) when is_integer(value) do
    {:ok, value}
  end

  defp normalize_enum(value, field, parent, strict?, type) when is_binary(value) do
    if strict? do
      case Tokuly.Descriptors.enum_values(type) do
        nil ->
          {:ok, value}

        values ->
          if Map.has_key?(values, value) do
            {:ok, value}
          else
            {:error, "field #{field} of #{parent} has unknown enum value #{inspect(value)}"}
          end
      end
    else
      {:ok, value}
    end
  end

  defp normalize_enum(value, field, parent, _strict?, _type) do
    {:error, "field #{field} of #{parent} must be an enum name or number, got #{inspect(value)}"}
  end

  defp normalize_message_value(%DateTime{} = value, _field, _parent, _strict?, @timestamp) do
    {:ok, DateTime.to_iso8601(value)}
  end

  defp normalize_message_value(%NaiveDateTime{} = value, _field, _parent, _strict?, @timestamp) do
    {:ok, NaiveDateTime.to_iso8601(value) <> "Z"}
  end

  defp normalize_message_value(%Date{} = value, _field, _parent, _strict?, @timestamp) do
    {:ok, Date.to_iso8601(value) <> "T00:00:00Z"}
  end

  defp normalize_message_value(value, field, parent, strict?, @timestamp) when is_binary(value) do
    if strict? do
      case DateTime.from_iso8601(value) do
        {:ok, _dt, _offset} -> {:ok, value}
        {:error, _} -> {:error, "field #{field} of #{parent} must be an RFC 3339 timestamp"}
      end
    else
      {:ok, value}
    end
  end

  defp normalize_message_value(value, _field, _parent, _strict?, type)
       when type in [@struct, @value] do
    {:ok, value}
  end

  defp normalize_message_value(value, _field, _parent, _strict?, nil) do
    {:ok, value}
  end

  defp normalize_message_value(value, field, parent, strict?, type) when is_map(value) do
    case Tokuly.Descriptors.message(type) do
      nil -> {:ok, stringify_keys(value)}
      _ -> process_map(value, type, strict?)
    end
    |> case do
      {:ok, _} = ok -> ok
      {:error, reason} -> {:error, "field #{field} of #{parent}: #{reason}"}
    end
  end

  defp normalize_message_value(value, field, parent, _strict?, _type) do
    {:error, "field #{field} of #{parent} must be a map, got #{inspect(value)}"}
  end

  defp normalize_map_field(value, entry_type, strict?) when is_map(value) do
    value_field = entry_value_spec(entry_type)

    Enum.reduce_while(value, {:ok, %{}}, fn {key, item}, {:ok, acc} ->
      case normalize_map_entry_value(item, value_field, strict?) do
        {:ok, normalized} -> {:cont, {:ok, Map.put(acc, to_string(key), normalized)}}
        {:error, _} = error -> {:halt, error}
      end
    end)
  end

  defp normalize_map_field(value, _entry_type, _strict?) do
    {:error, "map field must be a map, got #{inspect(value)}"}
  end

  defp entry_value_spec(entry_type) do
    case Tokuly.Descriptors.message(entry_type) do
      %{fields: %{"value" => spec}} -> spec
      _ -> nil
    end
  end

  defp normalize_map_entry_value(item, nil, _strict?), do: {:ok, item}

  defp normalize_map_entry_value(item, {_kind, _card, _type, _oneof, _map_entry} = spec, strict?) do
    case normalize_scalar(
           item,
           put_cardinality(spec, :optional),
           "value",
           "map entry",
           strict?,
           elem(spec, 2)
         ) do
      {:ok, _} = ok -> ok
      {:error, reason} -> {:error, "map value: #{reason}"}
    end
  end

  defp check_oneofs(pairs, descriptor, full_name) do
    present = pairs |> Enum.map(&elem(&1, 0)) |> MapSet.new()

    groups =
      descriptor.fields
      |> Enum.filter(fn {_json_name, {_kind, _card, _type, oneof, _map_entry}} ->
        not is_nil(oneof)
      end)
      |> Enum.group_by(fn {_json_name, {_kind, _card, _type, oneof, _map_entry}} -> oneof end)

    Enum.reduce_while(groups, :ok, fn {index, members}, :ok ->
      oneof_name = Enum.at(descriptor.oneofs, index)

      if is_binary(oneof_name) and not String.starts_with?(oneof_name, "_") do
        set =
          members
          |> Enum.map(&elem(&1, 0))
          |> Enum.filter(&MapSet.member?(present, &1))

        if length(set) > 1 do
          {:halt,
           {:error,
            "fields #{Enum.join(set, ", ")} of #{full_name} conflict: oneof #{oneof_name} allows only one"}}
        else
          {:cont, :ok}
        end
      else
        {:cont, :ok}
      end
    end)
  end

  defp stringify_keys(map) do
    Map.new(map, fn
      {key, value} when is_atom(key) -> {Atom.to_string(key), value}
      {key, value} -> {key, value}
    end)
  end

  @doc """
  Converts a `snake_case` name to lowerCamelCase (fallback key mapping when
  no descriptor entry matches).
  """
  @spec snake_to_camel(String.t()) :: String.t()
  def snake_to_camel(name) when is_binary(name) do
    case String.split(name, "_") do
      [first | rest] -> first <> Enum.map_join(rest, "", &capitalize_part/1)
      [] -> name
    end
  end

  defp capitalize_part(""), do: ""

  defp capitalize_part(<<first::utf8, rest::binary>>) do
    String.upcase(<<first::utf8>>) <> rest
  end
end

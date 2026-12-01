"""protoJSON payload model: coercion, validation and well-known-type helpers.

Request/response bodies are plain `AbstractDict`s with protoJSON (lowerCamelCase)
keys — the Tier-2 dynamic message model. This module coerces idiomatic Julia
values into wire form and validates them against the descriptor-derived
`ir_compact.json` index (generated from `sdk/ir/api.json`, never from `.proto`
text):

- `int64`/`uint64` accept `Integer` (sent as protoJSON strings) or `String`
- `bytes` accept `Vector{UInt8}` (sent as base64) or `String`
- `google.protobuf.Timestamp` accepts `Dates.DateTime` (sent as RFC 3339) or `String`
- `enum` accepts `Symbol`/`String` (validated when the enum is known) or `Integer`
- `repeated` must be a vector; `message` must be a dict (recursed into)
- real `oneof` groups enforce at-most-one member (synthetic `_x` proto3-optional
  oneofs are ignored, exactly like protobuf semantics)
"""

using Base64: base64encode, base64decode
using Dates: DateTime, format, DateFormat
using JSON3: JSON3

const IR_INDEX_PATH = joinpath(@__DIR__, "ir_compact.json")

const _IR_INDEX = Ref{Any}(nothing)

"""Load (once) the descriptor-derived message/enum index."""
function ir_index()
    idx = _IR_INDEX[]
    idx === nothing || return idx
    open(IR_INDEX_PATH, "r") do io
        idx = JSON3.read(io, Dict{String,Any})
    end
    _IR_INDEX[] = idx
    return idx
end

"""Descriptor SHA-256 shared with `sdk/ir` and `sdk/catalog`."""
function descriptor_sha()::String
    return String(ir_index()["descriptorSha256"])
end

function _message_entry(type_name::AbstractString)::Union{Dict{String,Any},Nothing}
    messages = ir_index()["messages"]::Dict{String,Any}
    entry = get(messages, String(type_name), nothing)
    entry === nothing && return nothing
    return entry isa Dict{String,Any} ? entry : Dict{String,Any}(entry)
end

function _field_map(entry::Dict{String,Any})::Dict{String,Vector{Any}}
    fields = entry["fields"]::Vector{Any}
    return Dict{String,Vector{Any}}(String(f[1]) => Vector{Any}(f) for f in fields)
end

"""Real (non-synthetic) oneof names for a message entry."""
function _real_oneofs(entry::Dict{String,Any})::Vector{String}
    oneofs = get(entry, "oneofs", Any[])
    return [String(o) for o in oneofs if !startswith(String(o), "_")]
end

"""Coerce idiomatic Julia values to protoJSON wire form (recursive).

Defined in the descriptor context of `type_name` ("" for "no schema").
Throws [`ProtoValidationError`](@ref) on structural mismatches.
"""
function coerce_body(type_name::AbstractString,
                     body::AbstractDict)::Dict{String,Any}
    body isa AbstractDict ||
        throw(ProtoValidationError("message body must be a dict, got $(typeof(body))",
                                   String(type_name), ""))
    entry = _message_entry(type_name)
    entry === nothing && return _coerce_untyped(body)
    fmap = _field_map(entry)
    out = Dict{String,Any}()
    for (k, v) in body
        key = String(k)
        spec = get(fmap, key, nothing)
        if spec === nothing
            out[key] = _coerce_untyped_value(v)
            continue
        end
        (_, kind, cardinality, ref_type, _) = spec
        out[key] = _coerce_value(String(type_name), key, String(kind),
                                 String(cardinality), String(ref_type), v)
    end
    return out
end

function _coerce_untyped(body::AbstractDict)::Dict{String,Any}
    out = Dict{String,Any}()
    for (k, v) in body
        out[String(k)] = _coerce_untyped_value(v)
    end
    return out
end

function _coerce_untyped_value(v::Any)::Any
    v isa AbstractDict && return _coerce_untyped(v)
    v isa AbstractVector && !(v isa Vector{UInt8}) &&
        return Any[_coerce_untyped_value(x) for x in v]
    v isa Symbol && return String(v)
    v isa DateTime && return format_timestamp(v)
    v isa Vector{UInt8} && return base64encode(v)
    return v
end

function _coerce_value(msg::String, field::String, kind::String,
                       cardinality::String, ref_type::String, v::Any)::Any
    if cardinality == "repeated"
        (v isa AbstractVector && !(v isa AbstractString)) || throw(
            ProtoValidationError("repeated field must be a vector, got $(typeof(v))",
                                 msg, field))
        return Any[_coerce_singular(msg, field, kind, ref_type, x) for x in v]
    end
    return _coerce_singular(msg, field, kind, ref_type, v)
end

function _coerce_singular(msg::String, field::String, kind::String,
                          ref_type::String, v::Any)::Any
    kind == "string" && return _expect_string(msg, field, v)
    kind == "bool" && return _expect_bool(msg, field, v)
    (kind == "int32" || kind == "uint32" || kind == "double" ||
     kind == "float") && return _expect_number(msg, field, kind, v)
    (kind == "int64" || kind == "uint64") && return _expect_int64(msg, field, v)
    kind == "bytes" && return _expect_bytes(msg, field, v)
    kind == "enum" && return _expect_enum(msg, field, ref_type, v)
    kind == "message" && return _expect_message(msg, field, ref_type, v)
    return v
end

function _expect_string(msg, field, v)::String
    v isa AbstractString && return String(v)
    v isa Symbol && return String(v)
    throw(ProtoValidationError("expected string, got $(typeof(v))", msg, String(field)))
end

function _expect_bool(msg, field, v)::Bool
    v isa Bool && return v
    throw(ProtoValidationError("expected bool, got $(typeof(v))", msg, String(field)))
end

function _expect_number(msg, field, kind, v)::Any
    v isa Bool && throw(ProtoValidationError("expected $kind, got Bool",
                                             msg, String(field)))
    v isa Number && return v
    v isa AbstractString && return String(v)
    throw(ProtoValidationError("expected $kind, got $(typeof(v))", msg, String(field)))
end

function _expect_int64(msg, field, v)::String
    v isa Bool && throw(ProtoValidationError("expected int64, got Bool",
                                             msg, String(field)))
    v isa Integer && return string(v)
    v isa AbstractString && return String(v)
    throw(ProtoValidationError("expected int64 (string or integer), got $(typeof(v))",
                               msg, String(field)))
end

function _expect_bytes(msg, field, v)::String
    v isa Vector{UInt8} && return base64encode(v)
    if v isa AbstractString
        try
            base64decode(String(v))
        catch
            throw(ProtoValidationError("invalid base64 for bytes field",
                                       msg, String(field)))
        end
        return String(v)
    end
    throw(ProtoValidationError("expected bytes (base64 string or Vector{UInt8}), "
                               * "got $(typeof(v))", msg, String(field)))
end

function _expect_enum(msg, field, ref_type, v)::Any
    v isa Symbol && (v = String(v))
    if v isa AbstractString
        _check_enum_value(msg, String(field), ref_type, String(v))
        return String(v)
    end
    v isa Bool && throw(ProtoValidationError("expected enum, got Bool",
                                             msg, String(field)))
    v isa Integer && return v
    throw(ProtoValidationError("expected enum (name or number), got $(typeof(v))",
                               msg, String(field)))
end

function _check_enum_value(msg, field, ref_type, value::String)
    enums = ir_index()["enums"]::Dict{String,Any}
    enum_entry = get(enums, ref_type, nothing)
    enum_entry === nothing && return nothing
    haskey(enum_entry, value) && return nothing
    valid = sort!(collect(keys(enum_entry)))
    throw(ProtoValidationError("unknown enum value \"$value\"; valid: "
                               * join(valid, ", "), msg, field))
end

function _expect_message(msg, field, ref_type, v)::Any
    if ref_type == "google.protobuf.Timestamp"
        v isa DateTime && return format_timestamp(v)
        if v isa AbstractString
            parse_timestamp(String(v))  # validates shape
            return String(v)
        end
        throw(ProtoValidationError("expected Timestamp (RFC 3339 string or "
                                   * "DateTime), got $(typeof(v))", msg, String(field)))
    end
    v isa AbstractDict || throw(
        ProtoValidationError("expected message object, got $(typeof(v))",
                             msg, String(field)))
    return coerce_body(ref_type, v)
end

"""Validate a coerced body against the descriptor index.

Structural mismatches always throw [`ProtoValidationError`](@ref).
Unknown fields throw only when `strict=true`; otherwise they pass through
(forward compatibility), with a lowerCamelCase hint when the key looks like a
snake_case misspelling of a known field.
"""
function validate_body(type_name::AbstractString, body::AbstractDict;
                       strict::Bool=false)::Dict{String,Any}
    coerced = coerce_body(type_name, body)
    entry = _message_entry(type_name)
    entry === nothing && return coerced
    fmap = _field_map(entry)
    oneofs = get(entry, "oneofs", Any[])
    seen_oneof = Dict{String,String}()
    for (k, _) in coerced
        spec = get(fmap, k, nothing)
        if spec === nothing
            strict || continue
            hint = _naming_hint(k, keys(fmap))
            throw(ProtoValidationError("unknown field \"$k\"$hint", String(type_name), k))
        end
        idx = Int(spec[5])
        if idx >= 0 && idx < length(oneofs)
            oname = String(oneofs[idx + 1])
            startswith(oname, "_") && continue  # synthetic proto3-optional
            if haskey(seen_oneof, oname)
                throw(ProtoValidationError(
                    "oneof \"$oname\" sets both \"$(seen_oneof[oname])\" and \"$k\"",
                    String(type_name), k))
            end
            seen_oneof[oname] = k
        end
    end
    return coerced
end

function _naming_hint(key::AbstractString, known)::String
    camel = replace(String(key), r"_([a-z])" => s -> uppercase(s[2:end]))
    camel in known && return " (did you mean \"$camel\"?)"
    return ""
end

"""Format a `DateTime` as an RFC 3339 UTC timestamp (`...Z`)."""
function format_timestamp(dt::DateTime)::String
    return format(dt, DateFormat("yyyy-mm-dd\\THH:MM:SS.sss\\Z"))
end

"""Parse an RFC 3339 timestamp string into a `DateTime` (UTC)."""
function parse_timestamp(s::AbstractString)::DateTime
    t = String(s)
    t = replace(t, r"([+-]\d\d):?(\d\d)$" => "")  # drop numeric offset
    t = endswith(t, "Z") ? t[1:end-1] : t
    for fmt in (DateFormat("yyyy-mm-dd\\THH:MM:SS.sss"),
                DateFormat("yyyy-mm-dd\\THH:MM:SS"),
                DateFormat("yyyy-mm-dd HH:MM:SS"))
        try
            return DateTime(t, fmt)
        catch
            nothing
        end
    end
    throw(ProtoValidationError("invalid RFC 3339 timestamp \"$s\"",
                               "google.protobuf.Timestamp", "value"))
end

"""Read a protoJSON `int64`/`uint64` (string or number) as `Int64`."""
function as_int64(v::Any)::Int64
    v isa Integer && return Int64(v)
    v isa AbstractString && return parse(Int64, String(v))
    throw(ArgumentError("cannot convert $(typeof(v)) to Int64"))
end

"""Read protoJSON `bytes` (base64 string) as `Vector{UInt8}`."""
function as_bytes(v::Any)::Vector{UInt8}
    v isa Vector{UInt8} && return v
    v isa AbstractString && return base64decode(String(v))
    throw(ArgumentError("cannot convert $(typeof(v)) to bytes"))
end

"""Read a protoJSON Timestamp (RFC 3339 string) as `DateTime`."""
function as_time(v::Any)::DateTime
    v isa DateTime && return v
    v isa AbstractString && return parse_timestamp(v)
    throw(ArgumentError("cannot convert $(typeof(v)) to DateTime"))
end

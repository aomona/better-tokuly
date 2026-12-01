"""Connect / gateway error types.

Every transport failure surfaces as a Julia exception that keeps the full
wire context: HTTP status, Connect `code`/`message`/`details`, response
metadata and the `x-tokuly-error` machine-readable reason.
"""

"""Structured Connect JSON error (`code`/`message`/`details` + metadata)."""
struct ConnectError <: Exception
    code::String
    """snake_case Connect code, e.g. `"resource_exhausted"` / `"not_found"`."""
    message::String
    http_status::Int
    details::Vector{Any}
    """Decoded `details` payloads (each a `Dict` with `type`/`value`)."""
    reason::Union{String,Nothing}
    """Value of the `x-tokuly-error` response header, when present."""
    metadata::Dict{String,String}
    """Lower-cased response headers (minus framing headers)."""
    raw_body::Union{String,Nothing}
end

function ConnectError(code::AbstractString, message::AbstractString,
                      http_status::Integer;
                      details::Vector{Any}=Any[],
                      reason::Union{AbstractString,Nothing}=nothing,
                      metadata::Dict{String,String}=Dict{String,String}(),
                      raw_body::Union{AbstractString,Nothing}=nothing)
    return ConnectError(
        String(code), String(message), Int(http_status), details,
        reason === nothing ? nothing : String(reason),
        metadata,
        raw_body === nothing ? nothing : String(raw_body),
    )
end

"""Non-JSON gateway/proxy failure (Connect envelope never arrived)."""
struct GatewayError <: Exception
    http_status::Int
    message::String
    raw_body::String
    headers::Dict{String,String}
end

"""Local request validation failure (descriptor-driven, before any I/O)."""
struct ProtoValidationError <: Exception
    message::String
    message_type::String
    field::String
end

function Base.showerror(io::IO, e::ConnectError)
    reason = e.reason === nothing ? "" : " ($(e.reason))"
    print(io, "ConnectError($(e.code)): $(e.message)$(reason) [http=$(e.http_status)]")
end

function Base.showerror(io::IO, e::GatewayError)
    print(io, "GatewayError: HTTP $(e.http_status): $(e.message)")
end

function Base.showerror(io::IO, e::ProtoValidationError)
    print(io, "ProtoValidationError($(e.message_type).$(e.field)): $(e.message)")
end

"""Map an HTTP status to the conventional Connect code when no JSON body exists."""
function code_for_status(status::Integer)::String
    status == 400 && return "invalid_argument"
    status == 401 && return "unauthenticated"
    status == 403 && return "permission_denied"
    status == 404 && return "not_found"
    status == 409 && return "already_exists"
    status == 429 && return "resource_exhausted"
    status == 499 && return "cancelled"
    status == 501 && return "unimplemented"
    status == 503 && return "unavailable"
    status == 504 && return "deadline_exceeded"
    status >= 500 && return "internal"
    return "unknown"
end

"""Connect JSON transport: unary calls and incremental server streaming.

Unary RPCs use plain JSON (`content-type: application/json`); server-streaming
RPCs use Connect envelope framing (`application/connect+json`): each frame is a
1-byte flag (`0x00` data, `0x02` end-stream) followed by a big-endian UInt32
length and the JSON payload. Frames are decoded incrementally — messages are
yielded before the stream completes, never buffered to the end.
"""

using HTTP: HTTP
using JSON3: JSON3

const CONNECT_JSON = "application/json"
const CONNECT_STREAM_JSON = "application/connect+json"

"""Default HTTP backend over HTTP.jl (injectable via `TokulyClient(http_fn=...)`)."""
function default_http(method::AbstractString, url::AbstractString,
                      headers::Dict{String,String}, body::Vector{UInt8};
                      timeout::Real=DEFAULT_TIMEOUT)
    resp = HTTP.request(String(method), String(url),
                        [(k => v) for (k, v) in headers], body;
                        status_exception=false,
                        connect_timeout=Int(ceil(timeout)),
                        request_timeout=Int(ceil(timeout)))
    out_headers = Dict{String,String}()
    for (k, v) in resp.headers
        lk = lowercase(String(k))
        out_headers[lk] = haskey(out_headers, lk) ?
            out_headers[lk] * "," * String(v) : String(v)
    end
    return (status=resp.status, headers=out_headers, body=resp.body)
end

function _header(headers::Dict{String,String}, name::AbstractString)::Union{String,Nothing}
    return get(headers, lowercase(String(name)), nothing)
end

"""Build a `ConnectError`/`GatewayError` from a non-200 response."""
function parse_error_response(status::Integer, headers::Dict{String,String},
                              raw::Vector{UInt8})::Exception
    text = String(copy(raw))
    reason = _header(headers, "x-tokuly-error")
    ctype = _header(headers, "content-type")
    if ctype !== nothing && occursin("json", lowercase(ctype)) && !isempty(strip(text))
        parsed = try
            JSON3.read(text, Dict{String,Any})
        catch
            nothing
        end
        if parsed isa Dict{String,Any} && haskey(parsed, "code")
            details = Any[]
            if haskey(parsed, "details") && parsed["details"] isa AbstractVector
                for d in parsed["details"]
                    push!(details, d isa AbstractDict ?
                        Dict{String,Any}(String(k) => v for (k, v) in d) : d)
                end
            end
            return ConnectError(
                string(get(parsed, "code", "unknown")),
                string(get(parsed, "message", "")),
                Int(status); details=details, reason=reason,
                metadata=copy(headers), raw_body=text)
        end
    end
    return GatewayError(Int(status),
                        "non-Connect error response (HTTP $status)",
                        text, copy(headers))
end

# ---------------------------------------------------------------- envelopes

"""Encode one Connect envelope frame."""
function encode_frame(payload::Vector{UInt8}, end_stream::Bool=false)::Vector{UInt8}
    out = Vector{UInt8}(undef, 5 + length(payload))
    out[1] = end_stream ? 0x02 : 0x00
    n = UInt32(length(payload))
    out[2] = UInt8((n >> 24) & 0xff)
    out[3] = UInt8((n >> 16) & 0xff)
    out[4] = UInt8((n >> 8) & 0xff)
    out[5] = UInt8(n & 0xff)
    copyto!(out, 6, payload, 1, length(payload))
    return out
end

"""Incremental Connect envelope parser: feed arbitrary chunks, drain frames."""
mutable struct FrameParser
    buf::Vector{UInt8}
end
FrameParser() = FrameParser(UInt8[])

"""Feed bytes; returns complete `(end_stream, payload)` frames in order."""
function feed!(p::FrameParser, chunk::AbstractVector{UInt8})
    append!(p.buf, chunk)
    frames = Tuple{Bool,Vector{UInt8}}[]
    while length(p.buf) >= 5
        is_end = p.buf[1] == 0x02
        (p.buf[1] == 0x00 || is_end) ||
            throw(GatewayError(200, "unsupported Connect frame flag $(p.buf[1])", "", Dict{String,String}()))
        n = (UInt32(p.buf[2]) << 24) | (UInt32(p.buf[3]) << 16) |
            (UInt32(p.buf[4]) << 8) | UInt32(p.buf[5])
        length(p.buf) >= 5 + n || break
        payload = copy(p.buf[6:5+n])
        deleteat!(p.buf, 1:5+n)
        push!(frames, (is_end, payload))
    end
    return frames
end

# ------------------------------------------------------------------- streams

"""Lazily-decoded server-streaming response.

Iterate it (`for msg in stream`) or `collect(stream)`. Messages arrive
incrementally; a terminal Connect error is thrown from the iteration once
previously received messages have been yielded.
"""
struct TokulyStream
    channel::Channel{Any}
    terminal::Base.RefValue{Union{Nothing,Exception}}
    task::Task
end

function Base.iterate(s::TokulyStream, ::Nothing=nothing)
    for item in s.channel
        return (item, nothing)
    end
    err = s.terminal[]
    err !== nothing && throw(err)
    return nothing
end
Base.IteratorSize(::Type{TokulyStream}) = Base.SizeUnknown()
Base.eltype(::Type{TokulyStream}) = Dict{String,Any}

function _pump_stream!(channel::Channel{Any},
                       terminal::Base.RefValue{Union{Nothing,Exception}},
                       body::Vector{UInt8})
    try
        for (is_end, payload) in feed!(FrameParser(), body)
            text = String(copy(payload))
            if is_end
                if !isempty(strip(text))
                    parsed = JSON3.read(text, Dict{String,Any})
                    if parsed isa Dict{String,Any} && haskey(parsed, "error") &&
                       parsed["error"] !== nothing
                        err = parsed["error"]
                        terminal[] = ConnectError(
                            string(get(err, "code", "unknown")),
                            string(get(err, "message", "")), 200;
                            details=Any[], reason=nothing,
                            metadata=Dict{String,String}(), raw_body=text)
                    end
                end
            else
                put!(channel, Dict{String,Any}(JSON3.read(text, Dict{String,Any})))
            end
        end
    catch e
        terminal[] === nothing && (terminal[] = e)
    finally
        close(channel)
    end
    return nothing
end

function _pump_stream_live!(channel::Channel{Any},
                            terminal::Base.RefValue{Union{Nothing,Exception}},
                            stream::HTTP.Stream)
    parser = FrameParser()
    try
        while !eof(stream)
            chunk = readavailable(stream)
            isempty(chunk) && (sleep(0.005); continue)
            for (is_end, payload) in feed!(parser, chunk)
                text = String(copy(payload))
                if is_end
                    if !isempty(strip(text))
                        parsed = JSON3.read(text, Dict{String,Any})
                        if parsed isa Dict{String,Any} && haskey(parsed, "error") &&
                           parsed["error"] !== nothing
                            err = parsed["error"]
                            terminal[] = ConnectError(
                                string(get(err, "code", "unknown")),
                                string(get(err, "message", "")), 200;
                                details=Any[], reason=nothing,
                                metadata=Dict{String,String}(), raw_body=text)
                        end
                    end
                else
                    put!(channel, Dict{String,Any}(JSON3.read(text, Dict{String,Any})))
                end
            end
        end
        if !isempty(parser.buf)
            terminal[] = GatewayError(200, "truncated Connect stream frame", "",
                                      Dict{String,String}())
        end
    catch e
        terminal[] === nothing && (terminal[] = e)
    finally
        close(channel)
    end
    return nothing
end

"""Decode one buffered streaming body (used by tests and simple backends)."""
function decode_stream_body(body::Vector{UInt8})::TokulyStream
    channel = Channel{Any}(32)
    terminal = Ref{Union{Nothing,Exception}}(nothing)
    task = @async _pump_stream!(channel, terminal, body)
    return TokulyStream(channel, terminal, task)
end

# --------------------------------------------------------------------- calls

"""Look up RPC metadata; defined over the generated `Services` registry."""
function rpc_meta(service::AbstractString,
                  method::AbstractString)::Dict{String,Any}
    index = RPC_INDEX
    haskey(index, String(service)) ||
        throw(ArgumentError("unknown service \"$(service)\""))
    methods = index[String(service)]
    haskey(methods, String(method)) ||
        throw(ArgumentError("unknown method \"$(service)/$(method)\""))
    return methods[String(method)]
end

"""Call a unary RPC; returns the decoded protoJSON response `Dict`."""
function unary_call(client::TokulyClient, service::AbstractString,
                    method::AbstractString, body::AbstractDict=Dict{String,Any}();
                    strict::Bool=client.strict_validation,
                    timeout::Real=client.timeout)::Dict{String,Any}
    meta = rpc_meta(service, method)
    meta["kind"] == "unary" ||
        throw(ArgumentError("$(service)/$(method) is server-streaming; use stream_call"))
    coerced = validate_body(String(meta["requestType"]), body; strict=strict)
    url = client.base_url * String(meta["path"])
    headers = request_headers(client, CONNECT_JSON)
    payload = Vector{UInt8}(JSON3.write(coerced))
    resp = client.http_fn("POST", url, headers, payload; timeout=Float64(timeout))
    if resp.status == 200
        try
            return Dict{String,Any}(JSON3.read(String(copy(resp.body)), Dict{String,Any}))
        catch e
            throw(GatewayError(resp.status, "invalid JSON in success response: $(e)",
                               String(copy(resp.body)), copy(resp.headers)))
        end
    end
    throw(parse_error_response(resp.status, copy(resp.headers), copy(resp.body)))
end

"""Call a server-streaming RPC; returns a [`TokulyStream`](@ref)."""
function stream_call(client::TokulyClient, service::AbstractString,
                     method::AbstractString, body::AbstractDict=Dict{String,Any}();
                     strict::Bool=client.strict_validation,
                     timeout::Real=client.timeout)::TokulyStream
    meta = rpc_meta(service, method)
    meta["kind"] != "unary" ||
        throw(ArgumentError("$(service)/$(method) is unary; use unary_call"))
    coerced = validate_body(String(meta["requestType"]), body; strict=strict)
    url = client.base_url * String(meta["path"])
    headers = request_headers(client, CONNECT_STREAM_JSON)
    payload = encode_frame(Vector{UInt8}(JSON3.write(coerced)), false)
    if client.http_fn !== default_http
        # Injectable backends return the whole body; decode from the buffer.
        # (The default HTTP.jl backend below decodes incrementally instead.)
        resp = client.http_fn("POST", url, headers, payload; timeout=Float64(timeout))
        if resp.status != 200
            throw(parse_error_response(resp.status, copy(resp.headers), copy(resp.body)))
        end
        ctype = get(resp.headers, "content-type", "")
        occursin("connect+", lowercase(ctype)) || occursin("json", lowercase(ctype)) ||
            throw(GatewayError(resp.status, "unexpected streaming content-type \"$ctype\"",
                               String(copy(resp.body)), copy(resp.headers)))
        return decode_stream_body(copy(resp.body))
    end
    channel = Channel{Any}(32)
    terminal = Ref{Union{Nothing,Exception}}(nothing)
    http_headers = [(k => v) for (k, v) in headers]
    task = @async try
        HTTP.open("POST", url, http_headers;
                  connect_timeout=Int(ceil(timeout)),
                  request_timeout=Int(ceil(timeout))) do io
            write(io, payload)
            HTTP.closewrite(io)
            resp = HTTP.startread(io)
            status = resp.status
            if status != 200
                raw = readavailable(io)
                while !eof(io)
                    append!(raw, readavailable(io))
                end
                rheaders = Dict{String,String}(
                    lowercase(String(k)) => String(v) for (k, v) in resp.headers)
                terminal[] = parse_error_response(status, rheaders, raw)
                close(channel)
            else
                _pump_stream_live!(channel, terminal, io)
            end
        end
    catch e
        terminal[] === nothing && (terminal[] = e)
        isopen(channel) && close(channel)
    end
    return TokulyStream(channel, terminal, task)
end

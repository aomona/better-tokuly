"""In-process mock of `sdk/contract/cases.json` (no network, no credentials).

Speaks the same wire protocol the SDK uses: unary Connect JSON plus
Connect-enveloped server streaming (`application/connect+json`).
Also records every request for header/path/body assertions and exposes the
same debug surface as the reference mock (`/__contract/requests`, `/__contract/reset`).
"""
module ContractMock

using HTTP: HTTP
using JSON3: JSON3
using Sockets: Sockets
using ..Tokuly: encode_frame

export MockServer, start_mock, stop_mock, recorded_requests, reset_mock

mutable struct MockServer
    server::Any
    url::String
    requests::Vector{Dict{String,Any}}
end

function _lower_headers(req::HTTP.Request)::Dict{String,String}
    out = Dict{String,String}()
    for (k, v) in req.headers
        lk = lowercase(String(k))
        out[lk] = haskey(out, lk) ? out[lk] * "," * String(v) : String(v)
    end
    return out
end

function _frame_body(raw::Vector{UInt8})::Dict{String,Any}
    # Unwrap the single Connect data frame of a streaming request.
    length(raw) >= 5 || return Dict{String,Any}("_raw" => String(copy(raw)))
    n = (UInt32(raw[2]) << 24) | (UInt32(raw[3]) << 16) |
        (UInt32(raw[4]) << 8) | UInt32(raw[5])
    payload = raw[6:min(5 + n, length(raw))]
    try
        return Dict{String,Any}(JSON3.read(String(copy(payload)), Dict{String,Any}))
    catch
        return Dict{String,Any}("_raw" => String(copy(payload)))
    end
end

function _json_response(status::Int, value; extra_headers::Dict{String,String}=Dict{String,String}())
    headers = merge(Dict("content-type" => "application/json"), extra_headers)
    return HTTP.Response(status, collect(headers), Vector{UInt8}(JSON3.write(value)))
end

function _stream_response(messages::Vector; end_error::Union{Nothing,Dict{String,Any}}=nothing)
    body = UInt8[]
    for m in messages
        append!(body, encode_frame(Vector{UInt8}(JSON3.write(m)), false))
    end
    if end_error === nothing
        append!(body, encode_frame(Vector{UInt8}(JSON3.write(Dict("metadata" => Dict()))), true))
    else
        append!(body, encode_frame(Vector{UInt8}(JSON3.write(Dict("error" => end_error))), true))
    end
    return HTTP.Response(200, ["content-type" => "application/connect+json"], body)
end

function _read_raw(req::HTTP.Request)::Vector{UInt8}
    b = req.body
    b isa AbstractVector && return Vector{UInt8}(b)
    # HTTP.jl >= 1.10 wraps server-side bodies (e.g. BytesBody with `.data`).
    b isa HTTP.BytesBody && return copy(b.data)
    return UInt8[]
end

function _handler(server::MockServer)
    return function (req::HTTP.Request)
        target = String(req.target)
        path = split(target, "?")[1]
        headers = _lower_headers(req)

        if req.method == "GET" && path == "/__contract/requests"
            return _json_response(200, Dict("requests" => server.requests))
        end
        if req.method == "POST" && path == "/__contract/reset"
            empty!(server.requests)
            return _json_response(200, Dict())
        end

        raw = _read_raw(req)
        is_stream_req = get(headers, "content-type", "") == "application/connect+json"
        body = if isempty(raw)
            Dict{String,Any}()
        elseif is_stream_req
            _frame_body(raw)
        else
            try
                Dict{String,Any}(JSON3.read(String(copy(raw)), Dict{String,Any}))
            catch
                Dict{String,Any}("_raw" => String(copy(raw)))
            end
        end
        push!(server.requests, Dict{String,Any}(
            "method" => String(req.method), "path" => path,
            "headers" => headers, "body" => body,
            "streaming" => is_stream_req))

        # --- contract cases ------------------------------------------------
        if path == "/tokuly.identity.v1.AuthService/GetAuthCapabilities"
            return _json_response(200, Dict("capabilities" => Dict("passkeysAvailable" => true)))
        elseif path == "/tokuly.identity.v1.AuthService/SignIn"
            return _json_response(200, Dict("accessToken" => "access-token",
                                            "refreshToken" => "refresh-token",
                                            "mfaRequired" => false,
                                            "sessionId" => "session-1"))
        elseif path == "/tokuly.spaces.v1.SpaceService/UpdateSpace"
            return _json_response(200, Dict())
        elseif path == "/tokuly.social.v1.FollowService/UpdateFollowPrefs"
            return _json_response(200, Dict())
        elseif path == "/tokuly.stamp.v1.StampLibraryService/CutOutSubject"
            return _json_response(200, Dict())
        elseif path == "/tokuly.ask.v1.QuestionBoxService/BlockSender"
            return _json_response(200, Dict())
        elseif path == "/tokuly.identity.v1.AuthService/CheckHandle"
            if get(body, "handle", nothing) == "rate-limited"
                return _json_response(429,
                    Dict("code" => "resource_exhausted",
                         "message" => "too many handle checks",
                         "details" => [Dict("type" => "google.protobuf.StringValue",
                                             "value" => "RATE_LIMITED")]);
                    extra_headers=Dict("x-tokuly-error" => "RATE_LIMITED"))
            end
            return _json_response(404, Dict("code" => "not_found",
                                            "message" => "no contract case"))
        elseif path == "/tokuly.identity.v1.AuthService/VerifyEmail"
            if get(body, "token", nothing) == "gateway-error"
                return HTTP.Response(502, ["content-type" => "text/plain"],
                                     Vector{UInt8}("bad gateway"))
            end
            return _json_response(200, Dict())
        elseif path == "/tokuly.geo.v1.LocationService/WatchFriendLocations"
            return _stream_response([
                Dict("location" => Dict("userId" => "user-1")),
                Dict("location" => Dict("userId" => "user-2"))])
        elseif path == "/tokuly.geo.v1.LocationService/WatchLiveShare"
            return _stream_response(Dict{String,Any}[];
                end_error=Dict{String,Any}("code" => "permission_denied",
                                           "message" => "location sharing is disabled"))
        end
        return _json_response(404, Dict("code" => "not_found",
                                        "message" => "no contract case for $path"))
    end
end

"""Start the mock on 127.0.0.1 (ephemeral port scan from 18080)."""
function start_mock()::MockServer
    server = MockServer(nothing, "", Dict{String,Any}[])
    handler = _handler(server)
    last_err = nothing
    for port in 18080:18200
        try
            server.server = HTTP.serve!(handler, "127.0.0.1", port)
            server.url = "http://127.0.0.1:$port"
            return server
        catch e
            last_err = e
        end
    end
    error("could not bind mock server: $last_err")
end

function stop_mock(server::MockServer)
    try
        close(server.server)
    catch
    end
    return nothing
end

function recorded_requests(server::MockServer)::Vector{Any}
    resp = HTTP.get(server.url * "/__contract/requests")
    return JSON3.read(String(resp.body), Dict{String,Any})["requests"]
end

function reset_mock(server::MockServer)
    HTTP.post(server.url * "/__contract/reset")
    return nothing
end

end # module ContractMock

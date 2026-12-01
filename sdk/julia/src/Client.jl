"""Client configuration: endpoint, credentials, timeouts and headers."""

const DEFAULT_TIMEOUT = 30.0

"""Bearer token: a literal string or a zero-argument provider function."""
const AccessToken = Union{String,Function,Nothing}

function resolve_token(token::AccessToken)::Union{String,Nothing}
    token === nothing && return nothing
    token isa Function && return resolve_token(token())
    s = String(token)
    return isempty(s) ? nothing : s
end

"""Options accepted by [`TokulyClient`](@ref) (also passable as keywords)."""
struct TokulyClientOptions
    base_url::String
    access_token::AccessToken
    timeout::Float64
    client_platform::Union{String,Nothing}
    extra_headers::Dict{String,String}
end

function TokulyClientOptions(; base_url::AbstractString,
                             access_token::AccessToken=nothing,
                             timeout::Real=DEFAULT_TIMEOUT,
                             client_platform::Union{AbstractString,Nothing}=nothing,
                             extra_headers::AbstractDict=Dict{String,String}())
    isempty(base_url) && throw(ArgumentError("base_url is required"))
    return TokulyClientOptions(
        String(base_url), access_token, Float64(timeout),
        client_platform === nothing ? nothing : String(client_platform),
        Dict{String,String}(String(k) => String(v) for (k, v) in extra_headers),
    )
end

"""Entry point of the SDK: holds endpoint, auth and transport settings.

```julia
client = TokulyClient(base_url="https://api.tokuly.example", access_token="tok")
resp = Tokuly.call(client, "tokuly.identity.v1.AuthService", "CheckHandle",
                   Dict("handle" => "alice"))
```
"""
mutable struct TokulyClient
    base_url::String
    access_token::AccessToken
    timeout::Float64
    client_platform::Union{String,Nothing}
    extra_headers::Dict{String,String}
    strict_validation::Bool
    http_fn::Function
end

function TokulyClient(; base_url::AbstractString,
                      access_token::AccessToken=nothing,
                      timeout::Real=DEFAULT_TIMEOUT,
                      client_platform::Union{AbstractString,Nothing}=nothing,
                      extra_headers::AbstractDict=Dict{String,String}(),
                      strict_validation::Bool=false,
                      http_fn::Function=default_http)
    opts = TokulyClientOptions(; base_url=base_url, access_token=access_token,
                               timeout=timeout, client_platform=client_platform,
                               extra_headers=extra_headers)
    base = replace(opts.base_url, r"/+$" => "")
    return TokulyClient(base, opts.access_token, opts.timeout,
                        opts.client_platform, opts.extra_headers,
                        strict_validation, http_fn)
end

"""Build the per-request header set (auth, platform, Connect version)."""
function request_headers(client::TokulyClient,
                         content_type::AbstractString)::Dict{String,String}
    headers = Dict{String,String}(
        "content-type" => String(content_type),
        "accept" => String(content_type),
        "connect-protocol-version" => "1",
    )
    token = resolve_token(client.access_token)
    token !== nothing && (headers["authorization"] = "Bearer $token")
    client.client_platform !== nothing &&
        (headers["x-tokuly-client"] = client.client_platform)
    for (k, v) in client.extra_headers
        headers[lowercase(k)] = v
    end
    return headers
end

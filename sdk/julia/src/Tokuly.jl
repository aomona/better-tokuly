"""Tokuly SDK for Julia (Tier 2: generated dynamic SDK).

Idiomatic Connect-JSON client covering the full Tokuly API surface
(123 services / 1156 RPCs, descriptor `42e2621c…`). Bodies are protoJSON
`Dict`s with lowerCamelCase keys, validated against a descriptor-derived
index (`src/ir_compact.json`, generated from `sdk/ir/api.json`).

```julia
using Tokuly
client = TokulyClient(base_url="https://api.tokuly.example", access_token="tok")

# Generic call (any service/method):
resp = call(client, "tokuly.identity.v1.AuthService", "CheckHandle",
            Dict("handle" => "alice"))

# Per-service client with one function per RPC (generated):
using Tokuly.Services: IdentityV1_AuthService as Auth
resp = Auth.check_handle(client, Dict("handle" => "alice"))

# Server streaming returns a TokulyStream (iterate or collect):
using Tokuly.Services: GeoV1_LocationService as Locations
for msg in Locations.watch_friend_locations(client, Dict())
    println(msg)
end
```
"""
module Tokuly

include("Errors.jl")
include("Client.jl")
include("ProtoJSON.jl")
include("Transport.jl")
include("Generated.jl")

"""Fully-qualified names of all 123 services."""
const SERVICES = Services.SERVICE_NAMES

"""Descriptor SHA-256 this SDK was generated from (mirrors sdk/ir + sdk/catalog)."""
const DESCRIPTOR_SHA = descriptor_sha()

"""`service => method => metadata` registry over the generated catalog."""
const RPC_INDEX = Dict{String,Dict{String,Dict{String,Any}}}()

"""Number of RPCs covered (unary + server-streaming)."""
const RPC_COUNT = Ref{Int}(0)

"""Number of server-streaming RPCs."""
const STREAMING_RPC_COUNT = Ref{Int}(0)

function _build_index!()
    empty!(RPC_INDEX)
    total = 0
    streaming = 0
    for name in names(Services; all=true)
        name in (:Services, :eval, :include) && continue
        mod = getfield(Services, name)
        mod isa Module || continue
        isdefined(mod, :SERVICE_NAME) || continue
        svc = mod.SERVICE_NAME::String
        methods = mod.METHODS::Dict{String,Dict{String,Any}}
        RPC_INDEX[svc] = methods
        total += length(methods)
        streaming += count(m -> m["kind"] != "unary", values(methods))
    end
    RPC_COUNT[] = total
    STREAMING_RPC_COUNT[] = streaming
    return RPC_INDEX
end

_build_index!()

"""A service-bound client: `call(handle, method, body)`."""
struct ServiceHandle
    client::TokulyClient
    service::String
end

"""Bind a client to a fully-qualified service name."""
function service(client::TokulyClient, service_name::AbstractString)::ServiceHandle
    haskey(RPC_INDEX, String(service_name)) ||
        throw(ArgumentError("unknown service \"$(service_name)\""))
    return ServiceHandle(client, String(service_name))
end

"""Call any RPC by service/method name.

Unary RPCs return the decoded response `Dict`; server-streaming RPCs return a
[`TokulyStream`](@ref). `method` accepts the proto name (`"CheckHandle"`) or
its lowerCamelCase form (`"checkHandle"`) — never hand-written paths.
"""
function call(client::TokulyClient, service_name::AbstractString,
              method::AbstractString, body::AbstractDict=Dict{String,Any}();
              kwargs...)
    meta = rpc_meta(service_name, _resolve_method(service_name, method))
    if meta["kind"] == "unary"
        return unary_call(client, service_name, meta["method"], body; kwargs...)
    end
    return stream_call(client, service_name, meta["method"], body; kwargs...)
end

"""Call through a [`ServiceHandle`](@ref)."""
function call(handle::ServiceHandle, method::AbstractString,
              body::AbstractDict=Dict{String,Any}(); kwargs...)
    return call(handle.client, handle.service, method, body; kwargs...)
end

function _resolve_method(service_name::AbstractString, method::AbstractString)::String
    methods = RPC_INDEX[String(service_name)]
    haskey(methods, String(method)) && return String(method)
    for (name, meta) in methods
        meta["camelName"] == method && return name
    end
    throw(ArgumentError("unknown method \"$(service_name)/$(method)\""))
end

export TokulyClient, TokulyClientOptions, ServiceHandle, TokulyStream,
    ConnectError, GatewayError, ProtoValidationError,
    call, service, unary_call, stream_call,
    validate_body, coerce_body, rpc_meta,
    format_timestamp, parse_timestamp, as_int64, as_bytes, as_time,
    encode_frame, decode_stream_body,
    SERVICES, RPC_INDEX, RPC_COUNT, STREAMING_RPC_COUNT

end # module Tokuly

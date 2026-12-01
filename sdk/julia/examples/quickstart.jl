# Tokuly Julia SDK — quickstart (runs offline against the in-process mock).
#
#   julia --project=. examples/quickstart.jl
#
# Against a real endpoint instead, set TOKULY_BASE_URL (+ TOKULY_ACCESS_TOKEN):
#
#   TOKULY_BASE_URL=https://api.tokuly.example TOKULY_ACCESS_TOKEN=tok \
#       julia --project=. examples/quickstart.jl

push!(LOAD_PATH, joinpath(@__DIR__, "..", "src"))
using Tokuly
using Tokuly.Services: IdentityV1_AuthService as Auth,
                        GeoV1_LocationService as Locations

const USE_MOCK = isempty(get(ENV, "TOKULY_BASE_URL", ""))
if USE_MOCK
    include(joinpath(@__DIR__, "..", "test", "mock_server.jl"))
end

function build_client()
    base = get(ENV, "TOKULY_BASE_URL", "")
    if isempty(base)
        mock = Main.ContractMock.start_mock()
        @info "no TOKULY_BASE_URL set — using local contract mock" url=mock.url
        return TokulyClient(base_url=mock.url, access_token="contract-token",
                            client_platform="julia-quickstart"),
               mock
    end
    return TokulyClient(base_url=base,
                        access_token=get(ENV, "TOKULY_ACCESS_TOKEN", nothing),
                        client_platform="julia-quickstart"),
           nothing
end

function main()
    client, mock = build_client()
    try
        # 1. Unary call with an empty request message.
        caps = Auth.get_auth_capabilities(client, Dict{String,Any}())
        println("passkeys available: ", caps["capabilities"]["passkeysAvailable"])

        # 2. Typed-shape request (nested message, enum, lowerCamelCase keys).
        resp = Auth.sign_in(client, Dict{String,Any}(
            "identifier" => "alice",
            "password" => "secret",
            "client" => Dict{String,Any}("platform" => "PLATFORM_ANDROID",
                                         "deviceName" => "Pixel 10"),
            "addAccount" => false))
        println("signed in, session: ", resp["sessionId"])

        # 3. Errors are exceptions that keep code / message / reason.
        try
            Auth.check_handle(client, Dict{String,Any}("handle" => "rate-limited"))
        catch e
            e isa ConnectError ||
                rethrow()
            println("expected error: ", e.code, " / ", e.message,
                    " (reason: ", e.reason, ")")
        end

        # 4. Server streaming is incremental: messages arrive as they come.
        println("friend locations:")
        for msg in Locations.watch_friend_locations(client, Dict{String,Any}())
            println("  - ", msg["location"]["userId"])
        end

        # 5. Same call through the generic escape hatch (any of the 1156 RPCs).
        generic = call(client, "tokuly.identity.v1.AuthService",
                       "GetAuthCapabilities", Dict{String,Any}())
        println("generic call ok: ", generic["capabilities"]["passkeysAvailable"])
    finally
        mock !== nothing && Main.ContractMock.stop_mock(mock)
    end
    return nothing
end

main()

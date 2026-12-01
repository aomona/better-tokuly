using Test
using Dates: DateTime
using Base64: base64encode
using JSON3: JSON3

# Load the SDK under test from this checkout (no registry needed).
push!(LOAD_PATH, joinpath(@__DIR__, "..", "src"))
using Tokuly
using Tokuly.Services:
    IdentityV1_AuthService as Auth,
    SpacesV1_SpaceService as Spaces,
    SocialV1_FollowService as Follow,
    StampV1_StampLibraryService as Stamps,
    AskV1_QuestionBoxService as Ask,
    GeoV1_LocationService as Locations,
    MediaV1_MediaService as Media,
    SocialV1_FriendService as Friends

include("mock_server.jl")
using .ContractMock: start_mock, stop_mock, recorded_requests, reset_mock

MOCK = start_mock()
try

@testset "Tokuly Julia SDK" begin

@testset "catalog coverage matches sdk/catalog/rpcs.json" begin
    catalog = JSON3.read(read(joinpath(@__DIR__, "..", "..", "catalog", "rpcs.json"), String))
    want_services = Int(catalog["serviceCount"])
    want_methods = Int(catalog["methodCount"])
    @test length(catalog["services"]) == want_services
    catalog_total = sum(length(s["methods"]) for s in catalog["services"])
    @test catalog_total == want_methods
    want_streaming = sum(count(m -> m["kind"] != "unary", s["methods"]) for s in catalog["services"])
    @test length(Tokuly.SERVICES) == want_services
    @test Tokuly.RPC_COUNT[] == want_methods
    @test Tokuly.STREAMING_RPC_COUNT[] == want_streaming
    @test length(Tokuly.RPC_INDEX) == want_services
    @test catalog["descriptorSha256"] == Tokuly.DESCRIPTOR_SHA
    @test catalog["serviceCount"] == want_services
    @test catalog["methodCount"] == want_methods
    # Every RPC is reachable through the generic path and has a generated wrapper.
    @test Tokuly.rpc_meta("tokuly.identity.v1.AuthService", "SignIn")["path"] ==
        "/tokuly.identity.v1.AuthService/SignIn"
    @test isdefined(Auth, :sign_in) && isdefined(Auth, :check_handle)
    @test isdefined(Locations, :watch_friend_locations)
    @test isdefined(Locations, :watch_live_share)
    @test isdefined(Media, :watch_asset)
    @test isdefined(Friends, :discover_nearby)
    @test Tokuly.rpc_meta("tokuly.geo.v1.LocationService", "WatchFriendLocations")["kind"] ==
        "server_streaming"
end

@testset "unary success, headers, lowerCamelCase" begin
    reset_mock(MOCK)
    client = TokulyClient(base_url=MOCK.url, access_token="contract-token",
                          client_platform="julia-test")
    resp = Auth.get_auth_capabilities(client, Dict{String,Any}())
    @test resp["capabilities"]["passkeysAvailable"] == true

    reqs = recorded_requests(MOCK)
    @test length(reqs) == 1
    @test reqs[1]["path"] == "/tokuly.identity.v1.AuthService/GetAuthCapabilities"
    @test reqs[1]["headers"]["authorization"] == "Bearer contract-token"
    @test reqs[1]["headers"]["content-type"] == "application/json"
    @test reqs[1]["headers"]["connect-protocol-version"] == "1"
    @test reqs[1]["headers"]["x-tokuly-client"] == "julia-test"
    @test reqs[1]["body"] == Dict{String,Any}()
end

@testset "nested message, enum, scalars" begin
    reset_mock(MOCK)
    client = TokulyClient(base_url=MOCK.url)
    resp = Auth.sign_in(client, Dict{String,Any}(
        "identifier" => "alice", "password" => "secret",
        "client" => Dict{String,Any}("platform" => "PLATFORM_ANDROID",
                                     "deviceName" => "Pixel 10",
                                     "appVersion" => "1.0.0",
                                     "deviceId" => "device-1",
                                     "locale" => "ja-JP",
                                     "timeZone" => "Asia/Tokyo"),
        "addAccount" => false))
    @test resp["accessToken"] == "access-token"
    reqs = recorded_requests(MOCK)
    @test reqs[1]["body"]["client"]["platform"] == "PLATFORM_ANDROID"
    @test reqs[1]["body"]["addAccount"] == false
end

@testset "well-known types: Timestamp, repeated, enum" begin
    reset_mock(MOCK)
    client = TokulyClient(base_url=MOCK.url)
    resp = Spaces.update_space(client, Dict{String,Any}(
        "spaceId" => "space-1", "title" => "勉強会",
        "tags" => ["study", "friends"], "setTags" => true,
        "audience" => "SPACE_AUDIENCE_FRIENDS",
        "scheduledAt" => DateTime(2026, 12, 1, 10, 0, 0)))
    @test resp == Dict{String,Any}()
    reqs = recorded_requests(MOCK)
    @test reqs[1]["body"]["title"] == "勉強会"
    @test reqs[1]["body"]["tags"] == ["study", "friends"]
    @test reqs[1]["body"]["scheduledAt"] == "2026-12-01T10:00:00.000Z"
end

@testset "int64 uses protoJSON strings (Integer coerced)" begin
    reset_mock(MOCK)
    client = TokulyClient(base_url=MOCK.url)
    Follow.update_follow_prefs(client, Dict{String,Any}(
        "userId" => "user-1", "muted" => true,
        "muteSeconds" => 3600,  # Integer in, "3600" on the wire
        "notifyLevel" => "FOLLOW_NOTIFY_LEVEL_ALL"))
    reqs = recorded_requests(MOCK)
    @test reqs[1]["body"]["muteSeconds"] == "3600"
end

@testset "bytes use protoJSON base64 (Vector{UInt8} coerced)" begin
    reset_mock(MOCK)
    client = TokulyClient(base_url=MOCK.url)
    Stamps.cut_out_subject(client, Dict{String,Any}("image" => UInt8[1, 2, 3]))
    reqs = recorded_requests(MOCK)
    @test reqs[1]["body"]["image"] == base64encode(UInt8[1, 2, 3])
    @test Tokuly.as_bytes(reqs[1]["body"]["image"]) == UInt8[1, 2, 3]
end

@testset "oneof serializes exactly one member" begin
    reset_mock(MOCK)
    client = TokulyClient(base_url=MOCK.url)
    Ask.block_sender(client, Dict{String,Any}("questionId" => "question-1"))
    reqs = recorded_requests(MOCK)
    @test reqs[1]["body"] == Dict{String,Any}("questionId" => "question-1")
    # Setting two members of the real `target` oneof is rejected client-side.
    @test_throws Tokuly.ProtoValidationError Ask.block_sender(
        client, Dict{String,Any}("questionId" => "q", "flameId" => "f"))
end

@testset "Connect error keeps code/message/details/reason" begin
    reset_mock(MOCK)
    client = TokulyClient(base_url=MOCK.url)
    try
        Auth.check_handle(client, Dict{String,Any}("handle" => "rate-limited"))
        @test false  # must throw
    catch e
        @test e isa Tokuly.ConnectError
        @test e.code == "resource_exhausted"
        @test e.message == "too many handle checks"
        @test e.http_status == 429
        @test e.reason == "RATE_LIMITED"
        @test length(e.details) == 1
        @test e.details[1]["value"] == "RATE_LIMITED"
        @test e.metadata["x-tokuly-error"] == "RATE_LIMITED"
    end
end

@testset "non-JSON gateway error keeps status and raw body" begin
    reset_mock(MOCK)
    client = TokulyClient(base_url=MOCK.url)
    try
        Auth.verify_email(client, Dict{String,Any}("token" => "gateway-error"))
        @test false
    catch e
        @test e isa Tokuly.GatewayError
        @test e.http_status == 502
        @test e.raw_body == "bad gateway"
    end
end

@testset "server streaming yields messages incrementally" begin
    reset_mock(MOCK)
    client = TokulyClient(base_url=MOCK.url)
    stream = Locations.watch_friend_locations(client, Dict{String,Any}())
    @test stream isa Tokuly.TokulyStream
    user_ids = String[]
    for msg in stream
        push!(user_ids, msg["location"]["userId"])
    end
    @test user_ids == ["user-1", "user-2"]
    reqs = recorded_requests(MOCK)
    @test reqs[1]["path"] == "/tokuly.geo.v1.LocationService/WatchFriendLocations"
    @test reqs[1]["headers"]["content-type"] == "application/connect+json"
    @test reqs[1]["headers"]["connect-protocol-version"] == "1"
    @test reqs[1]["body"] == Dict{String,Any}()
    # collect() works too
    @test [m["location"]["userId"] for m in
        Locations.watch_friend_locations(client, Dict{String,Any}())] ==
        ["user-1", "user-2"]
end

@testset "streaming end-frame error surfaces as ConnectError" begin
    reset_mock(MOCK)
    client = TokulyClient(base_url=MOCK.url)
    stream = Locations.watch_live_share(client, Dict{String,Any}("token" => "expired-token"))
    @test_throws Tokuly.ConnectError collect(stream)
    try
        collect(Locations.watch_live_share(client, Dict{String,Any}("token" => "expired-token")))
        @test false
    catch e
        @test e isa Tokuly.ConnectError
        @test e.code == "permission_denied"
        @test e.message == "location sharing is disabled"
    end
end

@testset "generic call() and ServiceHandle" begin
    reset_mock(MOCK)
    client = TokulyClient(base_url=MOCK.url)
    resp = Tokuly.call(client, "tokuly.identity.v1.AuthService", "GetAuthCapabilities")
    @test resp["capabilities"]["passkeysAvailable"] == true
    # lowerCamelCase method names resolve too.
    resp2 = Tokuly.call(client, "tokuly.identity.v1.AuthService", "getAuthCapabilities")
    @test resp2["capabilities"]["passkeysAvailable"] == true
    handle = Tokuly.service(client, "tokuly.identity.v1.AuthService")
    @test handle isa Tokuly.ServiceHandle
    resp3 = Tokuly.call(handle, "getAuthCapabilities")
    @test resp3["capabilities"]["passkeysAvailable"] == true
    @test_throws Tokuly.ConnectError Tokuly.call(
        handle, "checkHandle", Dict{String,Any}("handle" => "rate-limited"))
    @test_throws ArgumentError Tokuly.service(client, "tokuly.nope.v1.Nope")
    @test_throws ArgumentError Tokuly.call(client, "tokuly.identity.v1.AuthService",
                                           "Nope", Dict{String,Any}())
end

@testset "client configuration" begin
    @test_throws ArgumentError TokulyClient(base_url="")
    c = TokulyClient(base_url="https://api.tokuly.example///", access_token="t",
                     client_platform="p", extra_headers=Dict("x-app" => "sdk-test"))
    @test c.base_url == "https://api.tokuly.example"
    h = Tokuly.request_headers(c, "application/json")
    @test h["authorization"] == "Bearer t"
    @test h["x-tokuly-client"] == "p"
    @test h["x-app"] == "sdk-test"
    # Token providers resolve per request.
    reset_mock(MOCK)
    dyn = TokulyClient(base_url=MOCK.url, access_token=() -> "dyn-token")
    Auth.get_auth_capabilities(dyn, Dict{String,Any}())
    @test recorded_requests(MOCK)[1]["headers"]["authorization"] == "Bearer dyn-token"
end

@testset "descriptor validation" begin
    # Unknown enum value rejected when the enum is known.
    @test_throws Tokuly.ProtoValidationError Follow.update_follow_prefs(
        TokulyClient(base_url=MOCK.url), Dict{String,Any}(
            "userId" => "u", "notifyLevel" => "NOPE"))
    # Strict mode rejects unknown fields and suggests lowerCamelCase.
    strict_client = TokulyClient(base_url=MOCK.url, strict_validation=true)
    @test_throws Tokuly.ProtoValidationError Auth.check_handle(
        strict_client, Dict{String,Any}("handle_name" => "alice"))
    # Malformed bytes / timestamp rejected before any I/O.
    plain = TokulyClient(base_url=MOCK.url)
    @test_throws Tokuly.ProtoValidationError Stamps.cut_out_subject(
        plain, Dict{String,Any}("image" => "!!!not-base64!!!"))
    @test_throws Tokuly.ProtoValidationError Spaces.update_space(
        plain, Dict{String,Any}("spaceId" => "s", "scheduledAt" => "yesterday"))
    @test_throws Tokuly.ProtoValidationError Follow.update_follow_prefs(
        plain, Dict{String,Any}("userId" => "u", "muted" => ["yes"]))
    # Helpers round-trip the well-known shapes.
    @test Tokuly.as_int64("3600") == 3600
    @test Tokuly.as_int64(3600) == 3600
    @test Tokuly.as_time("2026-12-01T10:00:00Z") == DateTime(2026, 12, 1, 10, 0, 0)
end

@testset "envelope codec is incremental" begin
    parser = Tokuly.FrameParser()
    bytes = vcat(Tokuly.encode_frame(Vector{UInt8}("{\"a\":1}"), false),
                 Tokuly.encode_frame(Vector{UInt8}("{\"metadata\":{}}"), true))
    # Feed one byte at a time: no frame completes until its last byte arrives.
    got = Tuple{Bool,Vector{UInt8}}[]
    for i in eachindex(bytes)
        append!(got, Tokuly.feed!(parser, bytes[i:i]))
    end
    @test length(got) == 2
    @test got[1] == (false, Vector{UInt8}("{\"a\":1}"))
    @test got[2] == (true, Vector{UInt8}("{\"metadata\":{}}"))
    @test_throws Tokuly.GatewayError Tokuly.feed!(
        Tokuly.FrameParser(), UInt8[0x01, 0, 0, 0, 1, 0x41])
end

end # @testset "Tokuly Julia SDK"

finally
    stop_mock(MOCK)
end

%% End-to-end contract tests: run the SDK against the in-process mock
%% that mirrors sdk/contract/cases.json, with no real Tokuly credentials.
-module(tokuly_contract_tests).
-include_lib("eunit/include/eunit.hrl").

setup() ->
    {ok, Mock} = tokuly_mock:start(),
    Base = iolist_to_binary(io_lib:format("http://127.0.0.1:~B", [tokuly_mock:port(Mock)])),
    Client = tokuly:new(#{base_url => Base, token => <<"contract-token">>}),
    {Mock, Client}.

cleanup({Mock, _}) -> tokuly_mock:stop(Mock).

contract_test_() ->
    {setup, fun setup/0, fun cleanup/1,
     fun({Mock, Client}) ->
             [{"auth-capabilities-success",
               fun() -> t_auth_capabilities(Mock, Client) end},
              {"sign-in-nested-scalars",
               fun() -> t_sign_in(Mock, Client) end},
              {"update-space-well-known-types",
               fun() -> t_update_space(Mock, Client) end},
              {"follow-prefs-int64",
               fun() -> t_follow_prefs(Mock, Client) end},
              {"cut-out-subject-bytes",
               fun() -> t_bytes(Mock, Client) end},
              {"block-sender-oneof",
               fun() -> t_oneof(Mock, Client) end},
              {"connect-error",
               fun() -> t_connect_error(Mock, Client) end},
              {"non-json-error",
               fun() -> t_gateway_error(Mock, Client) end},
              {"watch-friend-locations-stream",
               fun() -> t_stream(Mock, Client) end},
              {"watch-friend-locations-stream-error",
               fun() -> t_stream_error(Mock, Client) end},
              {"generated-service-module",
               fun() -> t_service_module(Mock, Client) end},
              {"stream-async-delivery",
               fun() -> t_stream_async(Mock, Client) end}]
     end}.

t_auth_capabilities(Mock, Client) ->
    {ok, Resp, _Meta} = tokuly:call(Client,
                                    <<"tokuly.identity.v1.AuthService">>,
                                    <<"GetAuthCapabilities">>, #{}),
    ?assertEqual(true, maps:get(<<"passkeysAvailable">>, maps:get(<<"capabilities">>, Resp))),
    [Req] = find_requests(Mock, <<"/tokuly.identity.v1.AuthService/GetAuthCapabilities">>),
    Headers = maps:get(headers, Req),
    ?assertEqual(<<"application/json">>, maps:get(<<"content-type">>, Headers)),
    ?assertEqual(<<"1">>, maps:get(<<"connect-protocol-version">>, Headers)),
    ?assertEqual(<<"Bearer contract-token">>, maps:get(<<"authorization">>, Headers)).

t_sign_in(_Mock, Client) ->
    Req = #{<<"identifier">> => <<"alice">>,
            <<"password">> => <<"secret">>,
            <<"client">> => #{<<"platform">> => <<"PLATFORM_ANDROID">>,
                              <<"deviceName">> => <<"Pixel 10">>,
                              <<"appVersion">> => <<"1.0.0">>,
                              <<"deviceId">> => <<"device-1">>,
                              <<"locale">> => <<"ja-JP">>,
                              <<"timeZone">> => <<"Asia/Tokyo">>},
            <<"addAccount">> => false},
    {ok, Resp, _} = tokuly:call(Client, <<"tokuly.identity.v1.AuthService">>, <<"SignIn">>, Req),
    ?assertEqual(<<"access-token">>, maps:get(<<"accessToken">>, Resp)),
    ?assertEqual(false, maps:get(<<"mfaRequired">>, Resp)).

t_update_space(_Mock, Client) ->
    Req = #{<<"spaceId">> => <<"space-1">>,
            <<"title">> => <<228,139,137,229,188,167,228,188,154>>,
            <<"tags">> => [<<"study">>, <<"friends">>],
            <<"setTags">> => true,
            <<"audience">> => <<"SPACE_AUDIENCE_FRIENDS">>,
            <<"scheduledAt">> => <<"2026-12-01T10:00:00Z">>},
    {ok, _, _} = tokuly:call(Client, <<"tokuly.spaces.v1.SpaceService">>, <<"UpdateSpace">>, Req).

t_follow_prefs(_Mock, Client) ->
    Req = #{<<"userId">> => <<"user-1">>, <<"muted">> => true,
            <<"muteSeconds">> => <<"3600">>,
            <<"notifyLevel">> => <<"FOLLOW_NOTIFY_LEVEL_ALL">>},
    {ok, _, _} = tokuly:call(Client, <<"tokuly.social.v1.FollowService">>,
                              <<"UpdateFollowPrefs">>, Req).

t_bytes(_Mock, Client) ->
    {ok, _, _} = tokuly:call(Client, <<"tokuly.stamp.v1.StampLibraryService">>,
                              <<"CutOutSubject">>, #{<<"image">> => <<"AQID">>}).

t_oneof(_Mock, Client) ->
    {ok, _, _} = tokuly:call(Client, <<"tokuly.ask.v1.QuestionBoxService">>,
                              <<"BlockSender">>, #{<<"questionId">> => <<"question-1">>}).

t_connect_error(_Mock, Client) ->
    {error, Err} = tokuly:call(Client, <<"tokuly.identity.v1.AuthService">>,
                                <<"CheckHandle">>, #{<<"handle">> => <<"rate-limited">>}),
    ?assertEqual(connect_error, tokuly_error:kind(Err)),
    ?assertEqual(429, tokuly_error:status(Err)),
    ?assertEqual(<<"resource_exhausted">>, tokuly_error:code(Err)),
    ?assertEqual(<<"too many handle checks">>, tokuly_error:message(Err)),
    ?assertEqual(<<"RATE_LIMITED">>, tokuly_error:reason(Err)),
    ?assertMatch([_], tokuly_error:details(Err)),
    ?assert(is_binary(tokuly_error:format(Err))).

t_gateway_error(_Mock, Client) ->
    {error, Err} = tokuly:call(Client, <<"tokuly.identity.v1.AuthService">>,
                                <<"VerifyEmail">>, #{<<"token">> => <<"gateway-error">>}),
    ?assertEqual(gateway_error, tokuly_error:kind(Err)),
    ?assertEqual(502, tokuly_error:status(Err)),
    ?assertEqual(<<"bad gateway">>, tokuly_error:raw_body(Err)).

t_stream(Mock, Client) ->
    {ok, Msgs, Meta} = tokuly:stream(Client, <<"tokuly.geo.v1.LocationService">>,
                                     <<"WatchFriendLocations">>, #{}),
    ?assertEqual(2, length(Msgs)),
    ?assertEqual(<<"user-1">>, maps:get(<<"userId">>, maps:get(<<"location">>, hd(Msgs)))),
    ?assertEqual(<<"user-2">>, maps:get(<<"userId">>, maps:get(<<"location">>, lists:last(Msgs)))),
    ?assertEqual(200, maps:get(status, Meta)),
    [Req] = find_requests(Mock, <<"/tokuly.geo.v1.LocationService/WatchFriendLocations">>),
    ?assertEqual(<<"application/connect+json">>,
                 maps:get(<<"content-type">>, maps:get(headers, Req))),
    ?assertEqual(<<"1">>, maps:get(<<"connect-protocol-version">>, maps:get(headers, Req))),
    %% Incremental callback delivery yields the same messages.
    {ok, 2, _} = tokuly:stream_each(Client, <<"tokuly.geo.v1.LocationService">>,
                                    <<"WatchFriendLocations">>, #{},
                                    fun(_M, N) -> N + 1 end, #{initial => 0}).

t_stream_error(_Mock, Client) ->
    {error, Err} = tokuly:stream(Client, <<"tokuly.geo.v1.LocationService">>,
                                 <<"WatchLiveShare">>, #{<<"token">> => <<"expired-token">>}),
    ?assertEqual(stream_error, tokuly_error:kind(Err)),
    ?assertEqual(<<"permission_denied">>, tokuly_error:code(Err)),
    ?assertEqual(<<"location sharing is disabled">>, tokuly_error:message(Err)).

t_service_module(_Mock, Client) ->
    %% Generated per-service wrapper works like the generic entrypoint.
    {ok, Resp, _} = tokuly_identity_v1_auth_service:sign_in(
                      Client,
                      #{<<"identifier">> => <<"alice">>, <<"password">> => <<"secret">>}),
    ?assertEqual(<<"access-token">>, maps:get(<<"accessToken">>, Resp)),
    {ok, Msgs, _} = tokuly_geo_v1_location_service:watch_friend_locations(Client, #{}),
    ?assertEqual(2, length(Msgs)),
    {ok, 2, _} = tokuly_geo_v1_location_service:watch_friend_locations_each(
                   Client, #{}, fun(_M, N) -> N + 1 end, #{initial => 0}).

t_stream_async(_Mock, Client) ->
    {ok, Ref} = tokuly_client:stream_async(
                  Client, <<"tokuly.geo.v1.LocationService">>,
                  <<"WatchFriendLocations">>, #{}, #{caller => self()}),
    Got = collect_stream(Ref, []),
    ?assertEqual(2, length(Got)).

collect_stream(Ref, Acc) ->
    receive
        {tokuly_stream, Ref, {data, M}} -> collect_stream(Ref, [M | Acc]);
        {tokuly_stream, Ref, {done, _}} -> lists:reverse(Acc);
        {tokuly_stream, Ref, {error, Err}} -> error({stream_failed, Err})
    after 10000 ->
        error(stream_timeout)
    end.

find_requests(Mock, Path) ->
    [R || R <- tokuly_mock:requests(Mock), maps:get(path, R) =:= Path].

%% Unit tests for descriptor-driven validation/normalization.
-module(tokuly_proto_tests).
-include_lib("eunit/include/eunit.hrl").

signin_nested_test() ->
    Req = #{<<"identifier">> => <<"alice">>,
            <<"password">> => <<"secret">>,
            <<"client">> => #{<<"platform">> => <<"PLATFORM_ANDROID">>,
                              <<"deviceName">> => <<"Pixel 10">>,
                              <<"appVersion">> => <<"1.0.0">>,
                              <<"deviceId">> => <<"device-1">>,
                              <<"locale">> => <<"ja-JP">>,
                              <<"timeZone">> => <<"Asia/Tokyo">>},
            <<"addAccount">> => false},
    {ok, N} = tokuly_proto:validate_request(
                <<"tokuly.identity.v1.AuthService">>, <<"SignIn">>, Req),
    ?assertEqual(<<"alice">>, maps:get(<<"identifier">>, N)),
    ?assertEqual(<<"PLATFORM_ANDROID">>,
                 maps:get(<<"platform">>, maps:get(<<"client">>, N))).

snake_case_accepted_test() ->
    Req = #{<<"space_id">> => <<"space-1">>,
            <<"title">> => <<"x">>,
            <<"set_tags">> => true,
            <<"scheduled_at">> => <<"2026-12-01T10:00:00Z">>},
    {ok, N} = tokuly_proto:validate_request(
                <<"tokuly.spaces.v1.SpaceService">>, <<"UpdateSpace">>, Req),
    ?assertEqual(<<"space-1">>, maps:get(<<"spaceId">>, N)),
    ?assertEqual(true, maps:get(<<"setTags">>, N)),
    ?assertEqual(<<"2026-12-01T10:00:00Z">>, maps:get(<<"scheduledAt">>, N)).

int64_stringified_test() ->
    Req = #{<<"userId">> => <<"user-1">>, <<"muted">> => true,
            <<"muteSeconds">> => 3600, <<"notifyLevel">> => <<"FOLLOW_NOTIFY_LEVEL_ALL">>},
    {ok, N} = tokuly_proto:validate_request(
                <<"tokuly.social.v1.FollowService">>, <<"UpdateFollowPrefs">>, Req),
    ?assertEqual(<<"3600">>, maps:get(<<"muteSeconds">>, N)).

bytes_passthrough_test() ->
    {ok, N} = tokuly_proto:validate_request(
                <<"tokuly.stamp.v1.StampLibraryService">>, <<"CutOutSubject">>,
                #{<<"image">> => <<"AQID">>}),
    ?assertEqual(<<"AQID">>, maps:get(<<"image">>, N)).

unknown_field_rejected_test() ->
    {error, Err} = tokuly_proto:validate_request(
                     <<"tokuly.identity.v1.AuthService">>, <<"SignIn">>,
                     #{<<"identifier">> => <<"a">>, <<"nope">> => 1}),
    ?assertEqual(validation_error, tokuly_error:kind(Err)).

real_oneof_conflict_test() ->
    {error, Err} = tokuly_proto:validate_request(
                     <<"tokuly.ask.v1.QuestionBoxService">>, <<"BlockSender">>,
                     #{<<"questionId">> => <<"q">>, <<"flameId">> => <<"f">>}),
    ?assertEqual(validation_error, tokuly_error:kind(Err)),
    %% A single oneof member is fine.
    {ok, N} = tokuly_proto:validate_request(
                <<"tokuly.ask.v1.QuestionBoxService">>, <<"BlockSender">>,
                #{<<"questionId">> => <<"q">>}),
    ?assertEqual(<<"q">>, maps:get(<<"questionId">>, N)).

synthetic_oneofs_ignored_test() ->
    %% proto3-optional synthetic oneofs (_muted, ...) must NOT conflict.
    {ok, N} = tokuly_proto:validate_request(
                <<"tokuly.social.v1.FollowService">>, <<"UpdateFollowPrefs">>,
                #{<<"userId">> => <<"u">>, <<"muted">> => true,
                  <<"notifyLevel">> => <<"FOLLOW_NOTIFY_LEVEL_ALL">>}),
    ?assertEqual(true, maps:get(<<"muted">>, N)).

bad_type_rejected_test() ->
    {error, _} = tokuly_proto:validate_request(
                   <<"tokuly.social.v1.FollowService">>, <<"UpdateFollowPrefs">>,
                   #{<<"userId">> => <<"u">>, <<"muted">> => <<"yes">>}),
    {error, _} = tokuly_proto:validate_request(
                   <<"tokuly.social.v1.FollowService">>, <<"UpdateFollowPrefs">>,
                   #{<<"muteSeconds">> => #{}}),
    {error, _} = tokuly_proto:validate_request(
                   <<"tokuly.spaces.v1.SpaceService">>, <<"UpdateSpace">>,
                   #{<<"tags">> => <<"not-a-list">>}).

null_dropped_test() ->
    {ok, N} = tokuly_proto:validate_request(
                <<"tokuly.identity.v1.AuthService">>, <<"SignIn">>,
                #{<<"identifier">> => <<"a">>, <<"totpCode">> => null}),
    ?assertEqual(false, maps:is_key(<<"totpCode">>, N)).

unknown_rpc_test() ->
    {error, Err} = tokuly_proto:validate_request(<<"no.such.Service">>, <<"Nope">>, #{}),
    ?assertEqual(validation_error, tokuly_error:kind(Err)).

%% Unit tests for Connect helpers: URLs, headers, error parsing and
%% the incremental envelope framing.
-module(tokuly_connect_tests).
-include_lib("eunit/include/eunit.hrl").

url_test() ->
    ?assertEqual(<<"/tokuly.identity.v1.AuthService/SignIn">>,
                 tokuly_connect:url(<<"">>, <<"tokuly.identity.v1.AuthService">>, <<"SignIn">>)),
    ?assertEqual(<<"https://api.example.com/tokuly.identity.v1.AuthService/SignIn">>,
                 tokuly_connect:url(<<"https://api.example.com///">>,
                                     <<"tokuly.identity.v1.AuthService">>, <<"SignIn">>)).

headers_test() ->
    H = maps:from_list(tokuly_connect:unary_headers(<<"tok">>, <<"erlang-sdk">>, #{})),
    ?assertEqual(<<"Bearer tok">>, maps:get(<<"authorization">>, H)),
    ?assertEqual(<<"application/json">>, maps:get(<<"content-type">>, H)),
    ?assertEqual(<<"1">>, maps:get(<<"connect-protocol-version">>, H)),
    ?assertEqual(<<"erlang-sdk">>, maps:get(<<"x-tokuly-client">>, H)),
    SH = maps:from_list(tokuly_connect:stream_headers(undefined, undefined, #{})),
    ?assertEqual(<<"application/connect+json">>, maps:get(<<"content-type">>, SH)),
    ?assertEqual(false, maps:is_key(<<"authorization">>, SH)),
    %% zero-arity token provider.
    PH = maps:from_list(tokuly_connect:unary_headers(fun() -> <<"dyn">> end, undefined, #{})),
    ?assertEqual(<<"Bearer dyn">>, maps:get(<<"authorization">>, PH)).

unary_success_test() ->
    {ok, M, Meta} = tokuly_connect:parse_unary_response(
                      200, [{"content-type", "application/json"}],
                      <<"{\"capabilities\":{\"passkeysAvailable\":true}}">>),
    ?assertEqual(true, maps:get(<<"passkeysAvailable">>, maps:get(<<"capabilities">>, M))),
    ?assertEqual(200, maps:get(status, Meta)).

connect_error_test() ->
    Body = <<"{\"code\":\"resource_exhausted\",\"message\":\"too many handle checks\","
             "\"details\":[{\"type\":\"google.protobuf.StringValue\",\"value\":\"RATE_LIMITED\"}]}">>,
    {error, Err} = tokuly_connect:parse_unary_response(
                     429, [{"content-type", "application/json"},
                           {"x-tokuly-error", "RATE_LIMITED"}], Body),
    ?assertEqual(connect_error, tokuly_error:kind(Err)),
    ?assertEqual(429, tokuly_error:status(Err)),
    ?assertEqual(<<"resource_exhausted">>, tokuly_error:code(Err)),
    ?assertEqual(<<"too many handle checks">>, tokuly_error:message(Err)),
    ?assertEqual(<<"RATE_LIMITED">>, tokuly_error:reason(Err)),
    [D] = tokuly_error:details(Err),
    ?assertEqual(<<"RATE_LIMITED">>, maps:get(<<"value">>, D)).

gateway_error_test() ->
    {error, Err} = tokuly_connect:parse_unary_response(
                     502, [{"content-type", "text/plain"}], <<"bad gateway">>),
    ?assertEqual(gateway_error, tokuly_error:kind(Err)),
    ?assertEqual(502, tokuly_error:status(Err)),
    ?assertEqual(<<"bad gateway">>, tokuly_error:raw_body(Err)).

envelope_roundtrip_test() ->
    Msgs = [#{<<"location">> => #{<<"userId">> => <<"user-1">>}},
            #{<<"location">> => #{<<"userId">> => <<"user-2">>}}],
    Body = iolist_to_binary([tokuly_connect:encode_data_frame(M) || M <- Msgs]
                            ++ [tokuly_connect:encode_end_frame(#{})]),
    {ok, Back, Meta} = tokuly_connect:parse_stream_body(Body),
    ?assertEqual(Msgs, Back),
    ?assertEqual(#{}, maps:get(metadata, Meta)).

envelope_incremental_test() ->
    Msgs = [#{<<"a">> => 1}, #{<<"b">> => 2}],
    Body = iolist_to_binary([tokuly_connect:encode_data_frame(M) || M <- Msgs]
                            ++ [tokuly_connect:encode_end_frame(#{})]),
    %% Feed one byte at a time: the parser must still yield both payloads.
    St0 = tokuly_connect:stream_new(),
    {StN, Got} = feed_bytes(Body, St0, []),
    ?assertEqual(2, length(Got)),
    {ok, _} = tokuly_connect:stream_finish(StN),
    Decoded = [begin {ok, M} = tokuly_json:decode(P), M end || P <- Got],
    ?assertEqual(Msgs, Decoded).

feed_bytes(<<>>, St, Acc) -> {St, Acc};
feed_bytes(<<B:1/binary, Rest/binary>>, St, Acc) ->
    {ok, St2, New} = tokuly_connect:stream_feed(St, B),
    feed_bytes(Rest, St2, Acc ++ New).

stream_end_error_test() ->
    Body = iolist_to_binary([tokuly_connect:encode_end_error(
                               <<"permission_denied">>,
                               <<"location sharing is disabled">>, #{})]),
    {error, Err} = tokuly_connect:parse_stream_body(Body),
    ?assertEqual(stream_error, tokuly_error:kind(Err)),
    ?assertEqual(<<"permission_denied">>, tokuly_error:code(Err)),
    ?assertEqual(<<"location sharing is disabled">>, tokuly_error:message(Err)).

truncated_stream_test() ->
    Full = tokuly_connect:encode_data_frame(#{<<"a">> => 1}),
    {ok, _, _} = tokuly_connect:stream_feed(tokuly_connect:stream_new(), Full),
    St = tokuly_connect:stream_new(),
    {ok, St2, _} = tokuly_connect:stream_feed(St, binary:part(Full, 0, 3)),
    ?assertMatch({error, _}, tokuly_connect:stream_finish(St2)).

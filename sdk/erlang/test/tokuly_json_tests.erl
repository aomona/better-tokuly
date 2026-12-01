%% Unit tests for the dependency-free JSON codec.
-module(tokuly_json_tests).
-include_lib("eunit/include/eunit.hrl").

roundtrip_test_() ->
    Cases = [null, true, false, 0, -1, 3600, 9223372036854775807,
             1.5, -0.001,
             <<>>, <<"hello">>, <<"passkeysAvailable">>,
             #{}, #{<<"a">> => 1},
             #{<<"capabilities">> => #{<<"passkeysAvailable">> => true}},
             #{<<"title">> => <<229,139,137,229,188,183,228,188,154>>}, %% 勉強会 UTF-8
             [1, 2, 3], [<<"a">>, null, true]],
    [{lists:flatten(io_lib:format("roundtrip ~p", [C])),
      fun() ->
              Enc = tokuly_json:encode(C),
              ?assertMatch({ok, _}, tokuly_json:decode(Enc)),
              {ok, Back} = tokuly_json:decode(Enc),
              ?assertEqual(norm(C), norm(Back))
      end} || C <- Cases].

norm(M) when is_map(M) -> maps:map(fun(_, V) -> norm(V) end, M);
norm(L) when is_list(L) -> [norm(X) || X <- L];
norm(F) when is_float(F) -> F;
norm(X) -> X.

decode_vectors_test() ->
    {ok, M} = tokuly_json:decode(<<"{\"accessToken\":\"access-token\",\"mfaRequired\":false,\"n\":3600}">>),
    ?assertEqual(<<"access-token">>, maps:get(<<"accessToken">>, M)),
    ?assertEqual(false, maps:get(<<"mfaRequired">>, M)),
    %% JSON numbers decode to integers; int64-as-string stays a string.
    ?assertEqual(3600, maps:get(<<"n">>, M)),
    {ok, S} = tokuly_json:decode(<<"{\"muteSeconds\":\"3600\"}">>),
    ?assertEqual(<<"3600">>, maps:get(<<"muteSeconds">>, S)),
    {ok, U} = tokuly_json:decode(<<"{\"title\":\"\\u52c9\\u5f37\\u4f1a\"}">>),
    ?assertEqual(<<229,139,137,229,188,183,228,188,154>>, maps:get(<<"title">>, U)),
    %% surrogate pair (U+1F600) decodes to UTF-8.
    {ok, E} = tokuly_json:decode(<<"{\"e\":\"\\ud83d\\ude00\"}">>),
    ?assertEqual(<<240,159,152,128>>, maps:get(<<"e">>, E)),
    %% exponent form without dot.
    {ok, F} = tokuly_json:decode(<<"{\"f\":1e3}">>),
    ?assertEqual(1000.0, maps:get(<<"f">>, F)).

encode_escapes_test() ->
    ?assertEqual(<<"\"a\\\"b\\\\c\\n\\t\"">>, tokuly_json:encode(<<"a\"b\\c\n\t">>)),
    ?assertEqual(<<"{\"a\":2,\"b\":1}">>, tokuly_json:encode(#{<<"a">> => 2, <<"b">> => 1})),
    ?assertEqual(<<"\"PLATFORM_ANDROID\"">>, tokuly_json:encode('PLATFORM_ANDROID')),
    ?assertEqual(<<"\"AQID\"">>, tokuly_json:encode(<<"AQID">>)).

invalid_json_test_() ->
    [?_assertMatch({error, _}, tokuly_json:decode(X))
     || X <- [<<"{">>, <<"[1,">>, <<"{\"a\"}">>, <<"'s'">>,
              <<"{\"a\":01}">>, <<"tru">>, <<"\"\\ud800\"">>,
              <<"{bad}">>, <<"{\"a\":1} trailing">>]].

int64_precision_test() ->
    %% int64 values travel as strings in protoJSON; the codec must not
    %% mangle them.
    {ok, M} = tokuly_json:decode(<<"{\"v\":\"9223372036854775807\"}">>),
    ?assertEqual(<<"9223372036854775807">>, maps:get(<<"v">>, M)),
    ?assertEqual(<<"9223372036854775807">>, tokuly_json:encode(9223372036854775807)).

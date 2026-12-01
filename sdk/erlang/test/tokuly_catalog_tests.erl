%% Coverage tests: the generated catalog must expose the whole API
%% surface without gaps. Expected counts come from sdk/catalog/rpcs.json
%% (the same file the generator reads), never from hard-coded numbers.
-module(tokuly_catalog_tests).
-include_lib("eunit/include/eunit.hrl").

%% The catalog the generator reads. Candidates cover running from
%% sdk/erlang (rebar3 eunit, make test) and from the repository root.
catalog_candidates() ->
    ["../catalog/rpcs.json",
     "sdk/catalog/rpcs.json"].

load_catalog() ->
    load_catalog(catalog_candidates()).

load_catalog([]) ->
    error({catalog_missing, catalog_candidates()});
load_catalog([Path | Rest]) ->
    case file:read_file(Path) of
        {ok, Bin} ->
            case tokuly_json:decode(Bin) of
                {ok, Cat} -> Cat;
                {error, Reason} -> error({catalog_invalid, Path, Reason})
            end;
        {error, _} ->
            load_catalog(Rest)
    end.

counts_test() ->
    Cat = load_catalog(),
    Services = maps:get(<<"services">>, Cat),
    WantServices = maps:get(<<"serviceCount">>, Cat),
    WantRpcs = maps:get(<<"methodCount">>, Cat),
    %% The catalog file itself is self-consistent ...
    ?assertEqual(WantServices, length(Services)),
    ?assertEqual(WantRpcs, lists:sum([length(maps:get(<<"methods">>, S))
                                      || S <- Services])),
    %% ... and the generated modules match it.
    ?assertEqual(WantServices, tokuly_catalog:service_count()),
    ?assertEqual(WantRpcs, tokuly_catalog:rpc_count()),
    ?assertEqual(WantServices, length(tokuly_catalog:services())),
    Total = lists:sum([length(tokuly_catalog:rpcs(S)) || S <- tokuly_catalog:services()]),
    ?assertEqual(WantRpcs, Total).

descriptor_sha_test() ->
    Cat = load_catalog(),
    WantSha = maps:get(<<"descriptorSha256">>, Cat),
    ?assertEqual(WantSha, tokuly_catalog:descriptor_sha256()),
    ?assertEqual(tokuly_catalog:descriptor_sha256(), tokuly_types:descriptor_sha256()).

streaming_coverage_test() ->
    %% Every server-streaming RPC in the catalog must resolve through the
    %% generated index with kind server_streaming and a /Service/Method path.
    Cat = load_catalog(),
    Expected = [{maps:get(<<"name">>, S), maps:get(<<"name">>, M)}
                || S <- maps:get(<<"services">>, Cat),
                   M <- maps:get(<<"methods">>, S),
                   maps:get(<<"serverStreaming">>, M, false) =:= true],
    ?assert(length(Expected) > 0),
    lists:foreach(fun({S, M}) ->
                          {ok, R} = tokuly_catalog:rpc(S, M),
                          ?assertEqual(server_streaming, maps:get(kind, R)),
                          ?assertEqual(true, maps:get(server_streaming, R)),
                          {ok, Path} = tokuly_catalog:path(S, M),
                          ?assertEqual(<<$/, S/binary, $/, M/binary>>, Path)
                  end, Expected),
    WantServices = lists:usort([S || {S, _} <- Expected]),
    ?assertEqual(WantServices, lists:sort(tokuly_catalog:streaming_services())).

paths_shape_test() ->
    lists:foreach(fun(S) ->
                          lists:foreach(fun(#{name := M, path := P}) ->
                                                ?assertEqual(<<$/, S/binary, $/, M/binary>>, P)
                                        end, tokuly_catalog:rpcs(S))
                  end, tokuly_catalog:services()).

service_modules_test() ->
    %% Every service maps to a generated wrapper module exposing every RPC.
    lists:foreach(fun(S) ->
                          {ok, #{module_name := ModStr, methods := Methods}} =
                              tokuly_catalog:service(S),
                          Mod = list_to_atom(ModStr),
                          ?assertEqual(S, Mod:service_name()),
                          ?assertEqual(lists:sort(Methods), lists:sort(Mod:methods())),
                          ?assert(code:ensure_loaded(Mod) =:= {module, Mod})
                  end, tokuly_catalog:services()).

message_table_test() ->
    ?assert(tokuly_types:message_count() > 3000),
    ?assert(tokuly_types:enum_count() > 200),
    {ok, _} = tokuly_types:message(<<"tokuly.identity.v1.SignInRequest">>),
    {ok, Vals} = tokuly_types:enum_values(<<"tokuly.common.v1.Visibility">>),
    ?assert(lists:member({<<"VISIBILITY_PUBLIC">>, 1}, Vals)),
    {ok, Real} = tokuly_types:real_oneofs(<<"tokuly.ask.v1.BlockSenderRequest">>),
    ?assertMatch([{<<"target">>, _}], Real),
    {ok, Synth} = tokuly_types:real_oneofs(<<"tokuly.social.v1.UpdateFollowPrefsRequest">>),
    ?assertEqual([], Synth).

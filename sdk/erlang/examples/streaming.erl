#!/usr/bin/env escript
%%! -pa ebin
%% Server-streaming example: watch friend locations two ways --
%% collected, then incrementally via callback, then via async messages.
%%
%% Run: make compile && TOKULY_BASE_URL=http://127.0.0.1:PORT escript examples/streaming.erl
-mode(compile).

main(_) ->
    Base = list_to_binary(os:getenv("TOKULY_BASE_URL", "http://127.0.0.1:8080")),
    Token = case os:getenv("TOKULY_TOKEN", "") of
                "" -> undefined;
                T -> list_to_binary(T)
            end,
    Client = tokuly:new(#{base_url => Base, token => Token}),
    Svc = <<"tokuly.geo.v1.LocationService">>,

    {ok, Msgs, _} = tokuly:stream(Client, Svc, <<"WatchFriendLocations">>, #{}),
    io:format("collected ~B messages~n", [length(Msgs)]),

    {ok, N, _} = tokuly:stream_each(Client, Svc, <<"WatchFriendLocations">>, #{},
                                    fun(M, Count) ->
                                            io:format("each: ~p~n", [M]),
                                            Count + 1
                                    end, #{initial => 0}),
    io:format("callback saw ~B messages~n", [N]),

    {ok, Ref} = tokuly:stream_async(Client, Svc, <<"WatchFriendLocations">>, #{},
                                    #{caller => self()}),
    loop(Ref).

loop(Ref) ->
    receive
        {tokuly_stream, Ref, {data, M}} ->
            io:format("async: ~p~n", [M]),
            loop(Ref);
        {tokuly_stream, Ref, {done, Meta}} ->
            io:format("async done (status ~p)~n", [maps:get(status, Meta)]);
        {tokuly_stream, Ref, {error, Err}} ->
            io:format("async error: ~s~n", [tokuly_error:format(Err)])
    after 30000 ->
        io:format("timed out waiting for stream~n", []),
        halt(1)
    end.

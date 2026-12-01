#!/usr/bin/env escript
%%! -pa ebin
%% Basic unary example: read server capabilities (no credentials needed
%% against the contract mock; needs a real token for production).
%%
%% Run: make compile && TOKULY_BASE_URL=http://127.0.0.1:PORT escript examples/basic.erl
-mode(compile).

main(_) ->
    Base = list_to_binary(os:getenv("TOKULY_BASE_URL", "http://127.0.0.1:8080")),
    Token = case os:getenv("TOKULY_TOKEN", "") of
                "" -> undefined;
                T -> list_to_binary(T)
            end,
    Client = tokuly:new(#{base_url => Base, token => Token,
                           client_platform => <<"erlang-example/0.1.0">>}),
    %% Generic entrypoint ...
    {ok, Resp, Meta} = tokuly:call(Client,
                                   <<"tokuly.identity.v1.AuthService">>,
                                   <<"GetAuthCapabilities">>, #{}),
    io:format("capabilities: ~p~nstatus: ~p~n", [Resp, maps:get(status, Meta)]),
    %% ... and the generated typed-per-service wrapper (same call).
    {ok, Resp2, _} = tokuly_identity_v1_auth_service:get_auth_capabilities(Client, #{}),
    io:format("via service module: ~p~n", [Resp2]),
    ok.

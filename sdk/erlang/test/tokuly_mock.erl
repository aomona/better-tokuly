%% Minimal in-process HTTP mock implementing the language-neutral
%% contract vectors from sdk/contract/cases.json.
%%
%% Serves the 10 contract cases over plain HTTP/1.1 on 127.0.0.1 with an
%% ephemeral port: unary successes, the Connect error, the non-JSON gateway
%% error and the two server-streaming cases. Records every request
%% (method, path, headers, decoded body) for assertion.
-module(tokuly_mock).
-export([start/0, stop/1, port/1, requests/1, reset/1]).

start() ->
    {ok, LS} = gen_tcp:listen(0, [binary, {ip, {127, 0, 0, 1}},
                                  {reuseaddr, true}, {active, false},
                                  {packet, raw}]),
    {ok, Port} = inet:port(LS),
    Table = ets:new(tokuly_mock_req, [ordered_set, public]),
    Pid = spawn(fun() -> accept_loop(LS, Table) end),
    {ok, #{port => Port, pid => Pid, listen => LS, table => Table}}.

stop(#{pid := Pid, listen := LS, table := T}) ->
    catch gen_tcp:close(LS),
    exit(Pid, kill),
    catch ets:delete(T),
    ok.

port(#{port := P}) -> P.

requests(#{table := T}) ->
    [Req || {_, Req} <- ets:tab2list(T)].

reset(#{table := T}) ->
    ets:delete_all_objects(T),
    ok.

accept_loop(LS, Table) ->
    case gen_tcp:accept(LS) of
        {ok, S} ->
            spawn(fun() -> accept_loop(LS, Table) end),
            handle(S, Table);
        {error, closed} ->
            ok
    end.

handle(S, Table) ->
    case read_request(S) of
        {ok, Req} ->
            ets:insert(Table, {erlang:unique_integer([monotonic]), Req}),
            {Status, RespHeaders, Body} = route(Req),
            send_response(S, Status, RespHeaders, Body),
            %% Honor keep-alive: serve further requests on this socket.
            handle(S, Table);
        {error, _} ->
            catch gen_tcp:close(S),
            ok
    end.

read_request(S) ->
    case read_headers(S, <<>>) of
        {ok, Method, Path, Headers, Rest} ->
            Len = content_length(Headers),
            Body = read_body(S, Rest, Len),
            {ok, #{method => Method, path => Path, headers => Headers, body => Body}};
        {error, _} = Err -> Err
    end.

read_headers(S, Acc) ->
    case binary:match(Acc, <<"\r\n\r\n">>) of
        {Pos, 4} ->
            <<Head:Pos/binary, _:32, Rest/binary>> = Acc,
            parse_head(Head, Rest);
        nomatch ->
            case gen_tcp:recv(S, 0, 5000) of
                {ok, Data} -> read_headers(S, <<Acc/binary, Data/binary>>);
                {error, _} = Err -> Err
            end
    end.

parse_head(Head, Rest) ->
    [ReqLine | HLines] = binary:split(Head, <<"\r\n">>, [global]),
    [Method, Path | _] = binary:split(ReqLine, <<" ">>, [global]),
    Headers = maps:from_list([header_pair(L) || L <- HLines, L =/= <<>>]),
    {ok, Method, Path, Headers, Rest}.

header_pair(L) ->
    case binary:split(L, <<":">>) of
        [K, V] -> {string:lowercase(string:trim(K)), string:trim(V)};
        [K] -> {string:lowercase(string:trim(K)), <<>>}
    end.

content_length(Headers) ->
    case maps:get(<<"content-length">>, Headers, undefined) of
        undefined -> 0;
        B -> try binary_to_integer(B) catch _:_ -> 0 end
    end.

read_body(_S, Rest, Len) when byte_size(Rest) >= Len ->
    binary:part(Rest, 0, Len);
read_body(S, Rest, Len) ->
    Need = Len - byte_size(Rest),
    case gen_tcp:recv(S, Need, 5000) of
        {ok, Data} -> <<Rest/binary, Data/binary>>;
        {error, _} -> Rest
    end.

%% ------------------------------------------------------------------
%% routes (mirror sdk/contract/cases.json)
%% ------------------------------------------------------------------

route(#{path := <<"/tokuly.identity.v1.AuthService/GetAuthCapabilities">>}) ->
    json(200, #{<<"capabilities">> => #{<<"passkeysAvailable">> => true}}, #{});
route(#{path := <<"/tokuly.identity.v1.AuthService/SignIn">>}) ->
    json(200, #{<<"accessToken">> => <<"access-token">>,
                <<"refreshToken">> => <<"refresh-token">>,
                <<"mfaRequired">> => false,
                <<"sessionId">> => <<"session-1">>}, #{});
route(#{path := <<"/tokuly.spaces.v1.SpaceService/UpdateSpace">>}) ->
    json(200, #{}, #{});
route(#{path := <<"/tokuly.social.v1.FollowService/UpdateFollowPrefs">>}) ->
    json(200, #{}, #{});
route(#{path := <<"/tokuly.stamp.v1.StampLibraryService/CutOutSubject">>}) ->
    json(200, #{}, #{});
route(#{path := <<"/tokuly.ask.v1.QuestionBoxService/BlockSender">>}) ->
    json(200, #{}, #{});
route(#{path := <<"/tokuly.identity.v1.AuthService/CheckHandle">>, body := Body}) ->
    case tokuly_json:decode(Body) of
        {ok, #{<<"handle">> := <<"rate-limited">>}} ->
            json(429, #{<<"code">> => <<"resource_exhausted">>,
                        <<"message">> => <<"too many handle checks">>,
                        <<"details">> => [#{<<"type">> => <<"google.protobuf.StringValue">>,
                                            <<"value">> => <<"RATE_LIMITED">>}]},
                 #{<<"x-tokuly-error">> => <<"RATE_LIMITED">>});
        _ ->
            json(200, #{<<"available">> => true}, #{})
    end;
route(#{path := <<"/tokuly.identity.v1.AuthService/VerifyEmail">>, body := Body}) ->
    case tokuly_json:decode(Body) of
        {ok, #{<<"token">> := <<"gateway-error">>}} ->
            {502, #{<<"content-type">> => <<"text/plain">>}, <<"bad gateway">>};
        _ ->
            json(200, #{}, #{})
    end;
route(#{path := <<"/tokuly.geo.v1.LocationService/WatchFriendLocations">>}) ->
    Stream = iolist_to_binary(
               [tokuly_connect:encode_data_frame(#{<<"location">> => #{<<"userId">> => <<"user-1">>}}),
                tokuly_connect:encode_data_frame(#{<<"location">> => #{<<"userId">> => <<"user-2">>}}),
                tokuly_connect:encode_end_frame(#{})]),
    {200, #{<<"content-type">> => <<"application/connect+json">>}, Stream};
route(#{path := <<"/tokuly.geo.v1.LocationService/WatchLiveShare">>, body := Body}) ->
    case tokuly_json:decode(Body) of
        {ok, #{<<"token">> := <<"expired-token">>}} ->
            {200, #{<<"content-type">> => <<"application/connect+json">>},
             tokuly_connect:encode_end_error(<<"permission_denied">>,
                                             <<"location sharing is disabled">>, #{})};
        _ ->
            Stream = iolist_to_binary(
                       [tokuly_connect:encode_data_frame(#{<<"location">> => #{}}),
                        tokuly_connect:encode_end_frame(#{})]),
            {200, #{<<"content-type">> => <<"application/connect+json">>}, Stream}
    end;
route(_) ->
    json(404, #{<<"code">> => <<"not_found">>, <<"message">> => <<"no contract case">>}, #{}).

json(Status, Map, ExtraHeaders) ->
    {Status, maps:merge(#{<<"content-type">> => <<"application/json">>}, ExtraHeaders),
     tokuly_json:encode(Map)}.

send_response(S, Status, Headers, Body) ->
    StatusLine = iolist_to_binary(io_lib:format("HTTP/1.1 ~B ~s\r\n", [Status, reason(Status)])),
    HLines = [[K, ": ", V, "\r\n"] || {K, V} <- maps:to_list(Headers)],
    ok = gen_tcp:send(S, [StatusLine, HLines,
                          "content-length: ", integer_to_binary(byte_size(Body)), "\r\n",
                          "connection: keep-alive\r\n",
                          "\r\n", Body]).

reason(200) -> <<"OK">>;
reason(429) -> <<"Too Many Requests">>;
reason(404) -> <<"Not Found">>;
reason(502) -> <<"Bad Gateway">>;
reason(_) -> <<"OK">>.

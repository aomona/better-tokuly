%% HTTP transport and high-level RPC invocation for the Tokuly SDK.
%%
%% Connect protocol: `POST {baseUrl}/{Service}/{Method}` with protoJSON
%% bodies. Unary RPCs use `content-type: application/json`; server-streaming
%% RPCs use `content-type: application/connect+json` with Connect envelope
%% framing. Authentication is a Bearer token (fixed binary or zero-arity
%% fun) sent as `authorization: Bearer ...`.
%%
%% Async model: Erlang processes and message passing.
%%   - call/4,5 and stream_collect/4,5 block the caller and return tuples.
%%   - stream_each/6 decodes the stream incrementally and invokes
%%     Fun(Message, Acc) per message (no full buffering at the decode layer).
%%   - stream_async/4,5 spawns a worker that delivers
%%     {tokuly_stream, Ref, {data, Msg} | {done, Meta} | {error, Err}} to a
%%     caller pid as messages arrive.
-module(tokuly_client).
-export([new/1, base_url/1,
         call/4, call/5,
         stream_collect/4, stream_collect/5,
         stream_each/5, stream_each/6,
         stream_async/4, stream_async/5]).

-define(DEFAULT_TIMEOUT, 30000).
-define(FEED_CHUNK, 4096).

%% @doc Build a client config map. Required: base_url.
%% Optional: token (binary | fun(() -> binary() | undefined)),
%% timeout (ms, default 30000), client_platform (binary),
%% headers (map | [{K,V}]), validate (default true).
-spec new(map()) -> map().
new(Opts) when is_map(Opts) ->
    case maps:get(base_url, Opts, undefined) of
        undefined -> erlang:error({tokuly_error, base_url_required});
        <<>> -> erlang:error({tokuly_error, base_url_required});
        Base ->
            #{base_url => tokuly_connect:trim_base_url(Base),
              token => maps:get(token, Opts, undefined),
              timeout => maps:get(timeout, Opts, ?DEFAULT_TIMEOUT),
              client_platform => maybe_bin(maps:get(client_platform, Opts, undefined)),
              headers => maps:get(headers, Opts, #{}),
              validate => maps:get(validate, Opts, true)}
    end.

base_url(#{base_url := B}) -> B.

%% @doc Unary RPC: {ok, ResponseMap, Meta} | {error, TokulyError}.
call(Client, Service, Method, Request) ->
    call(Client, Service, Method, Request, #{}).

call(Client, Service0, Method0, Request, Opts) ->
    ensure_started(),
    Service = to_bin(Service0),
    Method = to_bin(Method0),
    case tokuly_catalog:path(Service, Method) of
        {error, unknown_rpc} ->
            {error, tokuly_error:from_validation({unknown_rpc, Service, Method})};
        {ok, Path} ->
            Req = case validate(Client, Opts) of
                      true -> tokuly_proto:validate_request(Service, Method, Request);
                      false -> {ok, Request}
                  end,
            case Req of
                {ok, Norm} -> do_post(Client, Opts, Path, Norm, unary);
                {error, _} = Err -> Err
            end
    end.

%% @doc Server-streaming RPC, collected: {ok, [Msg], Meta} | {error, Err}.
stream_collect(Client, Service, Method, Request) ->
    stream_collect(Client, Service, Method, Request, #{}).

stream_collect(Client, Service0, Method0, Request, Opts) ->
    case stream_each(Client, Service0, Method0, Request,
                     fun(Msg, Acc) -> [Msg | Acc] end,
                     Opts#{initial => []}) of
        {ok, Rev, Meta} -> {ok, lists:reverse(Rev), Meta};
        {error, _} = Err -> Err
    end.

%% @doc Server-streaming RPC with per-message callback.
%% Fun(MessageMap, Acc) -> NewAcc. Initial acc is Opts#{initial => X}.
stream_each(Client, Service, Method, Request, Fun) ->
    stream_each(Client, Service, Method, Request, Fun, #{}).

stream_each(Client, Service0, Method0, Request, Fun, Opts) when is_function(Fun, 2) ->
    ensure_started(),
    Service = to_bin(Service0),
    Method = to_bin(Method0),
    case tokuly_catalog:path(Service, Method) of
        {error, unknown_rpc} ->
            {error, tokuly_error:from_validation({unknown_rpc, Service, Method})};
        {ok, Path} ->
            Req = case validate(Client, Opts) of
                      true -> tokuly_proto:validate_request(Service, Method, Request);
                      false -> {ok, Request}
                  end,
            case Req of
                {ok, Norm} -> do_stream(Client, Opts, Path, Norm, Fun);
                {error, _} = Err -> Err
            end
    end.

%% @doc Spawn a worker streaming messages to CallerPid (default self()).
%% Returns {ok, Ref}; the caller receives:
%%   {tokuly_stream, Ref, {data, Msg}}, ..., {tokuly_stream, Ref, {done, Meta}}
%%   or {tokuly_stream, Ref, {error, Err}}.
stream_async(Client, Service, Method, Request) ->
    stream_async(Client, Service, Method, Request, #{}).

stream_async(Client, Service, Method, Request, Opts) ->
    Caller = maps:get(caller, Opts, self()),
    Ref = make_ref(),
    Fun = fun(Msg, _) -> Caller ! {tokuly_stream, Ref, {data, Msg}}, ok end,
    WorkerOpts = maps:remove(caller, Opts),
    spawn(fun() ->
                  case stream_each(Client, Service, Method, Request, Fun,
                                   WorkerOpts#{initial => ok}) of
                      {ok, _, Meta} -> Caller ! {tokuly_stream, Ref, {done, Meta}};
                      {error, Err} -> Caller ! {tokuly_stream, Ref, {error, Err}}
                  end
          end),
    {ok, Ref}.

%% ------------------------------------------------------------------
%% internals
%% ------------------------------------------------------------------

validate(Client, Opts) ->
    maps:get(validate, Opts, maps:get(validate, Client, true)).

timeout(Client, Opts) ->
    maps:get(timeout, Opts, maps:get(timeout, Client, ?DEFAULT_TIMEOUT)).

token(Client, Opts) ->
    case maps:get(token, Opts, maps:get(token, Client, undefined)) of
        undefined -> maps:get(token, Client, undefined);
        T -> T
    end.

extra_headers(Client, Opts) ->
    maps:merge(to_header_map(maps:get(headers, Client, #{})),
               to_header_map(maps:get(headers, Opts, #{}))).

platform(Client, Opts) ->
    case maps:get(client_platform, Opts, maps:get(client_platform, Client, undefined)) of
        undefined -> undefined;
        P -> maybe_bin(P)
    end.

do_post(Client, Opts, Path, Norm, _Kind) ->
    Base = maps:get(base_url, Client),
    Url = binary_to_list(<<Base/binary, Path/binary>>),
    Body = tokuly_json:encode(Norm),
    Headers = tokuly_connect:unary_headers(token(Client, Opts),
                                           platform(Client, Opts),
                                           extra_headers(Client, Opts)),
    T = timeout(Client, Opts),
    Req = {Url, tokuly_connect:to_header_list(Headers), "application/json", Body},
    case httpc:request(post, Req, [{timeout, T}, {connect_timeout, T}],
                       [{body_format, binary}]) of
        {ok, {{_, Status, _}, RespHeaders, RespBody}} ->
            tokuly_connect:parse_unary_response(Status, RespHeaders, RespBody);
        {error, Reason} ->
            {error, tokuly_error:from_transport(Reason)}
    end.

do_stream(Client, Opts, Path, Norm, Fun) ->
    Base = maps:get(base_url, Client),
    Url = binary_to_list(<<Base/binary, Path/binary>>),
    Body = tokuly_json:encode(Norm),
    Headers = tokuly_connect:stream_headers(token(Client, Opts),
                                            platform(Client, Opts),
                                            extra_headers(Client, Opts)),
    T = timeout(Client, Opts),
    Req = {Url, tokuly_connect:to_header_list(Headers), "application/connect+json", Body},
    case httpc:request(post, Req, [{timeout, T}, {connect_timeout, T}],
                       [{body_format, binary}]) of
        {ok, {{_, Status, _}, RespHeaders, RespBody}} ->
            H = to_header_list_map(RespHeaders),
            Meta0 = #{status => Status, headers => H,
                      reason => maps:get(<<"x-tokuly-error">>, H, undefined)},
            case Status >= 200 andalso Status < 300 of
                true -> decode_incremental(RespBody, Fun, maps:get(initial, Opts, undefined), Meta0);
                false -> {error, stream_http_error(Status, RespHeaders, RespBody, Meta0)}
            end;
        {error, Reason} ->
            {error, tokuly_error:from_transport(Reason)}
    end.

%% Decode through the incremental envelope parser in fixed-size slices so
%% the decode layer itself never needs the whole stream buffered, then
%% deliver each message to Fun as it completes.
decode_incremental(Body, Fun, Init, Meta0) ->
    Bin = to_bin(Body),
    try feed_slices(Bin, tokuly_connect:stream_new(), Fun, Init, []) of
        {St, Acc, Payloads} ->
            case tokuly_connect:stream_finish(St) of
                {ok, Trailer} ->
                    Meta = Meta0#{metadata => maps:get(metadata, Trailer, #{}),
                                  headers => maps:merge(maps:get(headers, Meta0),
                                                        maps:get(headers, Trailer, #{}))},
                    deliver(Payloads, Fun, Acc, Meta);
                {error, _} = Err ->
                    Err
            end
    catch
        throw:{stream_error, Why} -> {error, tokuly_error:from_transport(Why)}
    end.

feed_slices(<<>>, St, _Fun, Acc, Payloads) -> {St, Acc, Payloads};
feed_slices(Bin, St, Fun, Acc, Payloads) ->
    N = min(byte_size(Bin), ?FEED_CHUNK),
    <<Chunk:N/binary, Rest/binary>> = Bin,
    case tokuly_connect:stream_feed(St, Chunk) of
        {ok, St2, New} -> feed_slices(Rest, St2, Fun, Acc, Payloads ++ New);
        {error, Why} -> throw({stream_error, Why})
    end.

deliver(Payloads, Fun, Acc0, Meta) ->
    try
        Acc = lists:foldl(fun(P, A) ->
                                  case tokuly_json:decode(P) of
                                      {ok, M} -> Fun(M, A);
                                      {error, Why} -> throw(Why)
                                  end
                          end, Acc0, Payloads),
        {ok, Acc, Meta}
    catch
        throw:Why ->
            {error, tokuly_error:from_gateway(maps:get(status, Meta, 200),
                                              maps:get(headers, Meta, #{}),
                                              iolist_to_binary(io_lib:format("bad stream payload: ~p", [Why])))}
    end.

stream_http_error(Status, _RespHeaders, RespBody, Meta0) ->
    H = maps:get(headers, Meta0),
    case tokuly_json:decode(to_bin(RespBody)) of
        {ok, M} when is_map(M) ->
            case maps:is_key(<<"code">>, M) of
                true -> tokuly_error:from_connect(Status, H, M, maps:get(reason, Meta0));
                false -> tokuly_error:from_gateway(Status, H, to_bin(RespBody))
            end;
        _ -> tokuly_error:from_gateway(Status, H, to_bin(RespBody))
    end.

ensure_started() ->
    _ = application:ensure_all_started(inets),
    _ = application:ensure_all_started(ssl),
    ok.

to_header_map(M) when is_map(M) -> M;
to_header_map(L) when is_list(L) ->
    maps:from_list([{to_bin(K), to_bin(V)} || {K, V} <- L]);
to_header_map(_) -> #{}.

to_header_list_map(Headers) when is_list(Headers) ->
    maps:from_list([{string:lowercase(to_bin(K)), to_bin(V)} || {K, V} <- Headers]);
to_header_list_map(Headers) when is_map(Headers) -> Headers.

maybe_bin(undefined) -> undefined;
maybe_bin(B) when is_binary(B) -> B;
maybe_bin(L) when is_list(L) -> unicode:characters_to_binary(L);
maybe_bin(A) when is_atom(A) -> atom_to_binary(A, utf8).

to_bin(B) when is_binary(B) -> B;
to_bin(L) when is_list(L) -> unicode:characters_to_binary(L);
to_bin(A) when is_atom(A) -> atom_to_binary(A, utf8).

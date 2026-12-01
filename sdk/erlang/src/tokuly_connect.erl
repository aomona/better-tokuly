%% Connect protocol helpers: URLs, headers, response parsing and the
%% server-streaming envelope framing.
%%
%% Unary RPCs use Connect-JSON (`content-type: application/json`): the
%% request/response bodies are plain protoJSON objects.
%%
%% Server-streaming RPCs use the Connect streaming envelopes
%% (`content-type: application/connect+json`): the body is a sequence of
%% frames `<<Flags:8, Len:32/big, Payload:Len>>` where bit 0 of Flags marks
%% the trailer (end) frame. Data payloads are protoJSON messages; the
%% trailer payload is `{"metadata": {...}}` or
%% `{"error": {"code","message",...}, "metadata": {...}}`.
%%
%% The parser below is incremental: feed it arbitrary byte chunks with
%% feed/2 and it yields data payloads as they complete, so callers are not
%% forced to buffer a whole stream before decoding it.
-module(tokuly_connect).
-export([trim_base_url/1, url/3, unary_headers/3, stream_headers/3,
         to_header_list/1, find_header/2,
         parse_unary_response/3, parse_stream_body/1,
         stream_new/0, stream_feed/2, stream_finish/1,
         encode_envelope/2, encode_data_frame/1, encode_end_frame/1,
         encode_end_error/3, content_type_of/1]).

-define(CHUNK_HINT, 4096).

trim_base_url(Base) when is_binary(Base) ->
    re:replace(Base, "/+$", "", [{return, binary}]);
trim_base_url(Base) when is_list(Base) ->
    binary_to_list(trim_base_url(unicode:characters_to_binary(Base))).

%% @doc POST URL for {Service, Method}: {baseUrl}/{Service}/{Method}.
url(Base, Service, Method) ->
    B = trim_base_url(to_bin(Base)),
    <<B/binary, $/, (to_bin(Service))/binary, $/, (to_bin(Method))/binary>>.

unary_headers(Token, Platform, Extra) ->
    base_headers(Token, Platform, Extra, <<"application/json">>).

stream_headers(Token, Platform, Extra) ->
    base_headers(Token, Platform, Extra, <<"application/connect+json">>).

base_headers(Token, Platform, Extra, ContentType) ->
    Auth = case resolve_token(Token) of
               undefined -> [];
               <<>> -> [];
               T -> [{<<"authorization">>, <<"Bearer ", T/binary>>}]
           end,
    Plat = case Platform of
               undefined -> [];
               <<>> -> [];
               P -> [{<<"x-tokuly-client">>, to_bin(P)}]
           end,
    maps:to_list(maps:merge(#{<<"content-type">> => ContentType,
                              <<"connect-protocol-version">> => <<"1">>,
                              <<"accept">> => <<"application/json, application/connect+json">>},
                            maps:merge(maps:from_list(Plat ++ Auth), to_map(Extra)))).

resolve_token(undefined) -> undefined;
resolve_token(F) when is_function(F, 0) ->
    case F() of
        undefined -> undefined;
        <<>> -> undefined;
        B when is_binary(B) -> B;
        L when is_list(L) -> unicode:characters_to_binary(L);
        _ -> undefined
    end;
resolve_token(B) when is_binary(B) -> B;
resolve_token(L) when is_list(L) -> unicode:characters_to_binary(L);
resolve_token(_) -> undefined.

to_map(M) when is_map(M) -> M;
to_map(L) when is_list(L) ->
    maps:from_list([{lower_bin(K), to_bin(V)} || {K, V} <- L]);
to_map(_) -> #{}.

lower_bin(B) when is_binary(B) -> string:lowercase(B);
lower_bin(L) when is_list(L) -> string:lowercase(unicode:characters_to_binary(L));
lower_bin(A) when is_atom(A) -> atom_to_binary(A, utf8).

%% @doc Convert internal headers to the [{string(), string()}] httpc wants.
to_header_list(Headers) when is_map(Headers) ->
    to_header_list(maps:to_list(Headers));
to_header_list(Headers) when is_list(Headers) ->
    [{to_list(K), to_list(V)} || {K, V} <- Headers].

%% @doc Case-insensitive header lookup over httpc-style or map headers.
find_header(Headers, Name) when is_map(Headers) ->
    maps:get(lower_bin(Name), normalize_map(Headers), undefined);
find_header(Headers, Name) when is_list(Headers) ->
    Want = string:lowercase(to_list(Name)),
    case [{K, V} || {K, V} <- Headers, string:lowercase(to_list(K)) =:= Want] of
        [{_, V} | _] -> to_bin(V);
        [] -> undefined
    end.

normalize_map(M) ->
    maps:from_list([{lower_bin(K), to_bin(V)} || {K, V} <- maps:to_list(M)]).

content_type_of(Headers) ->
    case find_header(Headers, <<"content-type">>) of
        undefined -> <<>>;
        CT -> hd(binary:split(to_bin(CT), <<";">>))
    end.

%% @doc Parse a unary HTTP response into {ok, Map, Meta} | {error, Err}.
parse_unary_response(Status, RespHeaders, Body) ->
    H = to_header_map(RespHeaders),
    Reason = maps:get(<<"x-tokuly-error">>, H, undefined),
    Meta = #{status => Status, headers => H, reason => Reason},
    if Status >= 200 andalso Status < 300 ->
           case tokuly_json:decode(to_bin(Body)) of
               {ok, M} when is_map(M) -> {ok, M, Meta};
               {ok, Other} -> {ok, #{<<"value">> => Other}, Meta};
               {error, _Why} ->
                   {error, tokuly_error:from_gateway(Status, H, to_bin(Body))}
           end;
       true ->
           case tokuly_json:decode(to_bin(Body)) of
               {ok, M} when is_map(M) ->
                   case maps:is_key(<<"code">>, M) of
                       true -> {error, tokuly_error:from_connect(Status, H, M, Reason)};
                       false -> {error, tokuly_error:from_gateway(Status, H, to_bin(Body))}
                   end;
               _ ->
                   {error, tokuly_error:from_gateway(Status, H, to_bin(Body))}
           end
    end.

to_header_map(Headers) when is_map(Headers) -> normalize_map(Headers);
to_header_map(Headers) when is_list(Headers) ->
    maps:from_list([{lower_bin(K), to_bin(V)} || {K, V} <- Headers]).

%% @doc Decode a full streaming body (framed envelopes) without a callback.
%% Returns {ok, [MessageMap], Meta} | {error, Err}.
parse_stream_body(Body) ->
    St = stream_new(),
    case stream_feed(St, to_bin(Body)) of
        {ok, St2, Payloads} ->
            case stream_finish(St2) of
                {ok, Trailer} ->
                    decode_stream_payloads(Payloads, Trailer);
                {error, _} = Err ->
                    Err
            end;
        {error, _} = Err ->
            Err
    end.

decode_stream_payloads(Payloads, Trailer) ->
    try
        Msgs = [case tokuly_json:decode(P) of
                    {ok, M} -> M;
                    {error, Why} -> throw(Why)
                end || P <- Payloads],
        {ok, Msgs, Trailer}
    catch
        throw:Why -> {error, tokuly_error:from_gateway(
                                 maps:get(status, Trailer, 200),
                                 maps:get(headers, Trailer, #{}),
                                 iolist_to_binary(io_lib:format("bad stream payload: ~p", [Why])))}
    end.

%% @doc New incremental streaming parser state.
stream_new() -> #{buffer => <<>>, trailer => undefined, ended => false}.

%% @doc Feed a chunk; returns {ok, NewState, [DataPayloadBinary]}.
stream_feed(#{ended := true} = St, Chunk) ->
    case byte_size(to_bin(Chunk)) of
        0 -> {ok, St, []};
        _ -> {error, {stream_error, bytes_after_end_frame}}
    end;
stream_feed(#{buffer := Buf} = St, Chunk) ->
    drain(<<Buf/binary, (to_bin(Chunk))/binary>>, St, []).

drain(Buf, St, Acc) when byte_size(Buf) < 5 ->
    {ok, St#{buffer := Buf}, lists:reverse(Acc)};
drain(<<Flags:8, Len:32/big, Rest/binary>> = Buf, St, Acc) ->
    case byte_size(Rest) >= Len of
        false ->
            {ok, St#{buffer := Buf}, lists:reverse(Acc)};
        true ->
            <<Payload:Len/binary, Tail/binary>> = Rest,
            case Flags band 1 of
                0 ->
                    drain(Tail, St, [Payload | Acc]);
                _ ->
                    case parse_trailer(Payload) of
                        {ok, Trailer} ->
                            {ok, St#{buffer := Tail, trailer := Trailer, ended := true}, lists:reverse(Acc)};
                        {error, _} = Err ->
                            Err
                    end
            end
    end.

%% @doc Finish parsing: requires the end frame and no trailing bytes.
stream_finish(#{buffer := <<>>, trailer := Trailer}) when Trailer =/= undefined ->
    finalize_trailer(Trailer);
stream_finish(#{buffer := Buf, trailer := undefined}) when byte_size(Buf) > 0 ->
    {error, {stream_error, {truncated_frame, byte_size(Buf)}}};
stream_finish(#{trailer := undefined}) ->
    {error, {stream_error, missing_end_frame}};
stream_finish(#{buffer := Buf}) ->
    {error, {stream_error, {trailing_bytes, byte_size(Buf)}}}.

finalize_trailer(#{error := ErrInfo} = Trailer) ->
    Code = to_bin(maps:get(<<"code">>, ErrInfo, <<"unknown">>)),
    Msg = to_bin(maps:get(<<"message">>, ErrInfo, <<>>)),
    {error, tokuly_error:from_stream(Code, Msg, Trailer)};
finalize_trailer(Trailer) ->
    {ok, Trailer}.

parse_trailer(Payload) ->
    case tokuly_json:decode(Payload) of
        {ok, M} when is_map(M) ->
            Meta = to_header_map(maps:get(<<"metadata">>, M, #{})),
            Trailer0 = #{status => 200, headers => #{}, reason => undefined,
                         metadata => Meta},
            case maps:get(<<"error">>, M, undefined) of
                undefined -> {ok, Trailer0};
                E when is_map(E) -> {ok, Trailer0#{error => E}};
                _ -> {error, {stream_error, bad_end_frame}}
            end;
        {ok, _} ->
            {error, {stream_error, bad_end_frame}};
        {error, Why} ->
            {error, {stream_error, {bad_end_frame, Why}}}
    end.

%% @doc Encode one Connect envelope (test/mock helper and custom transports).
encode_envelope(Payload, IsTrailer) when is_binary(Payload) ->
    Flags = case IsTrailer of true -> 1; false -> 0 end,
    <<Flags:8, (byte_size(Payload)):32/big, Payload/binary>>;
encode_envelope(Payload, IsTrailer) ->
    encode_envelope(to_bin(Payload), IsTrailer).

encode_data_frame(MessageMap) ->
    encode_envelope(tokuly_json:encode(MessageMap), false).

encode_end_frame(Metadata) when is_map(Metadata) ->
    encode_envelope(tokuly_json:encode(#{<<"metadata">> => Metadata}), true).

encode_end_error(Code, Message, Metadata) ->
    encode_envelope(tokuly_json:encode(#{<<"error">> => #{<<"code">> => to_bin(Code),
                                                          <<"message">> => to_bin(Message)},
                                        <<"metadata">> => Metadata}), true).

to_bin(B) when is_binary(B) -> B;
to_bin(L) when is_list(L) -> unicode:characters_to_binary(L);
to_bin(A) when is_atom(A) -> atom_to_binary(A, utf8);
to_bin(I) when is_integer(I) -> integer_to_binary(I);
to_bin(M) when is_map(M) -> tokuly_json:encode(M).

to_list(B) when is_binary(B) -> binary_to_list(B);
to_list(L) when is_list(L) -> L;
to_list(A) when is_atom(A) -> atom_to_list(A).

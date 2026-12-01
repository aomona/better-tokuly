%% Minimal dependency-free JSON codec for the Tokuly SDK.
%%
%% protoJSON over Connect-JSON only needs objects (maps with binary keys),
%% arrays, strings, numbers, booleans and null. This module implements a
%% small, strict codec on top of OTP primitives so the SDK has zero Hex
%% dependencies and installs anywhere OTP 24+ runs.
%%
%% Conventions:
%%   - JSON objects map to Erlang maps with binary() keys (UTF-8).
%%   - JSON strings map to binary(). Erlang lists are JSON arrays, never
%%     strings: pass strings as binaries (or atoms for enum names, which are
%%     encoded as JSON strings).
%%   - JSON null maps to the atom null; true/false map to true/false.
%%   - Integers keep arbitrary precision; non-integral numbers map to float().
-module(tokuly_json).
-export([encode/1, decode/1]).

%% @doc Encode an Erlang term to a JSON binary. Map keys are sorted so
%% output is deterministic.
-spec encode(term()) -> binary().
encode(null) -> <<"null">>;
encode(true) -> <<"true">>;
encode(false) -> <<"false">>;
encode(I) when is_integer(I) -> integer_to_binary(I);
encode(F) when is_float(F) -> iolist_to_binary(io_lib:format("~p", [F]));
encode(A) when is_atom(A) -> encode_string(atom_to_binary(A, utf8));
encode(B) when is_binary(B) -> encode_string(B);
encode(L) when is_list(L) -> encode_array(L);
encode(M) when is_map(M) -> encode_object(M);
encode(T) when is_tuple(T) -> erlang:error({json_encode_error, {unsupported_type, tuple}}).

encode_array(Items) ->
    <<$[, (join([encode(I) || I <- Items], $,))/binary, $]>>.

encode_object(Map) ->
    Pairs = lists:sort([{to_key(K), K} || K <- maps:keys(Map)]),
    Encoded = [begin
                   V = maps:get(K, Map),
                   <<(encode_string(SK))/binary, $:, (encode(V))/binary>>
               end || {SK, K} <- Pairs],
    <<${, (join(Encoded, $,))/binary, $}>>.

to_key(K) when is_binary(K) -> K;
to_key(K) when is_atom(K) -> atom_to_binary(K, utf8);
to_key(K) when is_list(K) -> unicode:characters_to_binary(K);
to_key(K) -> erlang:error({json_encode_error, {unsupported_key, K}}).

join([], _) -> <<>>;
join([H | T], Sep) -> iolist_to_binary([H, [[Sep, X] || X <- T]]).

encode_string(Bin) when is_binary(Bin) ->
    Valid = case unicode:characters_to_list(Bin) of
                {error, _, _} -> erlang:error({json_encode_error, invalid_utf8});
                {incomplete, _, _} -> erlang:error({json_encode_error, invalid_utf8});
                Chars -> Chars
            end,
    iolist_to_binary([$",
                      [escape_char(C) || C <- Valid],
                      $"]).

escape_char($") -> [$\\, $"];
escape_char($\\) -> [$\\, $\\];
escape_char($\n) -> [$\\, $n];
escape_char($\r) -> [$\\, $r];
escape_char($\t) -> [$\\, $t];
escape_char($\b) -> [$\\, $b];
escape_char($\f) -> [$\\, $f];
escape_char(C) when C < 16#20 -> io_lib:format("\\u~4.16.0B", [C]);
escape_char(C) -> unicode:characters_to_binary([C]).

%% @doc Decode a JSON binary. Returns {ok, Term} | {error, {invalid_json, term()}}.
-spec decode(binary() | list()) -> {ok, term()} | {error, {invalid_json, term()}}.
decode(Bin) when is_list(Bin) -> decode(unicode:characters_to_binary(Bin));
decode(Bin) when is_binary(Bin) ->
    try
        {Value, Rest} = parse_value(skip_ws(Bin)),
        case skip_ws(Rest) of
            <<>> -> {ok, Value};
            Extra -> {error, {invalid_json, {trailing_bytes, Extra}}}
        end
    catch
        throw:{json_error, Reason} -> {error, {invalid_json, Reason}};
        error:Reason -> {error, {invalid_json, Reason}}
    end.

skip_ws(<<C, Rest/binary>>) when C =:= $\s; C =:= $\t; C =:= $\n; C =:= $\r ->
    skip_ws(Rest);
skip_ws(Bin) -> Bin.

parse_value(<<${, Rest/binary>>) -> parse_object(skip_ws(Rest), #{});
parse_value(<<$[, Rest/binary>>) -> parse_array(skip_ws(Rest), []);
parse_value(<<$", Rest/binary>>) -> parse_string(Rest, []);
parse_value(<<$t, $r, $u, $e, Rest/binary>>) -> {true, Rest};
parse_value(<<$f, $a, $l, $s, $e, Rest/binary>>) -> {false, Rest};
parse_value(<<$n, $u, $l, $l, Rest/binary>>) -> {null, Rest};
parse_value(<<C, _/binary>> = Bin) when C =:= $- orelse (C >= $0 andalso C =< $9) ->
    parse_number(Bin);
parse_value(<<>>) -> throw({json_error, unexpected_end});
parse_value(<<C, _/binary>>) -> throw({json_error, {unexpected_char, C}}).

parse_object(<<$}, Rest/binary>>, Acc) -> {Acc, Rest};
parse_object(Bin, Acc) ->
    {Key, Rest0} = case parse_value(Bin) of
                       {K, R} when is_binary(K) -> {K, R};
                       _ -> throw({json_error, object_key_not_string})
                   end,
    Rest1 = case skip_ws(Rest0) of
                <<$:, AfterColon/binary>> -> skip_ws(AfterColon);
                _ -> throw({json_error, missing_colon})
            end,
    {Value, Rest2} = parse_value(Rest1),
    Acc2 = maps:put(Key, Value, Acc),
    case skip_ws(Rest2) of
        <<$,, AfterComma/binary>> ->
            parse_object(skip_ws(AfterComma), Acc2);
        <<$}, AfterClose/binary>> ->
            {Acc2, AfterClose};
        _ ->
            throw({json_error, object_terminator})
    end.

parse_array(<<$], Rest/binary>>, Acc) -> {lists:reverse(Acc), Rest};
parse_array(Bin, Acc) ->
    {Value, Rest0} = parse_value(Bin),
    case skip_ws(Rest0) of
        <<$,, AfterComma/binary>> -> parse_array(skip_ws(AfterComma), [Value | Acc]);
        <<$], AfterClose/binary>> -> {lists:reverse([Value | Acc]), AfterClose};
        _ -> throw({json_error, array_terminator})
    end.

parse_string(Bin, Acc) -> parse_string_chars(Bin, Acc).

parse_string_chars(<<$", Rest/binary>>, Acc) ->
    {unicode:characters_to_binary(lists:reverse(Acc)), Rest};
parse_string_chars(<<$\\, Esc, Rest/binary>>, Acc) ->
    case Esc of
        $" -> parse_string_chars(Rest, [$" | Acc]);
        $\\ -> parse_string_chars(Rest, [$\\ | Acc]);
        $/ -> parse_string_chars(Rest, [$/ | Acc]);
        $b -> parse_string_chars(Rest, [8 | Acc]);
        $f -> parse_string_chars(Rest, [12 | Acc]);
        $n -> parse_string_chars(Rest, [10 | Acc]);
        $r -> parse_string_chars(Rest, [13 | Acc]);
        $t -> parse_string_chars(Rest, [9 | Acc]);
        $u -> parse_unicode_escape(Rest, Acc);
        _ -> throw({json_error, {bad_escape, Esc}})
    end;
parse_string_chars(<<C, _/binary>>, _) when C < 16#20 ->
    throw({json_error, unescaped_control});
parse_string_chars(<<C/utf8, Rest/binary>>, Acc) ->
    parse_string_chars(Rest, [C | Acc]);
parse_string_chars(<<_, _/binary>>, _) ->
    throw({json_error, invalid_utf8_in_string});
parse_string_chars(<<>>, _) ->
    throw({json_error, unterminated_string}).

parse_unicode_escape(<<H1, H2, H3, H4, Rest/binary>>, Acc) ->
    CP = hex4(H1, H2, H3, H4),
    if CP >= 16#D800 andalso CP =< 16#DBFF ->
           case Rest of
               <<$\\, $u, L1, L2, L3, L4, Rest2/binary>> ->
                   Lo = hex4(L1, L2, L3, L4),
                   if Lo >= 16#DC00 andalso Lo =< 16#DFFF ->
                          Full = 16#10000 + ((CP - 16#D800) bsl 10) + (Lo - 16#DC00),
                          parse_string_chars(Rest2, [Full | Acc]);
                      true ->
                          throw({json_error, lone_high_surrogate})
                   end;
               _ ->
                   throw({json_error, lone_high_surrogate})
           end;
       CP >= 16#DC00 andalso CP =< 16#DFFF ->
           throw({json_error, lone_low_surrogate});
       true ->
           parse_string_chars(Rest, [CP | Acc])
    end;
parse_unicode_escape(_, _) ->
    throw({json_error, truncated_unicode_escape}).

hex4(A, B, C, D) ->
    (hex1(A) bsl 12) bor (hex1(B) bsl 8) bor (hex1(C) bsl 4) bor hex1(D).

hex1(C) when C >= $0 andalso C =< $9 -> C - $0;
hex1(C) when C >= $a andalso C =< $f -> C - $a + 10;
hex1(C) when C >= $A andalso C =< $F -> C - $A + 10;
hex1(_) -> throw({json_error, bad_hex}).

parse_number(Bin) ->
    {Tok, Rest} = take_number(Bin, <<>>),
    {classify_number(Tok), Rest}.

take_number(<<C, Rest/binary>>, Acc) when C >= $0 andalso C =< $9;
                                              C =:= $-; C =:= $+;
                                              C =:= $.; C =:= $e; C =:= $E ->
    take_number(Rest, <<Acc/binary, C>>);
take_number(Bin, Acc) when byte_size(Acc) > 0 -> {Acc, Bin};
take_number(_, _) -> throw({json_error, bad_number}).

classify_number(Tok) ->
    %% Strict JSON: no leading zeros ("01" is invalid).
    case Tok of
        <<$0, D, _/binary>> when D >= $0 andalso D =< $9 ->
            throw({json_error, {bad_number, Tok}});
        <<$-, $0, D, _/binary>> when D >= $0 andalso D =< $9 ->
            throw({json_error, {bad_number, Tok}});
        _ -> ok
    end,
    HasFrac = binary:match(Tok, [<<".">>, <<"e">>, <<"E">>]) =/= nomatch,
    if not HasFrac ->
           try binary_to_integer(Tok)
           catch error:_ -> throw({json_error, {bad_number, Tok}})
           end;
       true ->
           Normal = case binary:match(Tok, <<".">>) of
                        nomatch ->
                            %% "1e3" -> "1.0e3" so list_to_float/1 accepts it.
                            re:replace(Tok, "([eE])", ".0\\1", [{return, binary}]);
                        _ ->
                            Tok
                    end,
           try list_to_float(binary_to_list(Normal))
           catch error:_ -> throw({json_error, {bad_number, Tok}})
           end
    end.

%% Descriptor-driven request validation and protoJSON normalization.
%%
%% The Tokuly API surface (3006 messages) is described by the generated
%% tokuly_types module, which comes straight from the protobuf
%% FileDescriptorSet via sdk/ir/api.json -- this module never parses
%% .proto text. Before a request is sent:
%%   1. atom/list keys become binaries,
%%   2. snake_case field names are rewritten to their protoJSON lowerCamelCase
%%      jsonName (both spellings are accepted from callers),
%%   3. null/undefined values are dropped (field left unset),
%%   4. int64/uint64 integers are stringified (protoJSON represents them as
%%      JSON strings),
%%   5. unknown fields, real-oneof conflicts and mistyped values are
%%      reported instead of being sent.
%% Well-known types (google.protobuf.*) pass through untouched, and enum
%% values are passed through as strings so new server-side values keep
%% working with older SDKs.
-module(tokuly_proto).
-export([validate_request/3, normalize/2, message_info/1]).

%% @doc Validate + normalize a request map for {Service, Method}.
%% Returns {ok, NormalizedMap} | {error, TokulyError}.
validate_request(Service, Method, Request) ->
    case tokuly_catalog:request_type(Service, Method) of
        {ok, ReqType} -> normalize(ReqType, Request);
        {error, unknown_rpc} = Err -> {error, tokuly_error:from_validation(Err)}
    end.

message_info(Message) -> tokuly_types:message(to_bin(Message)).

%% @doc Normalize a map against a message type.
normalize(Message, Request) when is_map(Request) ->
    case tokuly_types:message(to_bin(Message)) of
        {ok, Info} ->
            #{fields := Fields} = Info,
            ByJson = maps:from_list([{J, F} || {J, _, _, _, _, _} = F <- Fields]),
            ByName = maps:from_list([{N, F} || {_, N, _, _, _, _} = F <- Fields]),
            {ok, RealGroups} = tokuly_types:real_oneofs(to_bin(Message)),
            try
                Norm = maps:fold(fun(K, V, Acc) ->
                                         case normalize_key(K, ByJson, ByName) of
                                             {ok, JKey, Field} ->
                                                 normalize_field(JKey, Field, V, Acc);
                                             skip ->
                                                 Acc
                                         end
                                 end, #{}, Request),
                check_oneofs(RealGroups, Norm),
                {ok, Norm}
            catch
                throw:{validation, Reason} ->
                    {error, tokuly_error:from_validation(Reason)}
            end;
        {error, _} = Err ->
            {error, tokuly_error:from_validation(Err)}
    end;
normalize(Message, Request) ->
    {error, tokuly_error:from_validation({bad_request, Message, Request})}.

normalize_key(K, ByJson, ByName) ->
    B = to_key_bin(K),
    case maps:find(B, ByJson) of
        {ok, {_, _, _, _, _, _} = Field} -> {ok, B, Field};
        error ->
            case maps:find(B, ByName) of
                {ok, {J, _, _, _, _, _} = Field} -> {ok, J, Field};
                error -> throw({validation, {unknown_field, B}})
            end
    end.

%% null/undefined mean "leave unset" and are dropped.
normalize_field(_, _, null, Acc) -> Acc;
normalize_field(_, _, undefined, Acc) -> Acc;
normalize_field(JKey, {_, _, _, Card, Kind, Opts}, V, Acc) ->
    NV = normalize_value(Card, Kind, Opts, V, [JKey]),
    maps:put(JKey, NV, Acc).

normalize_value(repeated, Kind, Opts, V, Path) when is_list(V) ->
    [normalize_single(Kind, Opts, E, Path) || E <- V];
normalize_value(repeated, _Kind, _Opts, V, _Path) ->
    throw({validation, {expected_array, V}});
normalize_value(optional, Kind, Opts, V, Path) ->
    normalize_single(Kind, Opts, V, Path).

normalize_single(<<"string">>, _, V, _) when is_binary(V) -> V;
normalize_single(<<"string">>, _, V, _) when is_list(V) -> unicode:characters_to_binary(V);
normalize_single(<<"string">>, _, V, _) when is_atom(V) -> atom_to_binary(V, utf8);
normalize_single(<<"string">>, _, V, _) -> throw({validation, {bad_type, string, V}});
normalize_single(<<"bytes">>, _, V, _) when is_binary(V) -> V;
normalize_single(<<"bytes">>, _, V, _) when is_list(V) -> unicode:characters_to_binary(V);
normalize_single(<<"bytes">>, _, V, _) -> throw({validation, {bad_type, bytes, V}});
normalize_single(<<"bool">>, _, V, _) when is_boolean(V) -> V;
normalize_single(<<"bool">>, _, V, _) -> throw({validation, {bad_type, bool, V}});
normalize_single(Kind, _, V, _) when Kind =:= <<"int32">>; Kind =:= <<"uint32">> ->
    case V of
        I when is_integer(I) -> I;
        B when is_binary(B) -> parse_int(B);
        L when is_list(L) -> parse_int(unicode:characters_to_binary(L));
        _ -> throw({validation, {bad_type, Kind, V}})
    end;
normalize_single(Kind, _, V, _) when Kind =:= <<"int64">>; Kind =:= <<"uint64">> ->
    %% protoJSON encodes 64-bit integers as JSON strings.
    case V of
        I when is_integer(I) -> integer_to_binary(I);
        B when is_binary(B) -> B;
        L when is_list(L) -> unicode:characters_to_binary(L);
        _ -> throw({validation, {bad_type, Kind, V}})
    end;
normalize_single(Kind, _, V, _) when Kind =:= <<"double">>; Kind =:= <<"float">> ->
    case V of
        N when is_number(N) -> N;
        _ -> throw({validation, {bad_type, Kind, V}})
    end;
normalize_single(<<"enum">>, _Opts, V, _Path) ->
    %% Enum strings pass through (forward compatible); only the type is checked.
    case V of
        B when is_binary(B) -> B;
        L when is_list(L) -> unicode:characters_to_binary(L);
        A when is_atom(A) -> atom_to_binary(A, utf8);
        I when is_integer(I) -> I;
        _ -> throw({validation, {bad_type, enum, V}})
    end;
normalize_single(<<"message">>, Opts, V, Path) ->
    case proplists:get_value(type_name, Opts, undefined) of
        undefined -> throw({validation, {message_without_type, V}});
        Type ->
            case is_wkt(Type) of
                true -> V;
                false ->
                    case proplists:get_value(map_entry, Opts, false) of
                        true -> normalize_map_value(Type, V, Path);
                        false -> normalize_message_value(Type, V, Path)
                    end
            end
    end;
normalize_single(Kind, _, V, _) ->
    throw({validation, {unknown_kind, Kind, V}}).

parse_int(B) ->
    try binary_to_integer(B)
    catch error:_ -> throw({validation, {bad_integer, B}})
    end.

is_wkt(<<"google.protobuf.", _/binary>>) -> true;
is_wkt(_) -> false.

normalize_message_value(Type, V, Path) when is_map(V) ->
    case normalize(Type, V) of
        {ok, N} -> N;
        {error, Err} -> throw({validation, {nested, Path, Err}})
    end;
normalize_message_value(Type, V, _Path) ->
    throw({validation, {expected_object, Type, V}}).

%% map<K,V> fields arrive as JSON objects; validate each value when the
%% entry's value type is a message, otherwise pass through.
normalize_map_value(EntryType, V, Path) when is_map(V) ->
    ValueType = case tokuly_types:message(EntryType) of
                    {ok, #{fields := Fs}} ->
                        ValueTypes = [proplists:get_value(type_name, O, undefined)
                                      || {<<"value">>, _, _, _, _, O} <- Fs],
                        Known = [TName || TName <- ValueTypes, TName =/= undefined],
                        case Known of [Single] -> Single; _ -> undefined end;
                    _ -> undefined
                end,
    case ValueType of
        undefined -> V;
        VT ->
            case is_wkt(VT) of
                true -> V;
                false -> maps:map(fun(_K, EV) -> normalize_message_value(VT, EV, Path) end, V)
            end
    end;
normalize_map_value(EntryType, V, _Path) ->
    throw({validation, {expected_map_object, EntryType, V}}).

%% Only real oneofs constrain exclusivity; synthetic "_field" oneofs that
%% back proto3 optional fields are excluded by tokuly_types:real_oneofs/1.
check_oneofs(RealGroups, Norm) ->
    lists:foreach(fun({Oneof, Members}) ->
                          Present = [M || M <- Members, maps:is_key(M, Norm)],
                          case Present of
                              [_] -> ok;
                              [] -> ok;
                              [_ | _] -> throw({validation, {oneof_conflict, Oneof, Present}})
                          end
                  end, RealGroups).

to_key_bin(K) when is_binary(K) -> K;
to_key_bin(K) when is_list(K) -> unicode:characters_to_binary(K);
to_key_bin(K) when is_atom(K) -> atom_to_binary(K, utf8);
to_key_bin(K) -> throw({validation, {bad_key, K}}).

to_bin(B) when is_binary(B) -> B;
to_bin(L) when is_list(L) -> unicode:characters_to_binary(L);
to_bin(A) when is_atom(A) -> atom_to_binary(A, utf8).

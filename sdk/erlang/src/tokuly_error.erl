%% Shared error representation for the Tokuly SDK.
%%
%% Every failure surfaces as `{error, TokulyError}` where TokulyError is a
%% map that always carries `kind` and `message`, and preserves the
%% wire details required by sdk/README.md: HTTP status, Connect code,
%% details, response metadata/headers, `x-tokuly-error` reason and any
%% non-JSON raw body.
-module(tokuly_error).
-export([kind/1, code/1, message/1, reason/1, status/1, details/1,
         headers/1, raw_body/1, format/1,
         from_connect/4, from_gateway/3, from_transport/1, from_validation/1,
         from_stream/3]).

kind(#{kind := K}) -> K;
kind(_) -> unknown.

code(#{code := C}) -> C;
code(_) -> undefined.

message(#{message := M}) when is_binary(M) -> M;
message(#{message := M}) when is_list(M) -> unicode:characters_to_binary(M);
message(_) -> <<"unknown error">>.

reason(#{reason := R}) -> R;
reason(_) -> undefined.

status(#{status := S}) -> S;
status(_) -> undefined.

details(#{details := D}) -> D;
details(_) -> [].

headers(#{headers := H}) -> H;
headers(_) -> #{}.

raw_body(#{raw_body := B}) -> B;
raw_body(_) -> undefined.

%% @doc One-line human readable summary, e.g.
%% "connect_error resource_exhausted (429): too many handle checks [RATE_LIMITED]".
-spec format(map()) -> binary().
format(Err) when is_map(Err) ->
    K = atom_to_binary(kind(Err), utf8),
    Parts = [K]
        ++ case code(Err) of undefined -> []; C -> [C] end
        ++ case status(Err) of undefined -> []; S -> [integer_to_binary(S)] end,
    Head = join_bin(Parts, <<" ">>),
    WithMsg = <<Head/binary, ": ", (message(Err))/binary>>,
    case reason(Err) of
        undefined -> WithMsg;
        R -> <<WithMsg/binary, " [", R/binary, "]">>
    end.

join_bin([], _) -> <<>>;
join_bin([H | T], Sep) ->
    lists:foldl(fun(X, Acc) -> <<Acc/binary, Sep/binary, X/binary>> end, H, T).

%% @doc Connect JSON error body (HTTP 4xx/5xx with {"code","message","details"}).
from_connect(Status, RespHeaders, #{<<"code">> := Code} = Body, Reason) ->
    #{kind => connect_error,
      status => Status,
      code => to_bin(Code),
      message => to_bin(maps:get(<<"message">>, Body, <<>>)),
      details => maps:get(<<"details">>, Body, []),
      reason => Reason,
      headers => RespHeaders};
from_connect(Status, RespHeaders, _Body, Reason) ->
    #{kind => connect_error,
      status => Status,
      code => <<"unknown">>,
      message => <<"unparseable Connect error body">>,
      details => [],
      reason => Reason,
      headers => RespHeaders}.

%% @doc Non-JSON gateway/proxy error: keep status + raw body.
from_gateway(Status, RespHeaders, RawBody) ->
    #{kind => gateway_error,
      status => Status,
      code => <<"unavailable">>,
      message => <<"non-JSON error response">>,
      details => [],
      reason => header_reason(RespHeaders),
      headers => RespHeaders,
      raw_body => RawBody}.

%% @doc Local transport failure (connection refused, timeout, ...).
from_transport(Reason) ->
    #{kind => transport_error,
      code => <<"unavailable">>,
      message => iolist_to_binary(io_lib:format("~p", [Reason])),
      details => [],
      reason => undefined}.

%% @doc Descriptor-driven request validation failure.
from_validation(Reason) ->
    #{kind => validation_error,
      code => <<"invalid_argument">>,
      message => iolist_to_binary(io_lib:format("~p", [Reason])),
      details => [],
      reason => undefined}.

%% @doc Error carried by a server-streaming end frame.
from_stream(Code, Msg, Meta) ->
    #{kind => stream_error,
      status => maps:get(status, Meta, undefined),
      code => to_bin(Code),
      message => to_bin(Msg),
      details => maps:get(details, Meta, []),
      reason => maps:get(reason, Meta, undefined),
      headers => maps:get(headers, Meta, #{})}.

header_reason(Headers) ->
    maps:get(<<"x-tokuly-error">>, Headers, undefined).

to_bin(B) when is_binary(B) -> B;
to_bin(L) when is_list(L) -> unicode:characters_to_binary(L);
to_bin(A) when is_atom(A) -> atom_to_binary(A, utf8);
to_bin(_) -> <<>>.

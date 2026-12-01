%% Top-level facade for the Tokuly Erlang SDK (Tier 2 dynamic SDK).
%%
%% Requests and responses are protoJSON maps with binary keys, validated
%% against descriptor tables generated from the protobuf FileDescriptorSet
%% (see tokuly_types / tokuly_catalog). For typed per-service clients use
%% the generated tokuly_identity_v1_auth_service style modules, e.g.
%% tokuly_identity_v1_auth_service:sign_in/2,3.
-module(tokuly).
-export([new/1, call/4, call/5,
         stream/4, stream/5, stream_each/6, stream_async/5,
         services/0, service_info/1, rpcs/1, version/0, descriptor_sha256/0]).

%% @doc Build a client: tokuly:new(#{base_url => <<"https://api.example.com">>,
%%                                  token => <<"...">>}).
new(Opts) -> tokuly_client:new(Opts).

%% @doc Unary RPC by fully-qualified service/method names.
call(Client, Service, Method, Request) ->
    tokuly_client:call(Client, Service, Method, Request).

call(Client, Service, Method, Request, Opts) ->
    tokuly_client:call(Client, Service, Method, Request, Opts).

%% @doc Server-streaming RPC, collected into a list.
stream(Client, Service, Method, Request) ->
    tokuly_client:stream_collect(Client, Service, Method, Request).

stream(Client, Service, Method, Request, Opts) ->
    tokuly_client:stream_collect(Client, Service, Method, Request, Opts).

%% @doc Server-streaming RPC with Fun(Message, Acc) per message.
stream_each(Client, Service, Method, Request, Fun, Opts) ->
    tokuly_client:stream_each(Client, Service, Method, Request, Fun, Opts).

%% @doc Server-streaming RPC delivered as {tokuly_stream, Ref, Event}
%% messages to Caller (Opts#{caller => Pid}, default self()).
stream_async(Client, Service, Method, Request, Opts) ->
    tokuly_client:stream_async(Client, Service, Method, Request, Opts).

services() -> tokuly_catalog:services().
service_info(Service) -> tokuly_catalog:service(Service).
rpcs(Service) -> tokuly_catalog:rpcs(Service).

version() -> <<"0.1.0">>.
descriptor_sha256() -> tokuly_catalog:descriptor_sha256().

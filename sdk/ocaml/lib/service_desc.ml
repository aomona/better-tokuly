(** Service/method descriptor types shared by the registry and clients. *)

(** RPC interaction shape. The Tokuly API currently uses unary RPCs plus a
    small number of server-streaming RPCs; no client/bidi streaming exists. *)
type rpc_kind = Unary | Server_streaming

type method_desc = {
  name : string;
  camel_name : string;
  path : string;
  kind : rpc_kind;
  request_type : string;
  response_type : string;
}

type t = {
  full_name : string;
  domain : string;
  version : string;
  methods : method_desc list;
}

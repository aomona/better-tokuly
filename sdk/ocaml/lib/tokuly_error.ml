(** Connect/network error representation.

    A failed RPC is never returned as a normal response value: [call] and
    [call_stream] raise {!Tokuly_error} so that callers are forced to handle
    failures in the language-idiomatic way. Nothing the server sent is lost:
    HTTP status, Connect [code]/[message]/[details], response headers and the
    machine-readable [x-tokuly-error] reason are all preserved. *)

type t = {
  http_status : int;
  code : string;
  message : string;
  details : Yojson.Safe.t list;
  metadata : (string * string) list;
  tokuly_reason : string option;
  raw_body : string option;
}

exception Tokuly_error of t

let make ?(details = []) ?(metadata = []) ?tokuly_reason ?raw_body ~http_status
    ~code ~message () =
  { http_status; code; message; details; metadata; tokuly_reason; raw_body }

let to_string e =
  let reason =
    match e.tokuly_reason with None -> "" | Some r -> Printf.sprintf " reason=%s" r
  in
  Printf.sprintf "Tokuly_error(status=%d code=%s message=%s%s)" e.http_status
    e.code e.message reason

(** Best-effort Connect code for transports that never produced one
    (plain HTTP gateway failures). *)
let code_of_http_status status =
  match status with
  | 400 -> "invalid_argument"
  | 401 -> "unauthenticated"
  | 403 -> "permission_denied"
  | 404 -> "unimplemented"
  | 409 -> "already_exists"
  | 429 -> "resource_exhausted"
  | 502 | 503 | 504 -> "unavailable"
  | _ -> "unknown"

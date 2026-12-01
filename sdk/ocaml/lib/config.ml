(** Client configuration: endpoint, credentials and per-request metadata. *)

type t = {
  base_url : string;
  get_token : unit -> string option;
  timeout_ms : int option;
  client_platform : string option;
  extra_headers : (string * string) list;
}

let trim_trailing_slash s =
  let n = String.length s in
  let rec drop i = if i > 0 && s.[i - 1] = '/' then drop (i - 1) else i in
  String.sub s 0 (drop n)

(** [make ~base_url ?access_token ?token_provider ?timeout_ms
    ?client_platform ?extra_headers ()]

    Either a fixed [access_token] string or a [token_provider] thunk may be
    given; when both are present the provider wins. The SDK sends
    [Authorization: Bearer <token>] but never refreshes or rotates tokens. *)
let make ~base_url ?access_token ?token_provider ?timeout_ms ?client_platform
    ?(extra_headers = []) () =
  if base_url = "" then invalid_arg "Tokuly.Config.make: base_url is required";
  let get_token =
    match token_provider with
    | Some f -> f
    | None -> (fun () -> access_token)
  in
  {
    base_url = trim_trailing_slash base_url;
    get_token;
    timeout_ms;
    client_platform;
    extra_headers;
  }

let url_for config path = config.base_url ^ path

(** Headers sent on every RPC: Connect version marker, bearer token when
    configured, client platform tag and caller-supplied extra headers. *)
let headers_for config ~content_type =
  let h = [ ("content-type", content_type); ("connect-protocol-version", "1") ] in
  let h =
    match config.get_token () with
    | None -> h
    | Some tok when tok = "" -> h
    | Some tok -> ("authorization", "Bearer " ^ tok) :: h
  in
  let h =
    match config.client_platform with
    | None -> h
    | Some p -> ("x-tokuly-client", p) :: h
  in
  h @ config.extra_headers

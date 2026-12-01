(** High-level Tokuly client: unary calls and server-streaming calls over
    the Connect JSON protocol.

    Requests and responses are [Yojson.Safe.t] protoJSON values, so every
    RPC is callable without hand-written message types;
    field shapes are checked against descriptor tables before sending
    (disable with [~validate:false] for a pure pass-through escape hatch).
    Failures raise {!Tokuly_error.Tokuly_error}. *)

exception Invalid_request of string

type t = { config : Config.t; transport : (module Transport.TRANSPORT) }

let make ?(transport = (module Transport.Auto : Transport.TRANSPORT)) config =
  { config; transport }

let find_method ~service ~method_name =
  let open Service_desc in
  let svc =
    List.find_opt
      (fun s -> s.full_name = service)
      Services_gen.registry
  in
  match svc with
  | None -> raise (Invalid_request ("unknown service " ^ service))
  | Some s -> (
      match List.find_opt (fun m -> m.name = method_name) s.methods with
      | None ->
          raise
            (Invalid_request
               ("unknown method " ^ service ^ "/" ^ method_name))
      | Some m -> m)

(** Unary RPC. Returns the decoded protoJSON response object. *)
let call ?(validate = true) c ~service ~method_name ~request =
  let (module T : Transport.TRANSPORT) = c.transport in
  let desc = find_method ~service ~method_name in
  (match desc.Service_desc.kind with
  | Service_desc.Server_streaming ->
      raise
        (Invalid_request
           (service ^ "/" ^ method_name ^ " is server-streaming; use call_stream"))
  | Service_desc.Unary -> ());
  if validate then (
    match Validate.validate_message desc.Service_desc.request_type request with
    | Ok () -> ()
    | Error msg -> raise (Invalid_request (service ^ "/" ^ method_name ^ ": " ^ msg)));
  let url = Config.url_for c.config desc.Service_desc.path in
  let headers = Config.headers_for c.config ~content_type:"application/json" in
  let head, body =
    T.post ~url ~headers ~body:(Connect.encode_body request)
  in
  let status = (head.Transport.status : int) in
  match Connect.decode_unary ~status ~headers:head.Transport.headers ~body with
  | Ok json -> json
  | Error e -> raise (Tokuly_error.Tokuly_error e)

(** Server-streaming RPC. [on_message] is invoked incrementally per data
    frame as bytes arrive; a terminal stream error raises
    {!Tokuly_error.Tokuly_error}. *)
let call_stream ?(validate = true) c ~service ~method_name ~request ~on_message =
  let (module T : Transport.TRANSPORT) = c.transport in
  let desc = find_method ~service ~method_name in
  (match desc.Service_desc.kind with
  | Service_desc.Unary ->
      raise
        (Invalid_request (service ^ "/" ^ method_name ^ " is unary; use call"))
  | Service_desc.Server_streaming -> ());
  if validate then (
    match Validate.validate_message desc.Service_desc.request_type request with
    | Ok () -> ()
    | Error msg -> raise (Invalid_request (service ^ "/" ^ method_name ^ ": " ^ msg)));
  let url = Config.url_for c.config desc.Service_desc.path in
  let headers = Config.headers_for c.config ~content_type:"application/connect+json" in
  let decoder = Connect.make_decoder () in
  let head_ref = ref None in
  let buffered = Buffer.create 1024 in
  let end_error = ref None in
  let on_data chunk =
    Buffer.add_string buffered chunk;
    let metadata =
      match !head_ref with
      | None -> []
      | Some (h : Transport.head) -> Connect.normalize_headers h.Transport.headers
    in
    List.iter
      (fun (frame : Connect.frame) ->
        match frame with
        | Connect.Data json -> on_message json
        | Connect.End { error; _ } -> end_error := error)
      (Connect.feed decoder ~metadata chunk)
  in
  T.post_stream ~url ~headers
    ~body:(Connect.encode_body request)
    ~on_head:(fun head -> head_ref := Some head)
    ~on_data;
  match !head_ref with
  | None ->
      raise
        (Tokuly_error.Tokuly_error
           (Tokuly_error.make ~http_status:0 ~code:"unavailable"
              ~message:"no response from server" ()))
  | Some head ->
      if head.Transport.status < 200 || head.Transport.status > 299 then
        match
          Connect.decode_unary ~status:head.Transport.status
            ~headers:head.Transport.headers ~body:(Buffer.contents buffered)
        with
        | Ok _ ->
            raise
              (Tokuly_error.Tokuly_error
                 (Tokuly_error.make ~http_status:head.Transport.status
                    ~code:"unknown" ~message:"stream failed" ()))
        | Error e -> raise (Tokuly_error.Tokuly_error e)
      else
        (match !end_error with
        | Some e -> raise (Tokuly_error.Tokuly_error e)
        | None -> ())

(** Collecting convenience wrapper over {!call_stream}. *)
let call_stream_list ?(validate = true) c ~service ~method_name ~request =
  let acc = ref [] in
  call_stream ~validate c ~service ~method_name ~request ~on_message:(fun m ->
      acc := m :: !acc);
  List.rev !acc

(** Connect protocol wire handling: unary JSON bodies and the streaming
    envelope framing.

    Unary Connect+JSON responses carry the message (or the [{code, message,
    details}] error object) directly as the HTTP body. Server-streaming
    Connect responses instead send a sequence of envelopes::

      flags(1 byte) || length(4 bytes big-endian) || payload(length bytes)

    with flags [0x00] for data frames and [0x02] for the end-stream frame.
    The end payload is [{}] (or [{"metadata": ...}]) on success and
    [{"error": {"code": ..., "message": ...}}] when the stream failed.

    [Decoder] is incremental: feed it arbitrary network chunks and it emits
    complete frames, keeping the partial tail buffered. Streaming therefore
    never needs the whole response in memory at once. *)

let lowercase s = String.lowercase_ascii s

let normalize_headers headers =
  List.map (fun (k, v) -> (lowercase k, v)) headers

let find_header headers name =
  let target = lowercase name in
  let rec loop = function
    | [] -> None
    | (k, v) :: rest -> if lowercase k = target then Some v else loop rest
  in
  loop headers

let encode_body (json : Yojson.Safe.t) = Yojson.Safe.to_string json

let parse_json_opt body =
  if body = "" then Some (`Assoc [])
  else (try Some (Yojson.Safe.from_string body) with _ -> None)

let yojson_string_member obj key =
  match obj with
  | `Assoc kvs -> (
      match List.assoc_opt key kvs with Some (`String s) -> s | _ -> "")
  | _ -> ""

let yojson_list_member obj key =
  match obj with
  | `Assoc kvs -> (
      match List.assoc_opt key kvs with Some (`List l) -> l | _ -> [])
  | _ -> []

(** Decode a unary response. [status] and [headers] are the HTTP response
    head, [body] the full response body. *)
let decode_unary ~status ~headers ~body :
    (Yojson.Safe.t, Tokuly_error.t) result =
  let metadata = normalize_headers headers in
  let tokuly_reason = find_header headers "x-tokuly-error" in
  if status >= 200 && status <= 299 then
    match parse_json_opt body with
    | Some json -> Ok json
    | None ->
        Error
          (Tokuly_error.make ~http_status:status ~code:"unknown"
             ~message:("invalid JSON in success response: " ^ body)
             ~metadata ?tokuly_reason ~raw_body:body ())
  else
    match parse_json_opt body with
    | Some (`Assoc _ as json) as some_json ->
        let code = yojson_string_member json "code" in
        let message = yojson_string_member json "message" in
        let details = yojson_list_member json "details" in
        let has_shape =
          match some_json with
          | Some (`Assoc kvs) -> List.mem_assoc "code" kvs || List.mem_assoc "message" kvs
          | _ -> false
        in
        if has_shape then
          Error
            (Tokuly_error.make ~http_status:status
               ~code:(if code = "" then Tokuly_error.code_of_http_status status else code)
               ~message ~details ~metadata ?tokuly_reason ())
        else
          Error
            (Tokuly_error.make ~http_status:status
               ~code:(Tokuly_error.code_of_http_status status)
               ~message:body ~metadata ?tokuly_reason ~raw_body:body ())
    | _ ->
        Error
          (Tokuly_error.make ~http_status:status
             ~code:(Tokuly_error.code_of_http_status status)
             ~message:body ~metadata ?tokuly_reason ~raw_body:body ())

type stream_end = { error : Tokuly_error.t option; metadata : (string * string) list }

type frame = Data of Yojson.Safe.t | End of stream_end

type decoder = { mutable buf : bytes; mutable len : int }

let make_decoder () = { buf = Bytes.create 4096; len = 0 }

let decoder_pending d = d.len

let ensure_capacity d needed =
  let cap = Bytes.length d.buf in
  if needed > cap then (
    let cap2 = max needed (cap * 2) in
    let b = Bytes.create cap2 in
    Bytes.blit d.buf 0 b 0 d.len;
    d.buf <- b)

let frame_of_envelope ~metadata flags payload =
  if flags land 0x02 <> 0 then
    let json =
      if payload = "" then `Assoc []
      else (try Yojson.Safe.from_string payload with _ -> `Assoc [])
    in
    let err =
      match json with
      | `Assoc kvs -> (
          match List.assoc_opt "error" kvs with
          | Some (`Assoc _ as e) ->
              let code = yojson_string_member e "code" in
              let message = yojson_string_member e "message" in
              if code = "" && message = "" then None
              else
                Some
                  (Tokuly_error.make ~http_status:200
                     ~code:(if code = "" then "unknown" else code)
                     ~message
                     ~details:(yojson_list_member e "details")
                     ~metadata ())
          | _ -> None)
      | _ -> None
    in
    End { error = err; metadata }
  else
    let json =
      if payload = "" then `Assoc []
      else (try Yojson.Safe.from_string payload with _ -> `Assoc [])
    in
    Data json

(** Feed one network chunk; returns the complete frames it finishes. *)
let feed d ~metadata chunk : frame list =
  let n = String.length chunk in
  ensure_capacity d (d.len + n);
  Bytes.blit_string chunk 0 d.buf d.len n;
  d.len <- d.len + n;
  let out = ref [] in
  let rec loop () =
    if d.len >= 5 then (
      let flags = Char.code (Bytes.get d.buf 0) in
      let mlen =
        (Char.code (Bytes.get d.buf 1) lsl 24)
        lor (Char.code (Bytes.get d.buf 2) lsl 16)
        lor (Char.code (Bytes.get d.buf 3) lsl 8)
        lor Char.code (Bytes.get d.buf 4)
      in
      if mlen < 0 || mlen > 64 * 1024 * 1024 then (
        (* corrupt framing: drop the buffer rather than looping forever *)
        d.len <- 0)
      else if d.len >= 5 + mlen then (
        let payload = Bytes.sub_string d.buf 5 mlen in
        let rest = d.len - 5 - mlen in
        Bytes.blit d.buf (5 + mlen) d.buf 0 rest;
        d.len <- rest;
        out := frame_of_envelope ~metadata flags payload :: !out;
        loop ()))
  in
  loop ();
  List.rev !out

(** Envelope encoder (used by tests and the mock server contract). *)
let encode_envelope ~flags payload =
  let n = String.length payload in
  let b = Bytes.create (5 + n) in
  Bytes.set b 0 (Char.chr (flags land 0xff));
  Bytes.set b 1 (Char.chr ((n lsr 24) land 0xff));
  Bytes.set b 2 (Char.chr ((n lsr 16) land 0xff));
  Bytes.set b 3 (Char.chr ((n lsr 8) land 0xff));
  Bytes.set b 4 (Char.chr (n land 0xff));
  Bytes.blit_string payload 0 b 5 n;
  Bytes.unsafe_to_string b

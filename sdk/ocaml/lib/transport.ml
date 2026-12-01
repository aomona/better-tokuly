(** HTTP transports. The client is functor-free on purpose: a transport is
    just a first-class module matching {!TRANSPORT}, so tests inject fakes
    and production code picks stdlib sockets (plain http) or curl (https).

    Every transport speaks plain HTTP/1.1 with [Content-Length] (or
    close-delimited / chunked decoding on reads) and therefore needs no
    third-party OCaml dependencies. *)

type head = { status : int; headers : (string * string) list }

module type TRANSPORT = sig
  (** Blocking unary POST. Returns the response head and full body. *)
  val post : url:string -> headers:(string * string) list -> body:string -> head * string

  (** Blocking streaming POST. [on_head] fires once the response head is
      parsed; [on_data] fires incrementally as body chunks arrive. *)
  val post_stream :
    url:string ->
    headers:(string * string) list ->
    body:string ->
    on_head:(head -> unit) ->
    on_data:(string -> unit) ->
    unit
end

let parse_url url =
  let fail () = invalid_arg ("Tokuly.Transport: bad url " ^ url) in
  let scheme_end =
    try String.index url ':' with Not_found -> fail ()
  in
  let scheme = String.sub url 0 scheme_end in
  let rest = String.sub url (scheme_end + 1) (String.length url - scheme_end - 1) in
  if String.length rest < 2 || rest.[0] <> '/' || rest.[1] <> '/' then fail ();
  let hostpath = String.sub rest 2 (String.length rest - 2) in
  let slash =
    try Some (String.index hostpath '/') with Not_found -> None
  in
  let hostport, path =
    match slash with
    | None -> (hostpath, "/")
    | Some i ->
        ( String.sub hostpath 0 i,
          String.sub hostpath i (String.length hostpath - i) )
  in
  let colon =
    try Some (String.rindex hostport ':') with Not_found -> None
  in
  let host, port =
    match colon with
    | None -> (hostport, if scheme = "https" then 443 else 80)
    | Some i -> (
        try
          ( String.sub hostport 0 i,
            int_of_string
              (String.sub hostport (i + 1) (String.length hostport - i - 1)) )
        with Failure _ -> fail ())
  in
  if host = "" then fail ();
  (scheme, host, port, path)

let read_status_line line =
  try
    let sp = String.index line ' ' in
    let rest = String.sub line (sp + 1) (String.length line - sp - 1) in
    let sp2 = try String.index rest ' ' with Not_found -> String.length rest in
    int_of_string (String.sub rest 0 sp2)
  with _ -> -1

let split_header line =
  try
    let i = String.index line ':' in
    Some
      ( String.lowercase_ascii (String.trim (String.sub line 0 i)),
        String.trim (String.sub line (i + 1) (String.length line - i - 1)) )
  with Not_found -> None

let is_chunked headers =
  match List.assoc_opt "transfer-encoding" headers with
  | Some v ->
      let v = String.lowercase_ascii v in
      let rec has_chunk i =
        if i + 7 > String.length v then false
        else if String.sub v i 7 = "chunked" then true
        else has_chunk (i + 1)
      in
      has_chunk 0
  | None -> false

let content_length headers =
  match List.assoc_opt "content-length" headers with
  | None -> None
  | Some v -> (try Some (int_of_string (String.trim v)) with Failure _ -> None)

module Unix_http : TRANSPORT = struct
  let with_socket host port timeout_ms f =
    let ai =
      (Unix.getaddrinfo host (string_of_int port) [ Unix.AI_SOCKTYPE Unix.SOCK_STREAM ])
      |> List.find_opt (fun (a : Unix.addr_info) -> a.ai_family = Unix.PF_INET)
      |> fun opt ->
      match opt with
      | Some a -> a
      | None ->
          (Unix.getaddrinfo host (string_of_int port) [ Unix.AI_SOCKTYPE Unix.SOCK_STREAM ]
            : Unix.addr_info list)
          |> List.hd
    in
    let fd = Unix.socket ai.ai_family Unix.SOCK_STREAM 0 in
    (try
       (match timeout_ms with
       | None -> Unix.connect fd ai.ai_addr
       | Some ms ->
           Unix.set_nonblock fd;
           (try Unix.connect fd ai.ai_addr
            with Unix.Unix_error ((Unix.EINPROGRESS | Unix.EALREADY), _, _) -> ());
           let t = float_of_int ms /. 1000.0 in
           let _, writable, _ = Unix.select [] [ fd ] [] t in
           if writable = [] then (
             Unix.close fd;
             raise
               (Tokuly_error.Tokuly_error
                  (Tokuly_error.make ~http_status:0 ~code:"unavailable"
                     ~message:("connect timed out: " ^ host) ())));
           (match Unix.getsockopt_error fd with
           | None -> ()
           | Some _ ->
               Unix.close fd;
               raise
                 (Tokuly_error.Tokuly_error
                    (Tokuly_error.make ~http_status:0 ~code:"unavailable"
                       ~message:("connect failed: " ^ host) ())));
           Unix.clear_nonblock fd);
       let r = f fd in
       (try Unix.shutdown fd Unix.SHUTDOWN_SEND with _ -> ());
       r
     with e ->
       (try Unix.close fd with _ -> ());
       raise e)

  let send_request oc path host headers body =
    Printf.fprintf oc "POST %s HTTP/1.1\r\n" path;
    Printf.fprintf oc "Host: %s\r\n" host;
    List.iter (fun (k, v) -> Printf.fprintf oc "%s: %s\r\n" k v) headers;
    Printf.fprintf oc "Content-Length: %d\r\n" (String.length body);
    Printf.fprintf oc "Connection: close\r\n";
    Printf.fprintf oc "\r\n";
    output_string oc body;
    flush oc

  let read_line ic =
    let b = Buffer.create 128 in
    let rec loop () =
      match input_char ic with
      | '\n' -> Buffer.contents b
      | '\r' -> loop ()
      | c ->
          Buffer.add_char b c;
          loop ()
    in
    try loop () with End_of_file -> Buffer.contents b

  let read_head ic =
    let status = read_status_line (read_line ic) in
    let rec headers acc =
      let line = read_line ic in
      if line = "" then List.rev acc
      else
        match split_header line with
        | None -> headers acc
        | Some h -> headers (h :: acc)
    in
    { status; headers = headers [] }

  let read_exactly ic n on_data =
    let buf = Bytes.create 8192 in
    let remaining = ref n in
    while !remaining > 0 do
      let want = min !remaining 8192 in
      let got = input ic buf 0 want in
      if got = 0 then remaining := 0
      else (
        (match on_data with None -> () | Some f -> f (Bytes.sub_string buf 0 got));
        remaining := !remaining - got)
    done

  let read_until_close ic on_data =
    let buf = Bytes.create 8192 in
    let rec loop () =
      match input ic buf 0 8192 with
      | 0 -> ()
      | got ->
          (match on_data with None -> () | Some f -> f (Bytes.sub_string buf 0 got));
          loop ()
      | exception End_of_file -> ()
    in
    loop ()

  let read_chunked ic on_data =
    let rec loop () =
      let line = String.trim (read_line ic) in
      let hex =
        try
          let semi = String.index line ';' in
          String.sub line 0 semi
        with Not_found -> line
      in
      let size = try int_of_string ("0x" ^ hex) with Failure _ -> 0 in
      if size = 0 then (
        ignore (read_line ic);
        ())
      else (
        read_exactly ic size on_data;
        ignore (read_line ic);
        loop ())
    in
    loop ()

  let do_post ~stream url headers body on_head on_data timeout_ms =
    let scheme, host, port, path = parse_url url in
    if scheme <> "http" then
      raise
        (Tokuly_error.Tokuly_error
           (Tokuly_error.make ~http_status:0 ~code:"unimplemented"
              ~message:
                ("Unix_http supports http:// only; use Curl for " ^ scheme ^ ":// URLs")
              ()));
    with_socket host port timeout_ms (fun fd ->
        let oc = Unix.out_channel_of_descr fd in
        let ic = Unix.in_channel_of_descr fd in
        send_request oc path host headers body;
        let head = read_head ic in
        on_head head;
        if stream then (
          (if is_chunked head.headers then read_chunked ic (Some on_data)
           else
             match content_length head.headers with
             | Some n -> read_exactly ic n (Some on_data)
             | None -> read_until_close ic (Some on_data));
          (try close_in_noerr ic with _ -> ());
          (try close_out_noerr oc with _ -> ());
          `Streamed)
        else
          let acc = ref [] in
          let collect s = acc := s :: !acc in
          (if is_chunked head.headers then read_chunked ic (Some collect)
           else
             match content_length head.headers with
             | Some n -> read_exactly ic n (Some collect)
             | None -> read_until_close ic (Some collect));
          (try close_in_noerr ic with _ -> ());
          (try close_out_noerr oc with _ -> ());
          `Body (List.rev !acc |> String.concat ""))

  let post ~url ~headers ~body =
    let head_ref = ref None in
    let result =
      do_post ~stream:false url headers body
        (fun head -> head_ref := Some head)
        (fun _ -> ())
        None
    in
    match result with
    | `Body s -> (
        match !head_ref with Some head -> (head, s) | None -> assert false)
    | `Streamed -> assert false

  let post_stream ~url ~headers ~body ~on_head ~on_data =
    match do_post ~stream:true url headers body on_head on_data None with
    | `Streamed -> ()
    | `Body _ -> assert false
end

module Curl : TRANSPORT = struct
  let curl_available =
    lazy
      (try Sys.command "curl --version >/dev/null 2>&1" = 0
       with _ -> false)

  let check () =
    if not (Lazy.force curl_available) then
      raise
        (Tokuly_error.Tokuly_error
           (Tokuly_error.make ~http_status:0 ~code:"unimplemented"
              ~message:"curl binary not found; cannot reach https:// endpoints" ()))

  let shell_quote s =
    "'" ^ String.concat "'\\''" (String.split_on_char '\'' s) ^ "'"

  let with_tmpfile f =
    let path = Filename.temp_file "tokuly" ".tmp" in
    try
      let r = f path in
      (try Sys.remove path with _ -> ());
      r
    with e ->
      (try Sys.remove path with _ -> ());
      raise e

  let read_file path =
    let ic = open_in_bin path in
    let n = in_channel_length ic in
    let s = Bytes.create n in
    really_input ic s 0 n;
    close_in ic;
    Bytes.unsafe_to_string s

  let parse_head_dump dump =
    (* -D prints every response head incl. proxy CONNECT lines; use the last. *)
    let lines = String.split_on_char '\n' dump in
    let last_status = ref (-1) in
    let last_headers = ref [] in
    let cur_status = ref (-1) in
    let cur_headers = ref [] in
    let flush () =
      if !cur_status >= 0 then (
        last_status := !cur_status;
        last_headers := List.rev !cur_headers)
    in
    List.iter
      (fun raw ->
        let line = String.trim raw in
        if line = "" then flush ()
        else if String.length line >= 5 && String.sub line 0 5 = "HTTP/" then
          cur_status := read_status_line line
        else
          match split_header line with
          | None -> ()
          | Some h -> cur_headers := h :: !cur_headers)
      lines;
    flush ();
    { status = !last_status; headers = !last_headers }

  let common_args ~timeout_ms url headers =
    let t =
      match timeout_ms with
      | None -> ""
      | Some ms -> Printf.sprintf " --max-time %d" ((ms + 999) / 1000)
    in
    Printf.sprintf "curl -sS -N%s -X POST %s %s" t
      (String.concat " "
         (List.map (fun (k, v) -> "-H " ^ shell_quote (k ^ ": " ^ v)) headers))
      (shell_quote url)

  let post ~url ~headers ~body =
    check ();
    with_tmpfile (fun head_path ->
        with_tmpfile (fun body_path ->
            with_tmpfile (fun req_path ->
                let oc = open_out_bin req_path in
                output_string oc body;
                close_out oc;
                let cmd =
                  Printf.sprintf "%s --data-binary @%s -D %s -o %s"
                    (common_args ~timeout_ms:None url headers)
                    (shell_quote req_path) (shell_quote head_path)
                    (shell_quote body_path)
                in
                let rc = Sys.command cmd in
                if rc <> 0 then
                  raise
                    (Tokuly_error.Tokuly_error
                       (Tokuly_error.make ~http_status:0 ~code:"unavailable"
                          ~message:("curl failed with exit " ^ string_of_int rc)
                          ()));
                let head = parse_head_dump (read_file head_path) in
                let resp = read_file body_path in
                (head, resp))))

  let post_stream ~url ~headers ~body ~on_head ~on_data =
    check ();
    with_tmpfile (fun head_path ->
        with_tmpfile (fun req_path ->
            let oc = open_out_bin req_path in
            output_string oc body;
            close_out oc;
            let cmd =
              Printf.sprintf "%s --data-binary @%s -D %s" (common_args ~timeout_ms:None url headers)
                (shell_quote req_path) (shell_quote head_path)
            in
            let ic = Unix.open_process_in cmd in
            let buf = Bytes.create 16384 in
            (try
               while true do
                 let got = input ic buf 0 16384 in
                 if got = 0 then raise End_of_file;
                 on_data (Bytes.sub_string buf 0 got)
               done
             with End_of_file -> ());
            let _ = Unix.close_process_in ic in
            let head = parse_head_dump (read_file head_path) in
            on_head head))
end

(** Default transport: stdlib sockets for http://, curl subprocess for
    anything else (notably https://). *)
module Auto : TRANSPORT = struct
  let is_http url =
    String.length url >= 7 && String.sub url 0 7 = "http://"

  let post ~url ~headers ~body =
    if is_http url then Unix_http.post ~url ~headers ~body
    else Curl.post ~url ~headers ~body

  let post_stream ~url ~headers ~body ~on_head ~on_data =
    if is_http url then Unix_http.post_stream ~url ~headers ~body ~on_head ~on_data
    else Curl.post_stream ~url ~headers ~body ~on_head ~on_data
end

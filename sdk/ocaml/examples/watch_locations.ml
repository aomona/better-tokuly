(** Minimal example: consume a server-streaming RPC incrementally.

    Usage:
      TOKULY_BASE_URL=http://127.0.0.1:18080 \
        dune exec examples/watch_locations.exe

    Each location frame is printed as soon as its envelope arrives; the
    client never buffers the whole stream. *)

let getenv_opt name = try Some (Sys.getenv name) with Not_found -> None

let () =
  let base_url =
    match getenv_opt "TOKULY_BASE_URL" with
    | Some u -> u
    | None -> "https://tokuly.example"
  in
  let config =
    Config.make ~base_url ?access_token:(getenv_opt "TOKULY_ACCESS_TOKEN")
      ~client_platform:"ocaml-example" ()
  in
  let client = Client.make config in
  try
    Clients_gen.Geo_V1_LocationService.watch_friend_locations client
      ~request:(`Assoc []) ~on_message:(fun frame ->
        print_string (Yojson.Safe.to_string frame);
        print_newline ();
        flush stdout)
  with
  | Tokuly_error.Tokuly_error e ->
      Printf.eprintf "Stream ended with error: %s\n" (Tokuly_error.to_string e);
      exit 1
  | Client.Invalid_request msg ->
      Printf.eprintf "Invalid request: %s\n" msg;
      exit 1

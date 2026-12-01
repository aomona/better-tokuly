(** Minimal example: fetch auth capabilities (unary RPC).

    Usage:
      dune exec examples/get_auth_capabilities.exe
      TOKULY_BASE_URL=http://127.0.0.1:18080 TOKULY_ACCESS_TOKEN=demo \
        dune exec examples/get_auth_capabilities.exe

    Point it at the mock server from test/mock_server.py to see a full
    round trip without real credentials. *)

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
    let caps =
      Clients_gen.Identity_V1_AuthService.get_auth_capabilities client
        ~request:(`Assoc [])
    in
    print_string (Yojson.Safe.pretty_to_string caps);
    print_newline ()
  with
  | Tokuly_error.Tokuly_error e ->
      Printf.eprintf "Tokuly error: %s\n" (Tokuly_error.to_string e);
      exit 1
  | Client.Invalid_request msg ->
      Printf.eprintf "Invalid request: %s\n" msg;
      exit 1

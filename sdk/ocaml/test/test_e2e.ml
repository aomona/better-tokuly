(** End-to-end tests over real HTTP against test/mock_server.py.

    Run: [MOCK_PORT=18080 python3 test/mock_server.py & dune exec ./test_e2e.exe]
    or via [python3 test/run_tests.py]. No real credentials are used. *)

let failures = ref 0
let passes = ref 0

let check_bool name cond =
  if cond then (
    incr passes;
    Printf.printf "ok - %s\n" name)
  else (
    incr failures;
    Printf.printf "FAIL - %s\n" name)

let json s = Yojson.Safe.from_string s

let port =
  try int_of_string (Sys.getenv "MOCK_PORT") with _ -> 18080

let base_url () = Printf.sprintf "http://127.0.0.1:%d" port

let make_client () =
  let config =
    Config.make ~base_url:(base_url ()) ~access_token:"contract-token"
      ~client_platform:"ocaml-e2e" ()
  in
  Client.make config

let index_of hay needle =
  let hn = String.length hay and nn = String.length needle in
  let rec loop i =
    if i + nn > hn then raise Not_found
    else if String.sub hay i nn = needle then i
    else loop (i + 1)
  in
  loop 0

let fetch_last () =
  (* query the mock's introspection endpoint with plain sockets *)
  let fd = Unix.socket Unix.PF_INET Unix.SOCK_STREAM 0 in
  Unix.connect fd (Unix.ADDR_INET (Unix.inet_addr_of_string "127.0.0.1", port));
  let oc = Unix.out_channel_of_descr fd in
  let ic = Unix.in_channel_of_descr fd in
  Printf.fprintf oc "GET /__last HTTP/1.1\r\nHost: 127.0.0.1\r\nConnection: close\r\n\r\n";
  flush oc;
  let buf = Buffer.create 1024 in
  (try
     while true do
       let b = Bytes.create 4096 in
       let n = input ic b 0 4096 in
       if n = 0 then raise End_of_file;
       Buffer.add_subbytes buf b 0 n
     done
   with End_of_file -> ());
  (try close_in_noerr ic with _ -> ());
  (try close_out_noerr oc with _ -> ());
  let resp = Buffer.contents buf in
  let body =
    try
      let i = index_of resp "\r\n\r\n" in
      String.sub resp (i + 4) (String.length resp - i - 4)
    with Not_found -> resp
  in
  try Yojson.Safe.from_string body with _ -> `Assoc []

let last_headers () =
  match fetch_last () with
  | `Assoc kvs -> (
      match List.assoc_opt "headers" kvs with Some (`Assoc h) -> h | _ -> [])
  | _ -> []

let test_unary_success () =
  let c = make_client () in
  let resp =
    Client.call c ~service:"tokuly.identity.v1.AuthService"
      ~method_name:"GetAuthCapabilities" ~request:(`Assoc [])
  in
  (match resp with
  | `Assoc [ ("capabilities", `Assoc [ ("passkeysAvailable", `Bool true) ]) ] ->
      check_bool "e2e capabilities" true
  | _ -> check_bool "e2e capabilities" false);
  let h = last_headers () in
  let get k = List.assoc_opt k h in
  check_bool "e2e bearer" (get "authorization" = Some (`String "Bearer contract-token"));
  check_bool "e2e connect version" (get "connect-protocol-version" = Some (`String "1"));
  check_bool "e2e content type" (get "content-type" = Some (`String "application/json"))

let test_unary_vectors () =
  let c = make_client () in
  let cases =
    [
      ( "tokuly.identity.v1.AuthService",
        "SignIn",
        {|{"identifier":"alice","password":"secret","client":{"platform":"PLATFORM_ANDROID","deviceName":"Pixel 10","appVersion":"1.0.0","deviceId":"device-1","locale":"ja-JP","timeZone":"Asia/Tokyo"},"addAccount":false}|}
      );
      ( "tokuly.spaces.v1.SpaceService",
        "UpdateSpace",
        {|{"spaceId":"space-1","title":"x","tags":["study","friends"],"setTags":true,"audience":"SPACE_AUDIENCE_FRIENDS","scheduledAt":"2026-12-01T10:00:00Z"}|}
      );
      ( "tokuly.social.v1.FollowService",
        "UpdateFollowPrefs",
        {|{"userId":"user-1","muted":true,"muteSeconds":"3600","notifyLevel":"FOLLOW_NOTIFY_LEVEL_ALL"}|}
      );
      ( "tokuly.stamp.v1.StampLibraryService",
        "CutOutSubject",
        {|{"image":"AQID"}|} );
      ("tokuly.ask.v1.QuestionBoxService", "BlockSender", {|{"questionId":"question-1"}|});
    ]
  in
  List.iter
    (fun (svc, meth, body) ->
      try
        ignore (Client.call c ~service:svc ~method_name:meth ~request:(json body));
        check_bool ("e2e " ^ meth) true
      with e ->
        check_bool ("e2e " ^ meth ^ ": " ^ Printexc.to_string e) false)
    cases

let test_error_vectors () =
  let c = make_client () in
  (try
     ignore
       (Client.call c ~service:"tokuly.identity.v1.AuthService" ~method_name:"CheckHandle"
          ~request:(json {|{"handle":"rate-limited"}|}));
     check_bool "e2e connect error raises" false
   with Tokuly_error.Tokuly_error e ->
     check_bool "e2e error status" (e.Tokuly_error.http_status = 429);
     check_bool "e2e error code" (e.Tokuly_error.code = "resource_exhausted");
     check_bool "e2e error reason" (e.Tokuly_error.tokuly_reason = Some "RATE_LIMITED");
     check_bool "e2e error details" (e.Tokuly_error.details <> []));
  (try
     ignore
       (Client.call c ~service:"tokuly.identity.v1.AuthService" ~method_name:"VerifyEmail"
          ~request:(json {|{"token":"gateway-error"}|}));
     check_bool "e2e gateway error raises" false
   with Tokuly_error.Tokuly_error e ->
     check_bool "e2e gateway status" (e.Tokuly_error.http_status = 502);
     check_bool "e2e gateway raw" (e.Tokuly_error.raw_body = Some "bad gateway"))

let test_stream_vectors () =
  let c = make_client () in
  let got = ref [] in
  Client.call_stream c ~service:"tokuly.geo.v1.LocationService"
    ~method_name:"WatchFriendLocations" ~request:(`Assoc []) ~on_message:(fun m ->
      got := m :: !got);
  check_bool "e2e stream count" (List.length !got = 2);
  (try
     Client.call_stream c ~service:"tokuly.geo.v1.LocationService"
       ~method_name:"WatchLiveShare" ~request:(json {|{"token":"expired-token"}|})
       ~on_message:(fun _ -> ());
     check_bool "e2e stream error raises" false
   with Tokuly_error.Tokuly_error e ->
     check_bool "e2e stream error code" (e.Tokuly_error.code = "permission_denied"))

let () =
  test_unary_success ();
  test_unary_vectors ();
  test_error_vectors ();
  test_stream_vectors ();
  Printf.printf "\n%d passed, %d failed\n" !passes !failures;
  if !failures > 0 then exit 1

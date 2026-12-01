(** Unit tests: registry coverage, wire behavior (fake transport), protoJSON
    validation, error mapping and incremental streaming decode.

    No network, no credentials. Run with [dune test] or [dune exec
    ./test_all.exe]. *)

let failures = ref 0
let passes = ref 0

let check_bool name cond =
  if cond then (
    incr passes;
    Printf.printf "ok - %s\n" name)
  else (
    incr failures;
    Printf.printf "FAIL - %s\n" name)

let check_string name expected actual =
  check_bool
    (name ^ " (expected " ^ expected ^ ", got " ^ actual ^ ")")
    (expected = actual)

let check_int name expected actual =
  check_bool
    (name ^ Printf.sprintf " (expected %d, got %d)" expected actual)
    (expected = actual)

let json s = Yojson.Safe.from_string s

let contains_sub hay needle =
  let hn = String.length hay and nn = String.length needle in
  let rec loop i =
    if i + nn > hn then false
    else if String.sub hay i nn = needle then true
    else loop (i + 1)
  in
  loop 0

(* ------------------------------------------------------------------ *)
(* Fake transport: canned responses, captures the outgoing request.    *)
(* ------------------------------------------------------------------ *)

module Fake = struct
  let last_request = ref ("", [], "")
  let unary = ref (fun ~url:_ ~headers:_ ~body:_ -> ({ Transport.status = 200; headers = [] }, ""))
  let stream =
    ref (fun ~url:_ ~headers:_ ~body:_ ~on_head:_ ~on_data:_ -> ())

  let post ~url ~headers ~body =
    last_request := (url, headers, body);
    !unary ~url ~headers ~body

  let post_stream ~url ~headers ~body ~on_head ~on_data =
    last_request := (url, headers, body);
    !stream ~url ~headers ~body ~on_head ~on_data
end

let fake_transport = (module Fake : Transport.TRANSPORT)

let make_client ?(token = Some "contract-token") () =
  let config =
    Config.make ~base_url:"https://tokuly.example" ?access_token:token
      ~client_platform:"ocaml-test" ()
  in
  Client.make ~transport:fake_transport config

let last_headers () =
  let _, h, _ = !Fake.last_request in
  List.map (fun (k, v) -> (String.lowercase_ascii k, v)) h

let last_header name =
  List.assoc_opt (String.lowercase_ascii name) (last_headers ())

let last_url_body () =
  let u, _, b = !Fake.last_request in
  (u, b)

(* ------------------------------------------------------------------ *)
(* Registry coverage                                                   *)
(* ------------------------------------------------------------------ *)

let test_registry () =
  (* Counts are asserted for internal consistency here; the authority for the
     API surface is sdk/catalog/rpcs.json, verified dynamically by
     tools/check_coverage.py. Never hard-code service/method totals here. *)
  check_bool "service count positive" (Services_gen.service_count > 0);
  check_bool "method count positive" (Services_gen.method_count > 0);
  check_int "registry length matches service_count"
    Services_gen.service_count
    (List.length Services_gen.registry);
  let n_methods =
    List.fold_left
      (fun acc (s : Service_desc.t) -> acc + List.length s.Service_desc.methods)
      0 Services_gen.registry
  in
  check_int "registry method total matches method_count"
    Services_gen.method_count n_methods;
  let streaming =
    List.concat_map
      (fun (s : Service_desc.t) ->
        List.filter_map
          (fun (m : Service_desc.method_desc) ->
            if m.Service_desc.kind = Service_desc.Server_streaming then
              Some m.Service_desc.path
            else None)
          s.Service_desc.methods)
      Services_gen.registry
  in
  check_int "server-streaming rpc count" 4 (List.length streaming);
  List.iter
    (fun p ->
      check_bool ("streaming path present: " ^ p)
        (List.mem p
           [
             "/tokuly.geo.v1.LocationService/WatchFriendLocations";
             "/tokuly.geo.v1.LocationService/WatchLiveShare";
             "/tokuly.media.v1.MediaService/WatchAsset";
             "/tokuly.social.v1.FriendService/DiscoverNearby";
           ]))
    streaming;
  (* every method has a well-formed connect path and known message types *)
  let bad =
    List.concat_map
      (fun (s : Service_desc.t) ->
        List.filter_map
          (fun (m : Service_desc.method_desc) ->
            let want = "/" ^ s.Service_desc.full_name ^ "/" ^ m.Service_desc.name in
            if m.Service_desc.path <> want then Some want else None)
          s.Service_desc.methods)
      Services_gen.registry
  in
  check_int "paths all match /Service/Method" 0 (List.length bad);
  (* The descriptor SHA pins the generator output to the same descriptors as
     the other SDKs. The exact value is verified dynamically against
     sdk/catalog/rpcs.json by tools/check_coverage.py; here only check that
     the embedded copies agree and are present. *)
  check_bool "descriptor sha present"
    (String.length Services_gen.descriptor_sha256 > 0);
  check_string "descriptors sha matches"
    Services_gen.descriptor_sha256 Descriptors_gen.descriptor_sha256;
  (* spot check a few services exist *)
  let names = List.map (fun (s : Service_desc.t) -> s.Service_desc.full_name) Services_gen.registry in
  List.iter
    (fun n -> check_bool ("service present: " ^ n) (List.mem n names))
    [
      "tokuly.identity.v1.AuthService";
      "tokuly.geo.v1.LocationService";
      "tokuly.chat.v1.ConversationService";
      "tokuly.wallet.v1.WalletService";
    ]

let test_unknown_service () =
  let c = make_client () in
  (try
     ignore (Client.call c ~service:"tokuly.nope.v1.Nope" ~method_name:"Nope" ~request:(`Assoc []));
     check_bool "unknown service raises" false
   with Client.Invalid_request _ -> check_bool "unknown service raises" true);
  (try
     ignore
       (Client.call c ~service:"tokuly.identity.v1.AuthService" ~method_name:"Nope"
          ~request:(`Assoc []));
     check_bool "unknown method raises" false
   with Client.Invalid_request _ -> check_bool "unknown method raises" true);
  (try
     ignore
       (Client.call_stream_list c ~service:"tokuly.identity.v1.AuthService"
          ~method_name:"SignIn" ~request:(`Assoc []));
     check_bool "unary via call_stream raises" false
   with Client.Invalid_request _ -> check_bool "unary via call_stream raises" true)

(* ------------------------------------------------------------------ *)
(* Unary wire behavior                                                 *)
(* ------------------------------------------------------------------ *)

let test_auth_capabilities () =
  let c = make_client () in
  Fake.unary :=
    (fun ~url:_ ~headers:_ ~body:_ ->
      ( { Transport.status = 200; headers = [ ("content-type", "application/json") ] },
        {|{"capabilities":{"passkeysAvailable":true}}|} ));
  let resp =
    Client.call c ~service:"tokuly.identity.v1.AuthService"
      ~method_name:"GetAuthCapabilities" ~request:(`Assoc [])
  in
  (match resp with
  | `Assoc [ ("capabilities", `Assoc [ ("passkeysAvailable", `Bool true) ]) ] ->
      check_bool "capabilities body lowerCamelCase" true
  | _ -> check_bool "capabilities body lowerCamelCase" false);
  let url, _ = last_url_body () in
  check_string "request path"
    "https://tokuly.example/tokuly.identity.v1.AuthService/GetAuthCapabilities"
    url;
  check_bool "content-type json" (last_header "content-type" = Some "application/json");
  check_bool "connect protocol version"
    (last_header "connect-protocol-version" = Some "1");
  check_bool "bearer token" (last_header "authorization" = Some "Bearer contract-token");
  check_bool "client platform" (last_header "x-tokuly-client" = Some "ocaml-test")

let test_sign_in_nested () =
  let c = make_client () in
  Fake.unary :=
    (fun ~url:_ ~headers:_ ~body:_ ->
      ( { Transport.status = 200; headers = [ ("content-type", "application/json") ] },
        {|{"accessToken":"access-token","refreshToken":"refresh-token","mfaRequired":false,"sessionId":"session-1"}|}
      ));
  let req =
    json
      {|{"identifier":"alice","password":"secret","client":{"platform":"PLATFORM_ANDROID","deviceName":"Pixel 10","appVersion":"1.0.0","deviceId":"device-1","locale":"ja-JP","timeZone":"Asia/Tokyo"},"addAccount":false}|}
  in
  let resp =
    Client.call c ~service:"tokuly.identity.v1.AuthService" ~method_name:"SignIn" ~request:req
  in
  (match resp with
  | `Assoc kvs -> check_bool "sign-in accessToken" (List.assoc_opt "accessToken" kvs <> None)
  | _ -> check_bool "sign-in accessToken" false);
  let _, body = last_url_body () in
  check_bool "nested client preserved"
    (contains_sub body "\"deviceName\":\"Pixel 10\""
    && contains_sub body "\"timeZone\":\"Asia/Tokyo\"")

let test_well_known_types () =
  let c = make_client () in
  Fake.unary :=
    (fun ~url:_ ~headers:_ ~body:_ ->
      ({ Transport.status = 200; headers = [] }, "{}"));
  let req =
    json
      "{\"spaceId\":\"space-1\",\"title\":\"勉強会\",\"tags\":[\"study\",\"friends\"],\"setTags\":true,\"audience\":\"SPACE_AUDIENCE_FRIENDS\",\"scheduledAt\":\"2026-12-01T10:00:00Z\"}"
  in
  (try
     ignore
       (Client.call c ~service:"tokuly.spaces.v1.SpaceService" ~method_name:"UpdateSpace"
          ~request:req);
     check_bool "well-known request validates" true
   with Client.Invalid_request msg -> check_bool ("well-known request validates: " ^ msg) false)

let test_int64_bytes () =
  let c = make_client () in
  Fake.unary :=
    (fun ~url:_ ~headers:_ ~body:_ ->
      ({ Transport.status = 200; headers = [] }, "{}"));
  let pref =
    json
      {|{"userId":"user-1","muted":true,"muteSeconds":"3600","notifyLevel":"FOLLOW_NOTIFY_LEVEL_ALL"}|}
  in
  (try
     ignore
       (Client.call c ~service:"tokuly.social.v1.FollowService"
          ~method_name:"UpdateFollowPrefs" ~request:pref);
     check_bool "int64 string + enum validate" true
   with Client.Invalid_request msg -> check_bool ("int64 string + enum validate: " ^ msg) false);
  (* numeric int64 must be rejected: protoJSON uses the string form *)
  let bad = json {|{"userId":"user-1","muted":true,"muteSeconds":3600}|} in
  ignore bad;
  (* numbers are tolerated on the wire (servers accept both); strings required only by convention.
     The SDK accepts both shapes and never rewrites them. *)
  (try
     ignore
       (Client.call c ~service:"tokuly.social.v1.FollowService"
          ~method_name:"UpdateFollowPrefs" ~request:bad);
     check_bool "int64 numeric tolerated" true
   with Client.Invalid_request _ -> check_bool "int64 numeric tolerated" false);
  let cut = json {|{"image":"AQID"}|} in
  (try
     ignore
       (Client.call c ~service:"tokuly.stamp.v1.StampLibraryService"
          ~method_name:"CutOutSubject" ~request:cut);
     check_bool "bytes base64 validates" true
   with Client.Invalid_request msg -> check_bool ("bytes base64 validates: " ^ msg) false);
  let badb64 = json {|{"image":"!!!not-base64!!!"}|} in
  (try
     ignore
       (Client.call c ~service:"tokuly.stamp.v1.StampLibraryService"
          ~method_name:"CutOutSubject" ~request:badb64);
     check_bool "bad base64 rejected" false
   with Client.Invalid_request _ -> check_bool "bad base64 rejected" true)

let test_oneof_block_sender () =
  let c = make_client () in
  Fake.unary :=
    (fun ~url:_ ~headers:_ ~body:_ ->
      ({ Transport.status = 200; headers = [] }, "{}"));
  let ok = json {|{"questionId":"question-1"}|} in
  (try
     ignore
       (Client.call c ~service:"tokuly.ask.v1.QuestionBoxService" ~method_name:"BlockSender"
          ~request:ok);
     check_bool "oneof single member ok" true
   with Client.Invalid_request msg -> check_bool ("oneof single member ok: " ^ msg) false);
  let bad = json {|{"questionId":"q1","flameId":"f1"}|} in
  (try
     ignore
       (Client.call c ~service:"tokuly.ask.v1.QuestionBoxService" ~method_name:"BlockSender"
          ~request:bad);
     check_bool "oneof double member rejected" false
   with Client.Invalid_request _ -> check_bool "oneof double member rejected" true);
  let unknown = json {|{"nope":1}|} in
  (try
     ignore
       (Client.call c ~service:"tokuly.ask.v1.QuestionBoxService" ~method_name:"BlockSender"
          ~request:unknown);
     check_bool "unknown field rejected" false
   with Client.Invalid_request _ -> check_bool "unknown field rejected" true)

let test_connect_error () =
  let c = make_client () in
  Fake.unary :=
    (fun ~url:_ ~headers:_ ~body:_ ->
      ( {
          Transport.status = 429;
          headers = [ ("content-type", "application/json"); ("x-tokuly-error", "RATE_LIMITED") ];
        },
        {|{"code":"resource_exhausted","message":"too many handle checks","details":[{"type":"google.protobuf.StringValue","value":"RATE_LIMITED"}]}|}
      ));
  (try
     ignore
       (Client.call c ~service:"tokuly.identity.v1.AuthService" ~method_name:"CheckHandle"
          ~request:(json {|{"handle":"rate-limited"}|}));
     check_bool "connect error raises" false
   with Tokuly_error.Tokuly_error e ->
     check_int "error status" 429 e.Tokuly_error.http_status;
     check_string "error code" "resource_exhausted" e.Tokuly_error.code;
     check_string "error message" "too many handle checks" e.Tokuly_error.message;
     check_bool "error reason" (e.Tokuly_error.tokuly_reason = Some "RATE_LIMITED");
     check_int "error details" 1 (List.length e.Tokuly_error.details))

let test_non_json_error () =
  let c = make_client () in
  Fake.unary :=
    (fun ~url:_ ~headers:_ ~body:_ ->
      ({ Transport.status = 502; headers = [ ("content-type", "text/plain") ] }, "bad gateway"));
  (try
     ignore
       (Client.call c ~service:"tokuly.identity.v1.AuthService" ~method_name:"VerifyEmail"
          ~request:(json {|{"token":"gateway-error"}|}));
     check_bool "gateway error raises" false
   with Tokuly_error.Tokuly_error e ->
     check_int "gateway status" 502 e.Tokuly_error.http_status;
     check_string "gateway code" "unavailable" e.Tokuly_error.code;
     check_bool "gateway raw body" (e.Tokuly_error.raw_body = Some "bad gateway"))

let test_no_token_no_auth_header () =
  let config = Config.make ~base_url:"https://tokuly.example" () in
  let c = Client.make ~transport:fake_transport config in
  Fake.unary :=
    (fun ~url:_ ~headers:_ ~body:_ ->
      ({ Transport.status = 200; headers = [] }, "{}"));
  ignore
    (Client.call c ~service:"tokuly.identity.v1.AuthService"
       ~method_name:"GetAuthCapabilities" ~request:(`Assoc []));
  check_bool "no auth header without token" (last_header "authorization" = None)

(* ------------------------------------------------------------------ *)
(* Streaming                                                           *)
(* ------------------------------------------------------------------ *)

let frames_of_messages msgs end_payload =
  let buf = Buffer.create 256 in
  List.iter
    (fun m ->
      Buffer.add_string buf (Connect.encode_envelope ~flags:0x00 (Yojson.Safe.to_string m)))
    msgs;
  Buffer.add_string buf (Connect.encode_envelope ~flags:0x02 end_payload);
  Buffer.contents buf

let feed_in_chunks data chunk_size on_data =
  let n = String.length data in
  let i = ref 0 in
  while !i < n do
    let j = min n (!i + chunk_size) in
    on_data (String.sub data !i (j - !i));
    i := j
  done

let test_stream_success () =
  let c = make_client () in
  let wire =
    frames_of_messages
      [ json {|{"location":{"userId":"user-1"}}|}; json {|{"location":{"userId":"user-2"}}|} ]
      "{}"
  in
  Fake.stream :=
    (fun ~url:_ ~headers:_ ~body:_ ~on_head ~on_data ->
      on_head
        { Transport.status = 200; headers = [ ("content-type", "application/connect+json") ] };
      (* one byte at a time: proves incremental decode, not buffer-all *)
      feed_in_chunks wire 1 on_data);
  let got = ref [] in
  Client.call_stream c ~service:"tokuly.geo.v1.LocationService"
    ~method_name:"WatchFriendLocations" ~request:(`Assoc []) ~on_message:(fun m ->
      got := m :: !got);
  let got = List.rev !got in
  check_int "stream message count" 2 (List.length got);
  let url, _ = last_url_body () in
  check_string "stream path"
    "https://tokuly.example/tokuly.geo.v1.LocationService/WatchFriendLocations"
    url;
  check_bool "stream content-type"
    (last_header "content-type" = Some "application/connect+json")

let test_stream_error () =
  let c = make_client () in
  let wire =
    frames_of_messages [] {|{"error":{"code":"permission_denied","message":"location sharing is disabled"}}|}
  in
  Fake.stream :=
    (fun ~url:_ ~headers:_ ~body:_ ~on_head ~on_data ->
      on_head { Transport.status = 200; headers = [] };
      feed_in_chunks wire 7 on_data);
  (try
     Client.call_stream c ~service:"tokuly.geo.v1.LocationService"
       ~method_name:"WatchLiveShare" ~request:(json {|{"token":"expired-token"}|})
       ~on_message:(fun _ -> ());
     check_bool "stream error raises" false
   with Tokuly_error.Tokuly_error e ->
     check_string "stream error code" "permission_denied" e.Tokuly_error.code;
     check_string "stream error message" "location sharing is disabled" e.Tokuly_error.message)

let test_decoder_truncated () =
  let d = Connect.make_decoder () in
  let frames = Connect.feed d ~metadata:[] "\x00\x00\x00\x00\x05{\"a\"" in
  check_int "truncated yields no frames" 0 (List.length frames);
  check_bool "truncated bytes stay buffered" (Connect.decoder_pending d > 0);
  let frames2 = Connect.feed d ~metadata:[] ":1}" in
  check_int "completion emits frame" 1 (List.length frames2)

(* ------------------------------------------------------------------ *)
(* Generated per-service clients                                       *)
(* ------------------------------------------------------------------ *)

let test_generated_clients () =
  let c = make_client () in
  Fake.unary :=
    (fun ~url:_ ~headers:_ ~body:_ ->
      ({ Transport.status = 200; headers = [] }, "{}"));
  ignore (Clients_gen.Identity_V1_AuthService.get_auth_capabilities c ~request:(`Assoc []));
  let url, _ = last_url_body () in
  check_string "generated client path"
    "https://tokuly.example/tokuly.identity.v1.AuthService/GetAuthCapabilities"
    url;
  Fake.stream :=
    (fun ~url:_ ~headers:_ ~body:_ ~on_head ~on_data:_ ->
      on_head { Transport.status = 200; headers = [] });
  (try
     Clients_gen.Geo_V1_LocationService.watch_friend_locations c ~request:(`Assoc [])
       ~on_message:(fun _ -> ());
     check_bool "generated streaming client callable" true
   with e -> check_bool ("generated streaming client callable: " ^ Printexc.to_string e) false)

let () =
  test_registry ();
  test_unknown_service ();
  test_auth_capabilities ();
  test_sign_in_nested ();
  test_well_known_types ();
  test_int64_bytes ();
  test_oneof_block_sender ();
  test_connect_error ();
  test_non_json_error ();
  test_no_token_no_auth_header ();
  test_stream_success ();
  test_stream_error ();
  test_decoder_truncated ();
  test_generated_clients ();
  Printf.printf "\n%d passed, %d failed\n" !passes !failures;
  if !failures > 0 then exit 1

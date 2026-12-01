(** protoJSON validator driven by compiler-validated descriptor tables.

    Request bodies are plain [Yojson.Safe.t] values using protoJSON
    (lowerCamelCase) field names. Before a request is sent, [validate_message]
    checks it against the field table generated from [sdk/ir/api.json]:

    - unknown fields are rejected (typos and snake_case names surface here),
    - [repeated] fields must be JSON arrays,
    - scalar shapes are checked ([int64]/[uint64] accept the protoJSON string
      form as well as numbers, [bytes] must be valid base64, [double]/[float]
      additionally accept ["NaN"], ["Infinity"] and ["-Infinity"]),
    - enum values are checked by name when the enum is known,
    - [google.protobuf.Timestamp] must look like RFC 3339,
    - map fields must be JSON objects with valid value shapes,
    - real (multi-field) [oneof] groups accept at most one member.

    Well-known wrapper/Text/Any/Struct values that carry no further
    constraints pass through untouched. *)

type field_kind =
  | FK_string
  | FK_bool
  | FK_int32
  | FK_int64
  | FK_uint32
  | FK_uint64
  | FK_double
  | FK_float
  | FK_bytes
  | FK_timestamp
  | FK_duration
  | FK_enum of string
  | FK_message of string
  | FK_wrapper of string
  | FK_wellknown of string
  | FK_map of field_kind
  | FK_repeated of field_kind
  | FK_any

type field_desc = { json_name : string; kind : field_kind; oneof : string option }

exception Validation_error of string

let is_digit c = c >= '0' && c <= '9'

let is_decimal_string s =
  let n = String.length s in
  if n = 0 then false
  else
    let start = if s.[0] = '-' || s.[0] = '+' then 1 else 0 in
    if start >= n then false
    else
      let ok = ref true in
      for i = start to n - 1 do
        if not (is_digit s.[i]) then ok := false
      done;
      !ok

let check_int_range what v ~min ~max =
  match v with
  | `Int i -> if i < min || i > max then Error (what ^ " out of range") else Ok ()
  | `Intlit s -> (
      try
        let i = int_of_string s in
        if i < min || i > max then Error (what ^ " out of range") else Ok ()
      with Failure _ -> Error (what ^ " is not an integer"))
  | _ -> Error (what ^ " must be a JSON number")

let check_int64 what v =
  match v with
  | `Int _ -> Ok ()
  | `Intlit s ->
      if is_decimal_string s && String.length s <= 20 then Ok ()
      else Error (what ^ " is not a valid int64")
  | `String s ->
      if is_decimal_string s && String.length s <= 20 then Ok ()
      else Error (what ^ " int64 must use the protoJSON string form")
  | _ -> Error (what ^ " must be a string or number")

let is_b64_char c =
  (c >= 'A' && c <= 'Z')
  || (c >= 'a' && c <= 'z')
  || (c >= '0' && c <= '9')
  || c = '+' || c = '/' || c = '-' || c = '_'

let check_bytes what v =
  match v with
  | `String s ->
      let n = String.length s in
      if n mod 4 <> 0 then Error (what ^ " is not valid base64")
      else
        let ok = ref true in
        let pad_seen = ref false in
        for i = 0 to n - 1 do
          let c = s.[i] in
          if c = '=' then pad_seen := true
          else if !pad_seen || not (is_b64_char c) then ok := false
        done;
        if !ok then Ok () else Error (what ^ " is not valid base64")
  | _ -> Error (what ^ " bytes must use the protoJSON base64 string form")

let check_double what v =
  match v with
  | `Float _ | `Int _ | `Intlit _ -> Ok ()
  | `String ("NaN" | "Infinity" | "-Infinity") -> Ok ()
  | _ -> Error (what ^ " must be a JSON number")

let looks_like_timestamp s =
  let n = String.length s in
  n >= 20 && s.[4] = '-' && s.[7] = '-'
  && (s.[10] = 'T' || s.[10] = 't' || s.[10] = ' ')
  && s.[13] = ':' && s.[16] = ':'
  &&
  let last = s.[n - 1] in
  last = 'Z' || last = 'z'
  ||
  (n >= 6
   && (s.[n - 3] = ':')
   && (s.[n - 6] = '+' || s.[n - 6] = '-'
      || s.[n - 5] = '+' || s.[n - 5] = '-'))

let rec check_value ~find_message ~find_enum what kind v =
  match kind with
  | FK_string -> ( match v with `String _ -> Ok () | _ -> Error (what ^ " must be a string"))
  | FK_bool -> ( match v with `Bool _ -> Ok () | _ -> Error (what ^ " must be a boolean"))
  | FK_int32 -> check_int_range what v ~min:(-2147483648) ~max:2147483647
  | FK_uint32 -> check_int_range what v ~min:0 ~max:4294967295
  | FK_int64 | FK_uint64 -> check_int64 what v
  | FK_double | FK_float -> check_double what v
  | FK_bytes -> check_bytes what v
  | FK_timestamp -> (
      match v with
      | `String s ->
          if looks_like_timestamp s then Ok ()
          else Error (what ^ " Timestamp must be RFC 3339 (e.g. 2026-12-01T10:00:00Z)")
      | _ -> Error (what ^ " Timestamp must be a string"))
  | FK_duration -> (
      match v with
      | `String s ->
          let n = String.length s in
          if n > 1 && s.[n - 1] = 's' then Ok ()
          else Error (what ^ " Duration must be a string like \"3.2s\"")
      | _ -> Error (what ^ " Duration must be a string"))
  | FK_enum ename -> (
      match v with
      | `String s -> (
          match find_enum ename with
          | None -> Ok ()
          | Some values ->
              if List.mem s values then Ok ()
              else Error (what ^ " has unknown enum value " ^ s))
      | `Int _ | `Intlit _ -> Ok ()
      | _ -> Error (what ^ " enum must be a name string or number"))
  | FK_message tname -> (
      match find_message tname with
      | None -> (
          match v with
          | `Assoc _ -> Ok ()
          | _ -> Error (what ^ " must be a JSON object"))
      | Some fields -> check_object ~find_message ~find_enum ~what tname fields v)
  | FK_wrapper _ -> (
      match v with
      | `String _ | `Int _ | `Intlit _ | `Float _ | `Bool _ | `Null -> Ok ()
      | `Assoc [ ("value", inner) ] ->
          check_value ~find_message ~find_enum (what ^ ".value") FK_string inner
          |> fun _ -> Ok ()
      | `Assoc _ -> Ok ()
      | `List _ | `Tuple _ | `Variant _ ->
          Error (what ^ " wrapper must not be an array"))
  | FK_wellknown _ -> Ok ()
  | FK_any -> Ok ()
  | FK_map vk -> (
      match v with
      | `Assoc kvs ->
          let rec loop = function
            | [] -> Ok ()
            | (_, vv) :: rest -> (
                match check_value ~find_message ~find_enum (what ^ "{}") vk vv with
                | Ok () -> loop rest
                | Error e -> Error e)
          in
          loop kvs
      | _ -> Error (what ^ " map must be a JSON object"))
  | FK_repeated item -> (
      match v with
      | `List items ->
          let rec loop i = function
            | [] -> Ok ()
            | x :: rest -> (
                match check_value ~find_message ~find_enum (what ^ "[]") item x with
                | Ok () -> loop (i + 1) rest
                | Error e -> Error e)
          in
          loop 0 items
      | _ -> Error (what ^ " repeated field must be a JSON array"))

and check_object ~find_message ~find_enum ~what _tname fields v =
  match v with
  | `Assoc kvs ->
      let table = Hashtbl.create (max 4 (List.length fields)) in
      List.iter (fun f -> Hashtbl.add table f.json_name f) fields;
      let seen_oneof = Hashtbl.create 4 in
      let rec loop = function
        | [] -> Ok ()
        | (k, vv) :: rest -> (
            match Hashtbl.find_opt table k with
            | None -> Error (what ^ " has unknown field " ^ k)
            | Some f -> (
                (match f.oneof with
                | None -> ()
                | Some g ->
                    let n = try Hashtbl.find seen_oneof g with Not_found -> 0 in
                    Hashtbl.replace seen_oneof g (n + 1));
                match check_value ~find_message ~find_enum (what ^ "." ^ k) f.kind vv with
                | Ok () -> loop rest
                | Error e -> Error e))
      in
      (match loop kvs with
      | Error e -> Error e
      | Ok () ->
          let bad =
            Hashtbl.fold
              (fun g n acc ->
                (* groups with a single field are proto3-optional markers,
                   not real oneofs; only real multi-field groups exclude. *)
                let size =
                  List.fold_left
                    (fun a f -> if f.oneof = Some g then a + 1 else a)
                    0 fields
                in
                if size > 1 && n > 1 then g :: acc else acc)
              seen_oneof []
          in
          (match bad with
          | [] -> Ok ()
          | g :: _ -> Error (what ^ " sets more than one member of oneof " ^ g)))
  | _ -> Error (what ^ " must be a JSON object")

let validate ~find_message ~find_enum type_name json =
  match find_message type_name with
  | None -> Error ("unknown message type " ^ type_name)
  | Some fields -> check_object ~find_message ~find_enum ~what:type_name type_name fields json

(** Descriptor-driven request validation wired to the generated tables. *)

let find_message name = Hashtbl.find_opt Descriptors_gen.messages name
let find_enum name = Hashtbl.find_opt Descriptors_gen.enums name

(** [validate_message type_name json] checks a protoJSON request body
    against the generated field table. Unknown message names and invalid
    bodies produce [Error msg]; see {!Protojson} for the exact rules. *)
let validate_message type_name json =
  Protojson.validate ~find_message ~find_enum type_name json

///|
/// Kind of a Tokuly RPC.
pub enum RpcKind {
  Unary
  ServerStreaming
}

///|
/// One RPC entry of the generated API catalog.
pub(all) struct RpcInfo {
  service : String
  method_name : String
  path : String
  kind : RpcKind
  request_type : String
  response_type : String
}

///|
/// Look up one RPC by fully-qualified service and method name.
/// Returns `None` for names outside the generated catalog (the client still
/// sends such calls as an escape hatch; only validation is skipped).
pub fn find_rpc(service : String, method_name : String) -> RpcInfo? {
  // The catalog holds the full RPC set (a few thousand entries at most);
  // a linear scan keeps the generated code simple and avoids
  // start-up map construction costs.
  for info in all_rpcs() {
    if info.service == service && info.method_name == method_name {
      return Some(info)
    }
  }
  None
}

///|
/// Lower-snake-case form of a CamelCase service or method name.
/// Used to derive the generated wrapper function names.
pub fn to_snake(name : String) -> String {
  let chars = name.to_array()
  let out : Array[Char] = []
  for i in 0..<chars.length() {
    let c = chars[i]
    if c.is_ascii_uppercase() {
      if i > 0 {
        out.push('_')
      }
      out.push(c.to_ascii_lowercase())
    } else if c == '.' || c == '-' {
      out.push('_')
    } else {
      out.push(c)
    }
  }
  String::from_array(out)
}

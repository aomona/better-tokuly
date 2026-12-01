///|
/// `tokuly` — command-line driver for the Tokuly MoonBit SDK.
///
/// Used by humans for smoke checks and by `tests/contract_runner.py` for
/// end-to-end contract verification against a mock server:
///
/// ```sh
/// tokuly --base-url http://127.0.0.1:8080 call \
///   tokuly.identity.v1.AuthService GetAuthCapabilities '{}'
/// tokuly --base-url http://127.0.0.1:8080 stream \
///   tokuly.geo.v1.LocationService WatchFriendLocations '{}'
/// tokuly list
/// tokuly describe tokuly.identity.v1.AuthService CheckHandle
/// ```
///
/// `call` prints `{"ok":true,"response":...}` and exits 0, or
/// `{"ok":false,"error":{...}}` and exits 1. `stream` prints one JSON
/// document per message line, then a final `{"end":...}` / `{"streamError":...}`
/// line. `list` / `describe` are offline (no network) and exit 0 on success.

///|
struct CliOptions {
  mut base_url : String
  mut token : String?
  mut token_env : String?
  mut platform : String?
  mut timeout_ms : Int32?
  mut validate : Bool
}

///|
fn usage() -> String {
  "usage: tokuly --base-url URL [--token T|--token-env VAR] [--platform P] [--timeout-ms MS] [--no-validate] <call|stream> <Service> <Method> <JSON>\n" +
  "       tokuly list\n" +
  "       tokuly describe <Service> <Method>"
}

///|
fn parse_args(args : Array[String]) -> (CliOptions, Array[String]) {
  let opts = CliOptions::{
    base_url: "",
    token: None,
    token_env: None,
    platform: None,
    timeout_ms: None,
    validate: true,
  }
  let rest : Array[String] = []
  let mut i = 0
  while i < args.length() {
    let arg = args[i]
    if arg == "--base-url" && i + 1 < args.length() {
      opts.base_url = args[i + 1]
      i += 2
    } else if arg == "--token" && i + 1 < args.length() {
      opts.token = Some(args[i + 1])
      i += 2
    } else if arg == "--token-env" && i + 1 < args.length() {
      opts.token_env = Some(args[i + 1])
      i += 2
    } else if arg == "--platform" && i + 1 < args.length() {
      opts.platform = Some(args[i + 1])
      i += 2
    } else if arg == "--timeout-ms" && i + 1 < args.length() {
      opts.timeout_ms = Some(parse_int_flag(args[i + 1]))
      i += 2
    } else if arg == "--no-validate" {
      opts.validate = false
      i += 1
    } else if arg == "--help" || arg == "-h" {
      println(usage())
      @env.exit(0)
    } else {
      rest.push(arg)
      i += 1
    }
  }
  (opts, rest)
}

///|
fn parse_int_flag(text : String) -> Int32 {
  @string.parse_int(text) catch {
    _ => {
      eprintln("invalid --timeout-ms value: \{text}")
      @env.exit(2)
    }
  }
}

///|
fn make_client(opts : CliOptions) -> @tokulysdk.Client {
  if opts.base_url == "" {
    eprintln("missing --base-url\n\{usage()}")
    @env.exit(2)
  }
  @tokulysdk.Client::new(@tokulysdk.ClientOptions::{
    base_url: opts.base_url,
    access_token: opts.token,
    token_provider: match opts.token_env {
      Some(name) => Some(fn() { @env.get_env_var(name) })
      None => None
    },
    client_platform: opts.platform,
    timeout_ms: opts.timeout_ms,
    extra_headers: Map([]),
    validate_requests: opts.validate,
  })
}

///|
fn api_error_json(err : @tokulysdk.TokulyError) -> @json.Json {
  let details : Array[@json.Json] = []
  for detail in err.details {
    details.push(detail)
  }
  let header_list : Array[@json.Json] = []
  err.headers.each((k, v) => {
    header_list.push(
      @json.Json::object(
        Map([("name", @json.Json::string(k)), ("value", @json.Json::string(v))]),
      ),
    )
  })
  @json.Json::object(
    Map([
      ("httpStatus", @json.Json::number(err.http_status.to_double())),
      ("code", @json.Json::string(err.code)),
      ("message", @json.Json::string(err.message)),
      ("reason", @json.Json::string(err.reason)),
      ("rawBody", @json.Json::string(err.raw_body)),
      ("details", @json.Json::array(details)),
      ("headers", @json.Json::array(header_list)),
    ]),
  )
}

///|
fn print_result(response : @json.Json) -> Unit {
  println(
    @json.Json::object(
      Map([("ok", @json.Json::boolean(true)), ("response", response)]),
    ).stringify(),
  )
}

///|
fn print_failure_api(api : @tokulysdk.TokulyError) -> Unit {
  println(
    @json.Json::object(
      Map([("ok", @json.Json::boolean(false)), ("error", api_error_json(api))]),
    ).stringify(),
  )
}

///|
fn print_failure_transport(msg : String) -> Unit {
  println(
    @json.Json::object(
      Map([
        ("ok", @json.Json::boolean(false)),
        (
          "error",
          @json.Json::object(Map([("transport", @json.Json::string(msg))])),
        ),
      ]),
    ).stringify(),
  )
}

///|
fn print_failure_validation(msg : String) -> Unit {
  println(
    @json.Json::object(
      Map([
        ("ok", @json.Json::boolean(false)),
        (
          "error",
          @json.Json::object(Map([("validation", @json.Json::string(msg))])),
        ),
      ]),
    ).stringify(),
  )
}

///|
async fn run_call(client : @tokulysdk.Client, args : Array[String]) -> Unit {
  if args.length() != 3 {
    eprintln("call needs <Service> <Method> <JSON>\n\{usage()}")
    @env.exit(2)
  }
  let body = @json.parse(args[2]) catch {
    _ => {
      eprintln("request body is not valid JSON")
      @env.exit(2)
    }
  }
  print_result(client.call(args[0], args[1], body)) catch {
    @tokulysdk.SdkError::Api(api) => {
      print_failure_api(api)
      @env.exit(1)
    }
    @tokulysdk.SdkError::Transport(msg) => {
      print_failure_transport(msg)
      @env.exit(1)
    }
    @tokulysdk.SdkError::Validation(msg) => {
      print_failure_validation(msg)
      @env.exit(1)
    }
    _ => {
      eprintln("unexpected failure")
      @env.exit(1)
    }
  }
}

///|
async fn run_stream(client : @tokulysdk.Client, args : Array[String]) -> Unit {
  if args.length() != 3 {
    eprintln("stream needs <Service> <Method> <JSON>\n\{usage()}")
    @env.exit(2)
  }
  let body = @json.parse(args[2]) catch {
    _ => {
      eprintln("request body is not valid JSON")
      @env.exit(2)
    }
  }
  let reader = client.call_stream(args[0], args[1], body) catch {
    @tokulysdk.SdkError::Api(api) => {
      print_failure_api(api)
      @env.exit(1)
    }
    @tokulysdk.SdkError::Transport(msg) => {
      print_failure_transport(msg)
      @env.exit(1)
    }
    @tokulysdk.SdkError::Validation(msg) => {
      print_failure_validation(msg)
      @env.exit(1)
    }
    _ => {
      eprintln("unexpected failure")
      @env.exit(1)
    }
  }
  let failed = try {
    while reader.next_message() is Some(msg) {
      println(@json.Json::object(Map([("message", msg)])).stringify())
    }
    false
  } catch {
    @tokulysdk.SdkError::Api(api) => {
      println(
        @json.Json::object(Map([("streamError", api_error_json(api))])).stringify(),
      )
      true
    }
    @tokulysdk.SdkError::Transport(msg) => {
      print_failure_transport(msg)
      true
    }
    @tokulysdk.SdkError::Validation(msg) => {
      print_failure_validation(msg)
      true
    }
    _ => {
      eprintln("unexpected stream failure")
      true
    }
  }
  if failed {
    @env.exit(1)
  }
  println("{\"end\":{}}")
}

///|
fn run_list() -> Unit {
  let names = @tokulysdk.service_names()
  let entries : Array[@json.Json] = []
  for name in names {
    entries.push(@json.Json::string(name))
  }
  println(
    @json.Json::object(
      Map([
        ("serviceCount", @json.Json::number(names.length().to_double())),
        (
          "rpcCount",
          @json.Json::number(@tokulysdk.generated_rpc_count.to_double()),
        ),
        ("descriptorSha256", @json.Json::string(@tokulysdk.descriptor_sha256)),
        ("services", @json.Json::array(entries)),
      ]),
    ).stringify(),
  )
}

///|
fn run_describe(args : Array[String]) -> Unit {
  if args.length() != 2 {
    eprintln("describe needs <Service> <Method>\n\{usage()}")
    @env.exit(2)
  }
  match @tokulysdk.find_rpc(args[0], args[1]) {
    Some(info) =>
      println(
        @json.Json::object(
          Map([
            ("service", @json.Json::string(info.service)),
            ("method", @json.Json::string(info.method_name)),
            ("path", @json.Json::string(info.path)),
            (
              "kind",
              @json.Json::string(
                if info.kind is Unary {
                  "unary"
                } else {
                  "server_streaming"
                },
              ),
            ),
            ("requestType", @json.Json::string(info.request_type)),
            ("responseType", @json.Json::string(info.response_type)),
          ]),
        ).stringify(),
      )
    None => {
      eprintln("unknown rpc \{args[0]}/\{args[1]}")
      @env.exit(1)
    }
  }
}

///|
fn drop_first(args : Array[String]) -> Array[String] {
  let out : Array[String] = []
  for i in 1..<args.length() {
    out.push(args[i])
  }
  out
}

///|
async fn main {
  let argv = @env.args()
  // Drop argv[0] (the executable path) when it is not a subcommand or flag.
  let args : Array[String] = []
  let skip_first = argv.length() > 0 &&
    argv[0] != "call" &&
    argv[0] != "stream" &&
    argv[0] != "list" &&
    argv[0] != "describe" &&
    !argv[0].has_prefix("-")
  for i in (if skip_first { 1 } else { 0 })..<argv.length() {
    args.push(argv[i])
  }
  if args.length() == 0 {
    eprintln(usage())
    @env.exit(2)
  }
  let (opts, rest) = parse_args(args)
  match rest[0] {
    "call" => run_call(make_client(opts), drop_first(rest))
    "stream" => run_stream(make_client(opts), drop_first(rest))
    "list" => run_list()
    "describe" => run_describe(drop_first(rest))
    other => {
      eprintln("unknown subcommand \{other}\n\{usage()}")
      @env.exit(2)
    }
  }
}

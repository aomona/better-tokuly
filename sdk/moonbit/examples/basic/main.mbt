///|
/// Minimal Tokuly SDK example: read server capabilities and print them.
///
/// Run against the bundled mock server (no credentials needed):
///
/// ```sh
/// python3 tests/mock_server.py 18099 &
/// TOKULY_BASE_URL=http://127.0.0.1:18099 moon run examples/basic
/// ```
///
/// Against the real API, set `TOKULY_BASE_URL` and `TOKULY_ACCESS_TOKEN`.
///
/// The generated `identity_v1_auth_service_get_auth_capabilities` wrapper is
/// one of the generated per-RPC functions; any other RPC works the same way
/// through `Client::call` / `Client::call_stream`, or through its own
/// generated wrapper (see `gen_services_*.mbt`, produced at build time).

///|
async fn main {
  let base = @env.get_env_var("TOKULY_BASE_URL").unwrap_or(
    "http://127.0.0.1:18099",
  )
  let client = @tokulysdk.Client::new(@tokulysdk.ClientOptions::{
    base_url: base,
    access_token: @env.get_env_var("TOKULY_ACCESS_TOKEN"),
    token_provider: None,
    client_platform: Some("tokuly-moonbit-example"),
    timeout_ms: None,
    extra_headers: Map([]),
    validate_requests: true,
  })
  try {
    let caps = @tokulysdk.identity_v1_auth_service_get_auth_capabilities(
      client,
      @json.Json::object(Map([])),
    )
    println(caps.stringify())
  } catch {
    @tokulysdk.SdkError::Api(api) => {
      eprintln("api error: \{api.describe()}")
      @env.exit(1)
    }
    @tokulysdk.SdkError::Transport(msg) => {
      eprintln("transport error: \{msg}")
      @env.exit(1)
    }
    @tokulysdk.SdkError::Validation(msg) => {
      eprintln("validation error: \{msg}")
      @env.exit(1)
    }
    _ => {
      eprintln("unexpected failure")
      @env.exit(1)
    }
  }
}

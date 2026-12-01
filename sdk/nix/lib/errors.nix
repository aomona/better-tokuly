# Tokuly Nix SDK — Connect error model (pure helpers).
#
# The shell transport preserves every error signal on the wire (HTTP status,
# Connect code/message/details, response headers incl. x-tokuly-error, and
# raw non-JSON bodies) and reports them as a single error attrset / JSON
# object. These helpers normalize and classify that object purely in Nix so
# Nix-level code (NixOS modules, derivations, checks) can branch on
# machine-readable fields without re-parsing anything.
#
# Canonical error shape (also emitted by bin/tokuly-call on stderr):
# {
#   httpStatus = 429;                    # HTTP status code (int)
#   code = "resource_exhausted";         # Connect code (snake_case, may be null)
#   message = "too many handle checks";  # human message (may be "")
#   details = [ ... ];                   # Connect details array (protoJSON, kept verbatim)
#   reason = "RATE_LIMITED";             # x-tokuly-error header value (may be null)
#   headers = { ... };                   # response headers, lower-cased names
#   rawBody = null | "bad gateway";      # set only when the body was not JSON
#   streamMessages = [ ... ];            # server-streaming: messages delivered before the error
# }
{ }:
let
  # code (snake_case Connect code) -> HTTP status fallback used only when the
  # transport could not observe an HTTP status (should not happen for HTTP
  # transports; kept for completeness and documented as fallback-only).
  codeToHttpStatus = {
    canceled = 499;
    unknown = 500;
    invalid_argument = 400;
    deadline_exceeded = 504;
    not_found = 404;
    already_exists = 409;
    permission_denied = 403;
    resource_exhausted = 429;
    failed_precondition = 400;
    aborted = 409;
    out_of_range = 400;
    unimplemented = 501;
    internal = 500;
    unavailable = 503;
    data_loss = 500;
    unauthenticated = 401;
  };

  normalize = { httpStatus ? null, code ? null, message ? "", details ? [ ]
    , reason ? null, headers ? { }, rawBody ? null, streamMessages ? [ ] }:
    {
      httpStatus =
        if httpStatus != null then httpStatus
        else if code != null && builtins.hasAttr code codeToHttpStatus
        then codeToHttpStatus.${code}
        else 0;
      inherit code message details reason headers rawBody streamMessages;
    };

  # Retryable without user intervention: standard retry-after-signal mapping.
  isRetryable = err:
    err.code == "unavailable" || err.code == "deadline_exceeded"
    || err.httpStatus == 429 || err.httpStatus == 502 || err.httpStatus == 503;

  # Authentication must be refreshed/re-acquired.
  isAuthError = err:
    err.code == "unauthenticated" || err.httpStatus == 401;

  describe = err:
    let
      status = builtins.toString err.httpStatus;
      code = if err.code == null then "<no-code>" else err.code;
      reason = if err.reason == null then "" else " [${err.reason}]";
    in "tokuly error: http ${status} code=${code}${reason}: ${err.message}";
in { inherit codeToHttpStatus normalize isRetryable isAuthError describe; }

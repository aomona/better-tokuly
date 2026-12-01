///|
/// Structured error information preserved from a Connect RPC failure.
///
/// The SDK never drops wire details: HTTP status, Connect `code`/`message`,
/// `details`, response metadata/headers, the `x-tokuly-error` machine-readable
/// reason, and the raw body of non-JSON error responses are all kept here.
///
/// A `TokulyError` value is raised as `SdkError::Api(...)`; transport level
/// failures are raised as `SdkError::Transport(...)`.
pub(all) struct TokulyError {
  http_status : Int32
  code : String
  message : String
  details : Array[@json.Json]
  reason : String
  raw_body : String
  headers : Map[String, String]
}

///|
/// Make a `TokulyError` for a Connect-protocol error body.
pub fn TokulyError::connect(
  http_status : Int32,
  code : String,
  message : String,
  details : Array[@json.Json],
  reason : String,
  headers : Map[String, String],
) -> TokulyError {
  { http_status, code, message, details, reason, raw_body: "", headers, }
}

///|
/// Make a `TokulyError` for a non-JSON (gateway/proxy) error body.
pub fn TokulyError::raw(
  http_status : Int32,
  raw_body : String,
  reason : String,
  headers : Map[String, String],
) -> TokulyError {
  {
    http_status,
    code: "",
    message: raw_body,
    details: [],
    reason,
    raw_body,
    headers,
  }
}

///|
/// Human readable one-line summary of the error.
pub fn TokulyError::describe(self : TokulyError) -> String {
  if self.raw_body != "" {
    "tokuly: http \{self.http_status} (non-json body): \{self.raw_body}"
  } else if self.reason != "" {
    "tokuly: \{self.code} (\{self.reason}): \{self.message}"
  } else {
    "tokuly: \{self.code}: \{self.message}"
  }
}

///|
/// SDK failure raised from `Client::call` / `Client::call_stream`.
///
/// - `Api(TokulyError)`: the server (or gateway) answered with an error.
///   All wire details are preserved in the payload.
/// - `Transport(String)`: the request could not be completed
///   (connection refused, TLS/DNS failure, timeout, broken framing, ...).
/// - `Validation(String)`: the request body failed descriptor-driven
///   validation before it was sent.
pub suberror SdkError {
  Api(TokulyError)
  Transport(String)
  Validation(String)
}

///|
/// Render an `SdkError` as a human readable string.
pub fn describe_sdk_error(err : SdkError) -> String {
  match err {
    Api(api) => api.describe()
    Transport(msg) => "tokuly transport error: \{msg}"
    Validation(msg) => "tokuly request validation failed: \{msg}"
  }
}

///|
/// Connect error code in its snake_case wire form.
pub enum ConnectCode {
  Cancelled
  Unknown
  InvalidArgument
  DeadlineExceeded
  NotFound
  AlreadyExists
  PermissionDenied
  ResourceExhausted
  FailedPrecondition
  Aborted
  OutOfRange
  Unimplemented
  Internal
  Unavailable
  DataLoss
  Unauthenticated
  Other(String)
}

///|
/// Parse a snake_case Connect code such as `"resource_exhausted"`.
pub fn ConnectCode::from_string(code : String) -> ConnectCode {
  match code {
    "canceled" | "cancelled" => Cancelled
    "unknown" => Unknown
    "invalid_argument" => InvalidArgument
    "deadline_exceeded" => DeadlineExceeded
    "not_found" => NotFound
    "already_exists" => AlreadyExists
    "permission_denied" => PermissionDenied
    "resource_exhausted" => ResourceExhausted
    "failed_precondition" => FailedPrecondition
    "aborted" => Aborted
    "out_of_range" => OutOfRange
    "unimplemented" => Unimplemented
    "internal" => Internal
    "unavailable" => Unavailable
    "data_loss" => DataLoss
    "unauthenticated" => Unauthenticated
    other => Other(other)
  }
}

///|
/// Render a `ConnectCode` in its snake_case wire form.
pub fn ConnectCode::to_string(self : ConnectCode) -> String {
  match self {
    Cancelled => "cancelled"
    Unknown => "unknown"
    InvalidArgument => "invalid_argument"
    DeadlineExceeded => "deadline_exceeded"
    NotFound => "not_found"
    AlreadyExists => "already_exists"
    PermissionDenied => "permission_denied"
    ResourceExhausted => "resource_exhausted"
    FailedPrecondition => "failed_precondition"
    Aborted => "aborted"
    OutOfRange => "out_of_range"
    Unimplemented => "unimplemented"
    Internal => "internal"
    Unavailable => "unavailable"
    DataLoss => "data_loss"
    Unauthenticated => "unauthenticated"
    Other(s) => s
  }
}

///|
/// Default HTTP status for a Connect code (Connect unary mapping).
pub fn ConnectCode::http_status(self : ConnectCode) -> Int32 {
  match self {
    Cancelled => 408
    Unknown => 500
    InvalidArgument => 400
    DeadlineExceeded => 408
    NotFound => 404
    AlreadyExists => 409
    PermissionDenied => 403
    ResourceExhausted => 429
    FailedPrecondition => 400
    Aborted => 409
    OutOfRange => 400
    Unimplemented => 404
    Internal => 500
    Unavailable => 503
    DataLoss => 500
    Unauthenticated => 401
    Other(_) => 500
  }
}

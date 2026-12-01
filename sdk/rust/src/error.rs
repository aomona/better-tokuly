//! Connect error representation.
//!
//! A failed RPC is never returned as a normal response. It surfaces as a
//! [`TokulyError`] that preserves the HTTP status, the Connect `code` and
//! `message`, structured `details`, response metadata (headers) and the
//! machine-readable `x-tokuly-error` reason, plus the raw body when the
//! server (or a gateway in front of it) answers with non-JSON bytes.

use std::fmt;

/// Connect RPC error codes.
///
/// The wire representation is the lower_snake_case protocol name
/// (`"not_found"`, `"permission_denied"`, ...). Codes outside the 16
/// standardized values are preserved verbatim in
/// [`ConnectCode::Unrecognized`].
#[derive(Debug, Clone, PartialEq, Eq)]
pub enum ConnectCode {
    Canceled,
    Unknown,
    InvalidArgument,
    DeadlineExceeded,
    NotFound,
    AlreadyExists,
    PermissionDenied,
    ResourceExhausted,
    FailedPrecondition,
    Aborted,
    OutOfRange,
    Unimplemented,
    Internal,
    Unavailable,
    DataLoss,
    Unauthenticated,
    /// A code not in the Connect specification; kept as received.
    Unrecognized(String),
}

impl ConnectCode {
    /// Parses a wire code name such as `"not_found"`.
    pub fn parse(code: &str) -> Self {
        match code {
            "canceled" => Self::Canceled,
            "unknown" => Self::Unknown,
            "invalid_argument" => Self::InvalidArgument,
            "deadline_exceeded" => Self::DeadlineExceeded,
            "not_found" => Self::NotFound,
            "already_exists" => Self::AlreadyExists,
            "permission_denied" => Self::PermissionDenied,
            "resource_exhausted" => Self::ResourceExhausted,
            "failed_precondition" => Self::FailedPrecondition,
            "aborted" => Self::Aborted,
            "out_of_range" => Self::OutOfRange,
            "unimplemented" => Self::Unimplemented,
            "internal" => Self::Internal,
            "unavailable" => Self::Unavailable,
            "data_loss" => Self::DataLoss,
            "unauthenticated" => Self::Unauthenticated,
            other => Self::Unrecognized(other.to_owned()),
        }
    }

    /// Wire code name.
    pub fn as_str(&self) -> &str {
        match self {
            Self::Canceled => "canceled",
            Self::Unknown => "unknown",
            Self::InvalidArgument => "invalid_argument",
            Self::DeadlineExceeded => "deadline_exceeded",
            Self::NotFound => "not_found",
            Self::AlreadyExists => "already_exists",
            Self::PermissionDenied => "permission_denied",
            Self::ResourceExhausted => "resource_exhausted",
            Self::FailedPrecondition => "failed_precondition",
            Self::Aborted => "aborted",
            Self::OutOfRange => "out_of_range",
            Self::Unimplemented => "unimplemented",
            Self::Internal => "internal",
            Self::Unavailable => "unavailable",
            Self::DataLoss => "data_loss",
            Self::Unauthenticated => "unauthenticated",
            Self::Unrecognized(code) => code.as_str(),
        }
    }

    /// Conventional HTTP status for this code (Connect unary mapping).
    pub fn http_status(&self) -> u16 {
        match self {
            Self::Canceled => 499,
            Self::Unknown => 500,
            Self::InvalidArgument => 400,
            Self::DeadlineExceeded => 504,
            Self::NotFound => 404,
            Self::AlreadyExists => 409,
            Self::PermissionDenied => 403,
            Self::ResourceExhausted => 429,
            Self::FailedPrecondition => 412,
            Self::Aborted => 409,
            Self::OutOfRange => 400,
            Self::Unimplemented => 501,
            Self::Internal => 500,
            Self::Unavailable => 503,
            Self::DataLoss => 500,
            Self::Unauthenticated => 401,
            Self::Unrecognized(_) => 500,
        }
    }
}

impl fmt::Display for ConnectCode {
    fn fmt(&self, f: &mut fmt::Formatter<'_>) -> fmt::Result {
        f.write_str(self.as_str())
    }
}

/// One entry of a Connect error's structured `details` list.
#[derive(Debug, Clone, PartialEq)]
pub struct ErrorDetail {
    /// Type URL of the detail payload (for example
    /// `"google.protobuf.StringValue"`).
    pub type_url: String,
    /// protoJSON representation of the detail value.
    pub value: serde_json::Value,
}

impl ErrorDetail {
    pub fn new(type_url: impl Into<String>, value: serde_json::Value) -> Self {
        Self {
            type_url: type_url.into(),
            value,
        }
    }
}

/// Failure of a Tokuly RPC.
///
/// Covers Connect errors (HTTP status, code, message, details, response
/// metadata, `x-tokuly-error` reason), non-JSON gateway errors (HTTP status
/// plus raw body) and local failures (transport, timeout, decode, protocol).
#[derive(Debug, Clone, PartialEq)]
pub struct TokulyError {
    /// HTTP status of the RPC response, when a response was received.
    pub http_status: Option<u16>,
    /// Connect error code.
    pub code: ConnectCode,
    /// Human-readable error message.
    pub message: String,
    /// Structured error details (Connect `details` list).
    pub details: Vec<ErrorDetail>,
    /// Response metadata: `(lowercased-header-name, value)` pairs.
    pub metadata: Vec<(String, String)>,
    /// Machine-readable reason from the `x-tokuly-error` header, if present.
    pub tokuly_reason: Option<String>,
    /// Raw response body for non-JSON error responses.
    pub raw_body: Option<String>,
}

impl TokulyError {
    /// Builds a Connect error from a failed response.
    pub fn connect(
        http_status: Option<u16>,
        code: ConnectCode,
        message: impl Into<String>,
        details: Vec<ErrorDetail>,
        metadata: Vec<(String, String)>,
    ) -> Self {
        let tokuly_reason = metadata
            .iter()
            .find(|(name, _)| name == "x-tokuly-error")
            .map(|(_, value)| value.clone());
        Self {
            http_status,
            code,
            message: message.into(),
            details,
            metadata,
            tokuly_reason,
            raw_body: None,
        }
    }

    /// Builds a local failure (transport, timeout, decode, protocol).
    ///
    /// Local failures use [`ConnectCode::Unavailable`] for transport and
    /// timeout problems and [`ConnectCode::Internal`] for decode and
    /// protocol violations.
    pub fn local(code: ConnectCode, message: impl Into<String>) -> Self {
        Self {
            http_status: None,
            code,
            message: message.into(),
            details: Vec::new(),
            metadata: Vec::new(),
            tokuly_reason: None,
            raw_body: None,
        }
    }

    /// Returns the value of a response metadata header (case-insensitive).
    pub fn header(&self, name: &str) -> Option<&str> {
        let needle = name.to_lowercase();
        self.metadata
            .iter()
            .find(|(key, _)| *key == needle)
            .map(|(_, value)| value.as_str())
    }

    /// `true` when the server answered with a non-JSON error body.
    pub fn is_raw_gateway_error(&self) -> bool {
        self.raw_body.is_some()
    }
}

impl fmt::Display for TokulyError {
    fn fmt(&self, f: &mut fmt::Formatter<'_>) -> fmt::Result {
        write!(f, "tokuly rpc failed (code={}", self.code.as_str())?;
        if let Some(status) = self.http_status {
            write!(f, ", http={status}")?;
        }
        if let Some(reason) = &self.tokuly_reason {
            write!(f, ", reason={reason}")?;
        }
        write!(f, "): {}", self.message)?;
        if let Some(raw) = &self.raw_body {
            write!(f, " [raw body: {raw}]")?;
        }
        Ok(())
    }
}

impl std::error::Error for TokulyError {}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn code_round_trips() {
        for name in [
            "canceled",
            "unknown",
            "invalid_argument",
            "deadline_exceeded",
            "not_found",
            "already_exists",
            "permission_denied",
            "resource_exhausted",
            "failed_precondition",
            "aborted",
            "out_of_range",
            "unimplemented",
            "internal",
            "unavailable",
            "data_loss",
            "unauthenticated",
        ] {
            assert_eq!(ConnectCode::parse(name).as_str(), name);
        }
        assert_eq!(
            ConnectCode::parse("something_new"),
            ConnectCode::Unrecognized("something_new".to_owned())
        );
    }

    #[test]
    fn reason_comes_from_metadata() {
        let error = TokulyError::connect(
            Some(429),
            ConnectCode::ResourceExhausted,
            "too many handle checks",
            vec![ErrorDetail::new(
                "google.protobuf.StringValue",
                serde_json::Value::String("RATE_LIMITED".to_owned()),
            )],
            vec![("x-tokuly-error".to_owned(), "RATE_LIMITED".to_owned())],
        );
        assert_eq!(error.tokuly_reason.as_deref(), Some("RATE_LIMITED"));
        assert_eq!(error.header("X-Tokuly-Error"), Some("RATE_LIMITED"));
        assert!(error.to_string().contains("resource_exhausted"));
    }

    #[test]
    fn raw_gateway_error_reports_status_and_body() {
        let mut error = TokulyError::connect(
            Some(502),
            ConnectCode::Unavailable,
            "non-JSON error response (status 502)",
            Vec::new(),
            Vec::new(),
        );
        error.raw_body = Some("bad gateway".to_owned());
        assert!(error.is_raw_gateway_error());
        assert!(error.to_string().contains("bad gateway"));
    }
}

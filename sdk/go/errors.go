package tokuly

import (
	"fmt"
	"net/http"
	"strings"
)

// Connect error codes (see https://connectrpc.com/docs/protocol/#error-codes).
// The Code field of ConnectError carries one of these snake_case strings.
const (
	CodeCanceled           = "canceled"
	CodeUnknown            = "unknown"
	CodeInvalidArgument    = "invalid_argument"
	CodeDeadlineExceeded   = "deadline_exceeded"
	CodeNotFound           = "not_found"
	CodeAlreadyExists      = "already_exists"
	CodePermissionDenied   = "permission_denied"
	CodeResourceExhausted  = "resource_exhausted"
	CodeFailedPrecondition = "failed_precondition"
	CodeAborted            = "aborted"
	CodeOutOfRange         = "out_of_range"
	CodeUnimplemented      = "unimplemented"
	CodeInternal           = "internal"
	CodeUnavailable        = "unavailable"
	CodeDataLoss           = "data_loss"
	CodeUnauthenticated    = "unauthenticated"
)

// httpStatusToCode infers a Connect error code from a bare HTTP status when
// the response body carries no usable Connect Error payload, following the
// HTTP-to-Error-Code table of the Connect protocol.
func httpStatusToCode(status int) string {
	switch status {
	case http.StatusBadRequest:
		return CodeInternal
	case http.StatusUnauthorized:
		return CodeUnauthenticated
	case http.StatusForbidden:
		return CodePermissionDenied
	case http.StatusNotFound:
		return CodeUnimplemented
	case http.StatusTooManyRequests:
		return CodeUnavailable
	case http.StatusBadGateway, http.StatusServiceUnavailable, http.StatusGatewayTimeout:
		return CodeUnavailable
	default:
		return CodeUnknown
	}
}

// ErrorDetail is one entry of a Connect Error "details" array. The Value
// keeps the raw JSON of the detail's "value" property: depending on the
// server it is either the protoJSON rendering of the detail message or the
// base64-encoded binary protobuf form described by the Connect protocol.
// Use String to get a best-effort human/machine readable rendering.
type ErrorDetail struct {
	Type  string
	Value interface{}
}

// String renders the detail value for logging or for machine-readable
// reason extraction (for example google.protobuf.StringValue details).
func (d ErrorDetail) String() string {
	switch v := d.Value.(type) {
	case nil:
		return ""
	case string:
		return v
	case map[string]interface{}:
		// Inline protoJSON form such as {"value": "RATE_LIMITED"}.
		if inner, ok := v["value"]; ok {
			if s, ok := inner.(string); ok {
				return s
			}
		}
		return fmt.Sprintf("%v", v)
	default:
		return fmt.Sprintf("%v", v)
	}
}

// ConnectError is the Go representation of a Connect protocol error. It is
// returned (never a success value) for unary failures, unary gateway
// failures, and server-streaming end-frame failures.
//
// It preserves everything a caller needs to branch on the failure:
// the HTTP status, the Connect code and message, the details array, the
// response metadata (headers, including trailer metadata merged from stream
// end frames), the x-tokuly-error machine-readable reason header, and the
// raw body for non-JSON error responses.
type ConnectError struct {
	// HTTPStatus is the HTTP response status code (200 for streaming
	// end-frame errors, which always arrive with HTTP 200 OK).
	HTTPStatus int
	// Code is the snake_case Connect error code, for example
	// "resource_exhausted".
	Code string
	// Message is the human-readable Connect error message.
	Message string
	// Details carries the Connect Error "details" array, if any.
	Details []ErrorDetail
	// Metadata holds the response headers. For streaming errors it also
	// merges the end-stream trailer metadata.
	Metadata http.Header
	// Reason is the machine-readable x-tokuly-error header value, or "".
	Reason string
	// RawBody holds the response body verbatim when the error response is
	// not Connect JSON (for example a plain-text gateway failure).
	RawBody string
}

// Error implements the error interface.
func (e *ConnectError) Error() string {
	var sb strings.Builder
	sb.WriteString("tokuly: connect error")
	if e.Code != "" {
		sb.WriteString(" code=" + e.Code)
	}
	if e.HTTPStatus != 0 {
		fmt.Fprintf(&sb, " http_status=%d", e.HTTPStatus)
	}
	if e.Reason != "" {
		sb.WriteString(" reason=" + e.Reason)
	}
	if e.Message != "" {
		sb.WriteString(": " + e.Message)
	} else if e.RawBody != "" {
		sb.WriteString(": " + trunc(e.RawBody, 200))
	}
	return sb.String()
}

func trunc(s string, n int) string {
	if len(s) <= n {
		return s
	}
	return s[:n] + "..."
}

// newConnectError builds a *ConnectError from a parsed Connect Error JSON
// body, attaching transport metadata.
func newConnectError(status int, code, message string, details []ErrorDetail, header http.Header, rawBody string) *ConnectError {
	meta := http.Header{}
	for k, v := range header {
		meta[k] = append([]string(nil), v...)
	}
	return &ConnectError{
		HTTPStatus: status,
		Code:       code,
		Message:    message,
		Details:    details,
		Metadata:   meta,
		Reason:     header.Get("x-tokuly-error"),
		RawBody:    rawBody,
	}
}

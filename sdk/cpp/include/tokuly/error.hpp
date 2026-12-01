// Tokuly C++ SDK — Connect error model.
//
// Every non-successful RPC surfaces as a tokuly::ConnectError, never as a
// half-filled response object. The error preserves the HTTP status, the
// Connect `code`/`message`/`details`, all response headers/metadata, the
// machine-readable `x-tokuly-error` reason, and the raw body for
// non-JSON gateway failures.
#pragma once

#include <map>
#include <stdexcept>
#include <string>

#include "tokuly/json.hpp"

namespace tokuly {

// Connect protocol error codes (https://connectrpc.com/docs/protocol/#error-codes).
enum class Code : int {
  Canceled = 0,
  Unknown = 1,
  InvalidArgument = 2,
  DeadlineExceeded = 3,
  NotFound = 4,
  AlreadyExists = 5,
  PermissionDenied = 6,
  ResourceExhausted = 7,
  FailedPrecondition = 8,
  Aborted = 9,
  OutOfRange = 10,
  Unimplemented = 11,
  Internal = 12,
  Unavailable = 13,
  DataLoss = 14,
  Unauthenticated = 15,
};

// Parses a Connect snake_case code ("permission_denied", "not_found", ...).
// Unknown names map to Code::Unknown.
Code code_from_string(const std::string& name);
std::string code_to_string(Code code);

// Maps a Connect code to the HTTP status the protocol uses for it.
int http_status_for_code(Code code);

class ConnectError : public std::runtime_error {
 public:
  ConnectError(int http_status, Code code, std::string message, Json details,
              std::map<std::string, std::string> headers, std::string tokuly_reason,
              std::string raw_body);

  int http_status() const { return http_status_; }
  Code code() const { return code_; }
  std::string code_string() const { return code_to_string(code_); }
  const Json& details() const { return details_; }
  const std::map<std::string, std::string>& headers() const { return headers_; }
  // Value of the `x-tokuly-error` response header, or empty when absent.
  // Header names are stored lower-cased.
  const std::string& tokuly_reason() const { return tokuly_reason_; }
  // Body as received when it was not a Connect JSON error envelope.
  const std::string& raw_body() const { return raw_body_; }

  // Looks up a response header case-insensitively (empty when absent).
  std::string header(const std::string& name) const;

 private:
  int http_status_;
  Code code_;
  Json details_;
  std::map<std::string, std::string> headers_;
  std::string tokuly_reason_;
  std::string raw_body_;
};

// Builds a ConnectError from an HTTP response (status, headers, body).
ConnectError error_from_response(int http_status,
                                const std::map<std::string, std::string>& headers,
                                const std::string& body);

// Builds a ConnectError from a Connect end-stream envelope:
// {"metadata": {...}, "error": {"code": ..., "message": ..., "details": [...]}}.
ConnectError error_from_end_envelope(int http_status,
                                    const std::map<std::string, std::string>& headers,
                                    const Json& envelope);

}  // namespace tokuly

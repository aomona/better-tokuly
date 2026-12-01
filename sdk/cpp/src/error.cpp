// Tokuly C++ SDK — ConnectError implementation.
#include "tokuly/error.hpp"

#include <algorithm>
#include <cctype>

namespace tokuly {
namespace {

std::string lower(std::string s) {
  std::transform(s.begin(), s.end(), s.begin(),
                 [](unsigned char c) { return static_cast<char>(std::tolower(c)); });
  return s;
}

std::string header_lookup(const std::map<std::string, std::string>& headers, const std::string& name) {
  auto it = headers.find(lower(name));
  return it == headers.end() ? std::string() : it->second;
}

bool header_is_json(const std::map<std::string, std::string>& headers) {
  std::string content_type = lower(header_lookup(headers, "content-type"));
  return content_type.find("json") != std::string::npos;
}

}  // namespace

Code code_from_string(const std::string& name) {
  if (name == "canceled") return Code::Canceled;
  if (name == "unknown") return Code::Unknown;
  if (name == "invalid_argument") return Code::InvalidArgument;
  if (name == "deadline_exceeded") return Code::DeadlineExceeded;
  if (name == "not_found") return Code::NotFound;
  if (name == "already_exists") return Code::AlreadyExists;
  if (name == "permission_denied") return Code::PermissionDenied;
  if (name == "resource_exhausted") return Code::ResourceExhausted;
  if (name == "failed_precondition") return Code::FailedPrecondition;
  if (name == "aborted") return Code::Aborted;
  if (name == "out_of_range") return Code::OutOfRange;
  if (name == "unimplemented") return Code::Unimplemented;
  if (name == "internal") return Code::Internal;
  if (name == "unavailable") return Code::Unavailable;
  if (name == "data_loss") return Code::DataLoss;
  if (name == "unauthenticated") return Code::Unauthenticated;
  return Code::Unknown;
}

std::string code_to_string(Code code) {
  switch (code) {
    case Code::Canceled: return "canceled";
    case Code::Unknown: return "unknown";
    case Code::InvalidArgument: return "invalid_argument";
    case Code::DeadlineExceeded: return "deadline_exceeded";
    case Code::NotFound: return "not_found";
    case Code::AlreadyExists: return "already_exists";
    case Code::PermissionDenied: return "permission_denied";
    case Code::ResourceExhausted: return "resource_exhausted";
    case Code::FailedPrecondition: return "failed_precondition";
    case Code::Aborted: return "aborted";
    case Code::OutOfRange: return "out_of_range";
    case Code::Unimplemented: return "unimplemented";
    case Code::Internal: return "internal";
    case Code::Unavailable: return "unavailable";
    case Code::DataLoss: return "data_loss";
    case Code::Unauthenticated: return "unauthenticated";
  }
  return "unknown";
}

int http_status_for_code(Code code) {
  switch (code) {
    case Code::Canceled: return 499;
    case Code::Unknown: return 500;
    case Code::InvalidArgument: return 400;
    case Code::DeadlineExceeded: return 504;
    case Code::NotFound: return 404;
    case Code::AlreadyExists: return 409;
    case Code::PermissionDenied: return 403;
    case Code::ResourceExhausted: return 429;
    case Code::FailedPrecondition: return 400;
    case Code::Aborted: return 409;
    case Code::OutOfRange: return 400;
    case Code::Unimplemented: return 501;
    case Code::Internal: return 500;
    case Code::Unavailable: return 503;
    case Code::DataLoss: return 500;
    case Code::Unauthenticated: return 401;
  }
  return 500;
}

ConnectError::ConnectError(int http_status, Code code, std::string message, Json details,
                           std::map<std::string, std::string> headers, std::string tokuly_reason,
                           std::string raw_body)
    : std::runtime_error("tokuly: " + code_to_string(code) + ": " +
                         (message.empty() ? ("http status " + std::to_string(http_status)) : message)),
      http_status_(http_status),
      code_(code),
      details_(std::move(details)),
      headers_(std::move(headers)),
      tokuly_reason_(std::move(tokuly_reason)),
      raw_body_(std::move(raw_body)) {}

std::string ConnectError::header(const std::string& name) const { return header_lookup(headers_, name); }

ConnectError error_from_response(int http_status, const std::map<std::string, std::string>& headers,
                                const std::string& body) {
  std::string reason = header_lookup(headers, "x-tokuly-error");
  if (header_is_json(headers)) {
    try {
      Json parsed = parse_json(body.empty() ? "{}" : body);
      std::string code_name = parsed.contains("code") && parsed["code"].is_string()
                                  ? parsed["code"].as_string()
                                  : "unknown";
      std::string message = parsed.contains("message") && parsed["message"].is_string()
                                ? parsed["message"].as_string()
                                : "";
      Json details = parsed.contains("details") ? parsed["details"] : Json::array();
      return ConnectError(http_status, code_from_string(code_name), message, details, headers, reason, "");
    } catch (const JsonError&) {
      // Fall through to raw-body handling below.
    }
  }
  return ConnectError(http_status, Code::Unknown, body, Json::array(), headers, reason, body);
}

ConnectError error_from_end_envelope(int http_status,
                                    const std::map<std::string, std::string>& headers, const Json& envelope) {
  std::string reason = header_lookup(headers, "x-tokuly-error");
  if (!envelope.is_object() || !envelope.contains("error") || envelope["error"].is_null()) {
    return ConnectError(http_status, Code::Unknown, "stream ended with an error", Json::array(),
                        headers, reason, envelope.dump());
  }
  const Json& error = envelope["error"];
  std::string code_name =
      error.contains("code") && error["code"].is_string() ? error["code"].as_string() : "unknown";
  std::string message =
      error.contains("message") && error["message"].is_string() ? error["message"].as_string() : "";
  Json details = error.contains("details") ? error["details"] : Json::array();
  return ConnectError(http_status, code_from_string(code_name), message, details, headers, reason, "");
}

}  // namespace tokuly

// Tokuly C++ SDK — typed client.
//
// The Client owns the transport and configuration. Generated per-service
// classes (tokuly/generated/services_*.hpp) call into it; every RPC keeps
// the full Connect error model (see error.hpp).
//
// Transport selection:
//   - Unary RPCs use Connect JSON: POST {baseUrl}/{service}/{method} with
//     `content-type: application/json` and `connect-protocol-version: 1`.
//   - Server-streaming RPCs use Connect streaming JSON: the same path with
//     `content-type: application/connect+json`; the request is sent as a
//     single envelope and responses are decoded incrementally envelope by
//     envelope (never fully buffered before the first callback).
#pragma once

#include <cstdint>
#include <functional>
#include <map>
#include <memory>
#include <string>
#include <vector>

#include "tokuly/error.hpp"
#include "tokuly/http.hpp"
#include "tokuly/json.hpp"
#include "tokuly/types.hpp"

namespace tokuly {

struct ClientOptions {
  // Base URL of the Tokuly API, e.g. "https://api.tokuly.com". A trailing
  // slash is stripped. Only http(s):// URLs are accepted.
  std::string base_url;
  // Static bearer token. Sent as `Authorization: Bearer <token>`.
  std::string access_token;
  // Called before every request when no static token is set (or always when
  // prefer_provider is true). Lets callers refresh tokens externally; the
  // SDK itself never performs refresh-token rotation.
  std::function<std::string()> token_provider;
  bool prefer_provider = false;
  // Sent as the `x-tokuly-client` header when set.
  std::string client_platform;
  // Extra headers added to every request.
  std::map<std::string, std::string> headers;
  // Per-call timeout in milliseconds (connect + transfer). <= 0 disables.
  int64_t timeout_ms = 30000;
  // Custom transport (defaults to SocketHttpTransport). Needed for https://
  // (see http.hpp) or proxies: implement HttpTransport.
  std::shared_ptr<HttpTransport> transport;
};

class Client {
 public:
  explicit Client(ClientOptions options);

  const ClientOptions& options() const { return options_; }
  const std::string& base_url() const { return base_url_; }

  // Typed unary call: serializes req to protoJSON, POSTs it, and parses the
  // response into Resp. Throws ConnectError on any failure.
  template <typename Req, typename Resp>
  Resp call(const std::string& path, const Req& request) {
    Json raw = call_unary_raw(path, toJsonValue(request));
    Resp response;
    try {
      fromJsonValue(raw, response);
    } catch (const JsonError& e) {
      throw ConnectError(200, Code::Unknown, std::string("invalid response: ") + e.what(),
                         Json::array(), {}, "", raw.dump());
    }
    return response;
  }

  // Typed server-streaming call. The request is sent as a single Connect
  // envelope; each response envelope is decoded and delivered to on_message
  // as it arrives (return false to stop reading early). Throws ConnectError
  // on transport failure or when the stream ends with an error envelope.
  template <typename Req, typename Resp, typename Callback>
  void call_streaming(const std::string& path, const Req& request, Callback&& on_message) {
    call_streaming_raw(path, toJsonValue(request),
                       [&](Json&& message) {
                         Resp response;
                         try {
                           fromJsonValue(message, response);
                         } catch (const JsonError& e) {
                           throw ConnectError(200, Code::Unknown,
                                              std::string("invalid stream message: ") + e.what(),
                                              Json::array(), {}, "", message.dump());
                         }
                         return on_message(std::move(response));
                       });
  }

  // Convenience: collects every stream message into a vector.
  template <typename Req, typename Resp>
  std::vector<Resp> call_streaming_collect(const std::string& path, const Req& request) {
    std::vector<Resp> out;
    call_streaming<Req, Resp>(path, request, [&](Resp&& message) {
      out.push_back(std::move(message));
      return true;
    });
    return out;
  }

  // Low-level escape hatch (dynamic tier): unary call with raw JSON bodies.
  // Throws ConnectError on any failure. Useful for RPCs outside the
  // generated surface or for fully dynamic dispatch via the catalog.
  Json call_unary_raw(const std::string& path, const Json& request_body);

  // Low-level streaming escape hatch. Delivers each decoded stream message;
  // return false from on_message to stop reading early.
  void call_streaming_raw(const std::string& path, const Json& request_body,
                          std::function<bool(Json&& message)> on_message);

  // The exact headers sent for a call (before transport). Exposed for tests.
  std::map<std::string, std::string> request_headers(const std::string& content_type) const;

 private:
  ClientOptions options_;
  std::string base_url_;
  std::shared_ptr<HttpTransport> transport_;

  std::string resolve_token() const;
  static std::string join_url(const std::string& base, const std::string& path);
  // Encodes a single Connect envelope (flags + big-endian length + payload).
  static std::string encode_envelope(const std::string& payload, uint8_t flags);
};

}  // namespace tokuly

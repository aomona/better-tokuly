// Tokuly C++ SDK — Client implementation (Connect JSON + streaming JSON).
#include "tokuly/client.hpp"

#include <stdexcept>

namespace tokuly {
namespace {

// Reads one Connect envelope from buf starting at pos. Returns false when
// fewer than a full envelope is buffered. Throws ConnectError on framing
// violations (flag bits other than END are reserved).
bool read_envelope(const std::string& buf, size_t& pos, uint8_t& flags, std::string& payload) {
  if (buf.size() - pos < 5) return false;
  flags = static_cast<uint8_t>(buf[pos]);
  uint32_t length = (static_cast<uint32_t>(static_cast<uint8_t>(buf[pos + 1])) << 24) |
                    (static_cast<uint32_t>(static_cast<uint8_t>(buf[pos + 2])) << 16) |
                    (static_cast<uint32_t>(static_cast<uint8_t>(buf[pos + 3])) << 8) |
                    static_cast<uint32_t>(static_cast<uint8_t>(buf[pos + 4]));
  if (length > 64 * 1024 * 1024) throw std::runtime_error("tokuly: envelope too large");
  if (buf.size() - pos - 5 < length) return false;
  payload.assign(buf.data() + pos + 5, length);
  pos += 5 + length;
  return true;
}

// Incrementally decodes a Connect streaming body: data envelopes carry
// {"result": <message>}, the end envelope carries {"metadata": {...}} or
// {"metadata": {...}, "error": {...}}. Every message is delivered through
// on_message before more bytes are consumed — nothing is buffered up front.
void decode_stream_body(const std::string& body, const std::map<std::string, std::string>& headers,
                        std::function<bool(Json&& message)> on_message) {
  size_t pos = 0;
  bool ended = false;
  while (pos < body.size()) {
    uint8_t flags = 0;
    std::string payload;
    if (!read_envelope(body, pos, flags, payload)) {
      throw ConnectError(200, Code::Unknown, "truncated stream envelope", Json::array(), headers,
                         "", body);
    }
    Json envelope;
    try {
      envelope = parse_json(payload);
    } catch (const JsonError& e) {
      throw ConnectError(200, Code::Unknown, std::string("invalid stream envelope: ") + e.what(),
                         Json::array(), headers, "", payload);
    }
    if ((flags & 0x02) != 0) {
      ended = true;
      if (envelope.is_object() && envelope.contains("error") && !envelope["error"].is_null()) {
        throw error_from_end_envelope(200, headers, envelope);
      }
      // Successful end ({"metadata": {...}} or {}).
    } else if (flags != 0x00) {
      throw ConnectError(200, Code::Unknown, "unsupported stream frame flags", Json::array(),
                         headers, "", payload);
    } else {
      if (!envelope.is_object() || !envelope.contains("result")) {
        throw ConnectError(200, Code::Unknown, "stream message missing result", Json::array(),
                           headers, "", payload);
      }
      Json message = envelope["result"];
      if (!on_message(std::move(message))) return;
    }
  }
  if (!ended) {
    throw ConnectError(200, Code::Unknown, "stream ended without end frame", Json::array(),
                       headers, "", body);
  }
}

}  // namespace

Client::Client(ClientOptions options) : options_(std::move(options)) {
  if (options_.base_url.empty()) throw std::invalid_argument("tokuly: base_url is required");
  base_url_ = join_url(options_.base_url, "");
  transport_ = options_.transport ? options_.transport : std::make_shared<SocketHttpTransport>();
}

std::string Client::join_url(const std::string& base, const std::string& path) {
  std::string trimmed = base;
  while (!trimmed.empty() && trimmed.back() == '/') trimmed.pop_back();
  return trimmed + path;
}

std::string Client::resolve_token() const {
  if (options_.token_provider && (options_.prefer_provider || options_.access_token.empty())) {
    std::string token = options_.token_provider();
    if (!token.empty()) return token;
  }
  return options_.access_token;
}

std::map<std::string, std::string> Client::request_headers(const std::string& content_type) const {
  std::map<std::string, std::string> headers;
  headers["content-type"] = content_type;
  headers["connect-protocol-version"] = "1";
  headers["accept"] = content_type;
  std::string token = resolve_token();
  if (!token.empty()) headers["authorization"] = "Bearer " + token;
  if (!options_.client_platform.empty()) headers["x-tokuly-client"] = options_.client_platform;
  for (const auto& kv : options_.headers) headers[kv.first] = kv.second;
  return headers;
}

std::string Client::encode_envelope(const std::string& payload, uint8_t flags) {
  std::string out;
  out.push_back(static_cast<char>(flags));
  uint32_t length = static_cast<uint32_t>(payload.size());
  out.push_back(static_cast<char>((length >> 24) & 0xFF));
  out.push_back(static_cast<char>((length >> 16) & 0xFF));
  out.push_back(static_cast<char>((length >> 8) & 0xFF));
  out.push_back(static_cast<char>(length & 0xFF));
  out += payload;
  return out;
}

Json Client::call_unary_raw(const std::string& path, const Json& request_body) {
  std::string url = join_url(base_url_, path);
  HttpResponse response =
      transport_->post(url, request_headers("application/json"), request_body.dump(),
                       options_.timeout_ms);
  if (response.status < 200 || response.status >= 300) {
    throw error_from_response(response.status, response.headers, response.body);
  }
  try {
    return parse_json(response.body.empty() ? "{}" : response.body);
  } catch (const JsonError& e) {
    throw ConnectError(response.status, Code::Unknown,
                       std::string("invalid response: ") + e.what(), Json::array(),
                       response.headers, "", response.body);
  }
}

void Client::call_streaming_raw(const std::string& path, const Json& request_body,
                                std::function<bool(Json&& message)> on_message) {
  std::string url = join_url(base_url_, path);
  std::string framed = encode_envelope(request_body.dump(), 0x00);
  HttpResponse response = transport_->post(url, request_headers("application/connect+json"), framed,
                                           options_.timeout_ms);
  if (response.status < 200 || response.status >= 300) {
    throw error_from_response(response.status, response.headers, response.body);
  }
  decode_stream_body(response.body, response.headers, std::move(on_message));
}

}  // namespace tokuly

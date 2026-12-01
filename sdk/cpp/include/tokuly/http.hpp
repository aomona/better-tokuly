// Tokuly C++ SDK — HTTP transport.
//
// The SDK talks to Tokuly over the Connect protocol, which is plain HTTPS
// POSTs. The transport is an interface so users can plug in their own HTTP
// stack (e.g. with corporate proxies or custom TLS handling):
//
//   - SocketHttpTransport (default): dependency-free, supports http:// URLs.
//   - CurlHttpTransport (optional): compiled when TOKULY_HAVE_CURL is defined
//     and linked against libcurl; supports https:// URLs.
//
// Production Tokuly endpoints are https://, so use CurlHttpTransport (or a
// custom transport) outside tests and local development.
#pragma once

#include <cstdint>
#include <map>
#include <memory>
#include <string>

namespace tokuly {

struct HttpResponse {
  int status = 0;
  // Header names are stored lower-cased.
  std::map<std::string, std::string> headers;
  std::string body;
};

class HttpTransport {
 public:
  virtual ~HttpTransport() = default;
  // Performs POST url with headers and body. timeout_ms <= 0 means no timeout.
  virtual HttpResponse post(const std::string& url, const std::map<std::string, std::string>& headers,
                            const std::string& body, int64_t timeout_ms) = 0;
};

// Dependency-free HTTP/1.1 transport over POSIX sockets. Supports http://
// URLs (host, 127.0.0.1, localhost, IPv4/IPv6 via getaddrinfo). https://
// URLs throw a descriptive error: rebuild with TOKULY_HAVE_CURL for TLS.
class SocketHttpTransport : public HttpTransport {
 public:
  HttpResponse post(const std::string& url, const std::map<std::string, std::string>& headers,
                    const std::string& body, int64_t timeout_ms) override;
};

#ifdef TOKULY_HAVE_CURL
// libcurl-backed transport with full https:// support.
class CurlHttpTransport : public HttpTransport {
 public:
  HttpResponse post(const std::string& url, const std::map<std::string, std::string>& headers,
                    const std::string& body, int64_t timeout_ms) override;
};
#endif

}  // namespace tokuly

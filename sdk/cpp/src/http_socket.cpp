// Tokuly C++ SDK — dependency-free socket HTTP transport.
#include "tokuly/http.hpp"

#include <arpa/inet.h>
#include <netdb.h>
#include <sys/select.h>
#include <sys/socket.h>
#include <sys/types.h>
#include <unistd.h>

#include <algorithm>
#include <cctype>
#include <cerrno>
#include <cstring>
#include <fcntl.h>
#include <stdexcept>

namespace tokuly {
namespace {

std::string lower(std::string s) {
  std::transform(s.begin(), s.end(), s.begin(),
                 [](unsigned char c) { return static_cast<char>(std::tolower(c)); });
  return s;
}

std::string trim(const std::string& s) {
  size_t begin = 0;
  while (begin < s.size() && (s[begin] == ' ' || s[begin] == '\t')) ++begin;
  size_t end = s.size();
  while (end > begin && (s[end - 1] == ' ' || s[end - 1] == '\t')) --end;
  return s.substr(begin, end - begin);
}

struct ParsedUrl {
  std::string scheme;
  std::string host;
  std::string port;
  std::string path;
};

ParsedUrl parse_url(const std::string& url) {
  ParsedUrl out;
  auto scheme_end = url.find("://");
  if (scheme_end == std::string::npos) throw std::runtime_error("tokuly: invalid URL: " + url);
  out.scheme = lower(url.substr(0, scheme_end));
  std::string rest = url.substr(scheme_end + 3);
  auto path_begin = rest.find('/');
  std::string authority = path_begin == std::string::npos ? rest : rest.substr(0, path_begin);
  out.path = path_begin == std::string::npos ? "/" : rest.substr(path_begin);
  if (out.path.empty()) out.path = "/";
  if (!authority.empty() && authority.front() == '[') {
    auto close = authority.find(']');
    if (close == std::string::npos) throw std::runtime_error("tokuly: invalid URL: " + url);
    out.host = authority.substr(1, close - 1);
    if (close + 1 < authority.size() && authority[close + 1] == ':')
      out.port = authority.substr(close + 2);
  } else {
    auto colon = authority.rfind(':');
    if (colon != std::string::npos && authority.find(':') == colon) {
      out.host = authority.substr(0, colon);
      out.port = authority.substr(colon + 1);
    } else {
      out.host = authority;
    }
  }
  if (out.host.empty()) throw std::runtime_error("tokuly: invalid URL: " + url);
  if (out.port.empty()) out.port = out.scheme == "https" ? "443" : "80";
  return out;
}

class Socket {
 public:
  explicit Socket(int fd) : fd_(fd) {}
  ~Socket() {
    if (fd_ >= 0) ::close(fd_);
  }
  Socket(const Socket&) = delete;
  Socket& operator=(const Socket&) = delete;
  int get() const { return fd_; }

 private:
  int fd_;
};

void wait_writable(int fd, int64_t timeout_ms) {
  fd_set set;
  FD_ZERO(&set);
  FD_SET(fd, &set);
  struct timeval tv {};
  struct timeval* tvp = nullptr;
  if (timeout_ms > 0) {
    tv.tv_sec = timeout_ms / 1000;
    tv.tv_usec = (timeout_ms % 1000) * 1000;
    tvp = &tv;
  }
  int rc = ::select(fd + 1, nullptr, &set, nullptr, tvp);
  if (rc == 0) throw std::runtime_error("tokuly: connection timed out");
  if (rc < 0) throw std::runtime_error("tokuly: select failed");
}

int connect_with_timeout(const std::string& host, const std::string& port, int64_t timeout_ms) {
  struct addrinfo hints {};
  hints.ai_family = AF_UNSPEC;
  hints.ai_socktype = SOCK_STREAM;
  struct addrinfo* list = nullptr;
  if (::getaddrinfo(host.c_str(), port.c_str(), &hints, &list) != 0 || list == nullptr) {
    throw std::runtime_error("tokuly: cannot resolve host: " + host);
  }
  int first_error = 0;
  for (struct addrinfo* info = list; info != nullptr; info = info->ai_next) {
    int fd = ::socket(info->ai_family, info->ai_socktype, info->ai_protocol);
    if (fd < 0) {
      first_error = errno;
      continue;
    }
    int flags = ::fcntl(fd, F_GETFL, 0);
    ::fcntl(fd, F_SETFL, flags | O_NONBLOCK);
    int rc = ::connect(fd, info->ai_addr, info->ai_addrlen);
    if (rc == 0) {
      ::fcntl(fd, F_SETFL, flags);
      ::freeaddrinfo(list);
      return fd;
    }
    if (errno != EINPROGRESS) {
      first_error = errno;
      ::close(fd);
      continue;
    }
    try {
      wait_writable(fd, timeout_ms);
    } catch (...) {
      ::close(fd);
      if (info->ai_next == nullptr) {
        ::freeaddrinfo(list);
        throw;
      }
      first_error = ETIMEDOUT;
      continue;
    }
    int error = 0;
    socklen_t len = sizeof(error);
    if (::getsockopt(fd, SOL_SOCKET, SO_ERROR, &error, &len) != 0 || error != 0) {
      first_error = error != 0 ? error : errno;
      ::close(fd);
      continue;
    }
    ::fcntl(fd, F_SETFL, flags);
    ::freeaddrinfo(list);
    return fd;
  }
  ::freeaddrinfo(list);
  throw std::runtime_error("tokuly: cannot connect to " + host + ":" + port + ": " +
                           std::strerror(first_error));
}

void set_timeouts(int fd, int64_t timeout_ms) {
  if (timeout_ms <= 0) return;
  struct timeval tv {};
  tv.tv_sec = timeout_ms / 1000;
  tv.tv_usec = (timeout_ms % 1000) * 1000;
  ::setsockopt(fd, SOL_SOCKET, SO_RCVTIMEO, &tv, sizeof(tv));
  ::setsockopt(fd, SOL_SOCKET, SO_SNDTIMEO, &tv, sizeof(tv));
}

void send_all(int fd, const char* data, size_t size) {
  size_t sent = 0;
  while (sent < size) {
    ssize_t rc = ::send(fd, data + sent, size - sent, MSG_NOSIGNAL);
    if (rc < 0) {
      if (errno == EINTR) continue;
      throw std::runtime_error(std::string("tokuly: send failed: ") + std::strerror(errno));
    }
    sent += static_cast<size_t>(rc);
  }
}

std::string decode_chunked(const std::string& raw) {
  std::string out;
  size_t pos = 0;
  while (true) {
    size_t eol = raw.find("\r\n", pos);
    if (eol == std::string::npos) throw std::runtime_error("tokuly: bad chunked encoding");
    std::string size_line = trim(raw.substr(pos, eol - pos));
    auto semi = size_line.find(';');
    if (semi != std::string::npos) size_line = size_line.substr(0, semi);
    size_t chunk_size = 0;
    try {
      chunk_size = std::stoul(size_line, nullptr, 16);
    } catch (...) {
      throw std::runtime_error("tokuly: bad chunk size");
    }
    pos = eol + 2;
    if (chunk_size == 0) break;
    if (pos + chunk_size > raw.size()) throw std::runtime_error("tokuly: truncated chunk");
    out.append(raw, pos, chunk_size);
    pos += chunk_size + 2;  // skip trailing CRLF
  }
  return out;
}

}  // namespace

HttpResponse SocketHttpTransport::post(const std::string& url,
                                       const std::map<std::string, std::string>& headers,
                                       const std::string& body, int64_t timeout_ms) {
  ParsedUrl parsed = parse_url(url);
  if (parsed.scheme != "http") {
    throw std::runtime_error(
        "tokuly: SocketHttpTransport supports http:// URLs only (got scheme '" + parsed.scheme +
        "'). Use CurlHttpTransport (TOKULY_HAVE_CURL) or a custom HttpTransport for https://, "
        "e.g. the production Tokuly API.");
  }
  Socket socket(connect_with_timeout(parsed.host, parsed.port, timeout_ms));
  set_timeouts(socket.get(), timeout_ms);

  std::string request = "POST " + parsed.path + " HTTP/1.1\r\n";
  request += "Host: " + parsed.host + "\r\n";
  for (const auto& kv : headers) request += kv.first + ": " + kv.second + "\r\n";
  request += "Content-Length: " + std::to_string(body.size()) + "\r\n";
  request += "Connection: close\r\n\r\n";
  send_all(socket.get(), request.data(), request.size());
  if (!body.empty()) send_all(socket.get(), body.data(), body.size());

  std::string raw;
  char buf[65536];
  while (true) {
    ssize_t rc = ::recv(socket.get(), buf, sizeof(buf), 0);
    if (rc < 0) {
      if (errno == EINTR) continue;
      throw std::runtime_error(std::string("tokuly: recv failed: ") + std::strerror(errno));
    }
    if (rc == 0) break;
    raw.append(buf, static_cast<size_t>(rc));
  }

  size_t header_end = raw.find("\r\n\r\n");
  if (header_end == std::string::npos) throw std::runtime_error("tokuly: malformed HTTP response");
  std::string header_block = raw.substr(0, header_end);
  std::string response_body = raw.substr(header_end + 4);

  size_t line_end = header_block.find("\r\n");
  std::string status_line =
      line_end == std::string::npos ? header_block : header_block.substr(0, line_end);
  int status = 0;
  {
    size_t first_space = status_line.find(' ');
    if (first_space != std::string::npos) {
      try {
        status = std::stoi(status_line.substr(first_space + 1));
      } catch (...) {
        status = 0;
      }
    }
  }
  if (status == 0) throw std::runtime_error("tokuly: malformed HTTP status line");

  HttpResponse response;
  response.status = status;
  size_t pos = line_end == std::string::npos ? std::string::npos : line_end + 2;
  while (pos != std::string::npos && pos < header_block.size()) {
    size_t eol = header_block.find("\r\n", pos);
    std::string line = header_block.substr(pos, eol == std::string::npos ? eol : eol - pos);
    auto colon = line.find(':');
    if (colon != std::string::npos) {
      response.headers[lower(trim(line.substr(0, colon)))] = trim(line.substr(colon + 1));
    }
    if (eol == std::string::npos) break;
    pos = eol + 2;
  }
  auto transfer = response.headers.find("transfer-encoding");
  if (transfer != response.headers.end() && lower(transfer->second).find("chunked") != std::string::npos) {
    response.body = decode_chunked(response_body);
  } else {
    auto content_length = response.headers.find("content-length");
    if (content_length != response.headers.end()) {
      try {
        size_t want = std::stoul(trim(content_length->second));
        if (response_body.size() > want) response_body.resize(want);
      } catch (...) {
      }
    }
    response.body = response_body;
  }
  return response;
}

}  // namespace tokuly

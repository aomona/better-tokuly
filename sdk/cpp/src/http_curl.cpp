// Tokuly C++ SDK — optional libcurl transport (https support).
//
// Compiled only when TOKULY_HAVE_CURL is defined. Link with -lcurl.
#ifdef TOKULY_HAVE_CURL
#include "tokuly/http.hpp"

#include <curl/curl.h>

#include <algorithm>
#include <cctype>
#include <stdexcept>

namespace tokuly {
namespace {

std::string curl_lower(std::string s) {
  std::transform(s.begin(), s.end(), s.begin(),
                 [](unsigned char c) { return static_cast<char>(std::tolower(c)); });
  return s;
}

size_t write_body(char* ptr, size_t size, size_t nmemb, void* userdata) {
  auto* body = static_cast<std::string*>(userdata);
  body->append(ptr, size * nmemb);
  return size * nmemb;
}

std::string trim_header(const std::string& s) {
  size_t begin = 0;
  while (begin < s.size() && (s[begin] == ' ' || s[begin] == '\t')) ++begin;
  size_t end = s.size();
  while (end > begin && (s[end - 1] == ' ' || s[end - 1] == '\t' || s[end - 1] == '\r' ||
                         s[end - 1] == '\n'))
    --end;
  return s.substr(begin, end - begin);
}

size_t write_header(char* ptr, size_t size, size_t nmemb, void* userdata) {
  auto* headers = static_cast<std::map<std::string, std::string>*>(userdata);
  std::string line(ptr, size * nmemb);
  auto colon = line.find(':');
  if (colon != std::string::npos) {
    (*headers)[curl_lower(trim_header(line.substr(0, colon)))] = trim_header(line.substr(colon + 1));
  }
  return size * nmemb;
}

struct CurlHeaders {
  curl_slist* list = nullptr;
  ~CurlHeaders() {
    if (list) curl_slist_free_all(list);
  }
};

}  // namespace

HttpResponse CurlHttpTransport::post(const std::string& url,
                                     const std::map<std::string, std::string>& headers,
                                     const std::string& body, int64_t timeout_ms) {
  CURL* curl = curl_easy_init();
  if (!curl) throw std::runtime_error("tokuly: curl_easy_init failed");
  struct Guard {
    CURL* handle;
    ~Guard() { curl_easy_cleanup(handle); }
  } guard{curl};

  HttpResponse response;
  CurlHeaders header_list;
  for (const auto& kv : headers) {
    std::string line = kv.first + ": " + kv.second;
    header_list.list = curl_slist_append(header_list.list, line.c_str());
  }
  header_list.list = curl_slist_append(header_list.list, "Expect:");

  curl_easy_setopt(curl, CURLOPT_URL, url.c_str());
  curl_easy_setopt(curl, CURLOPT_POST, 1L);
  curl_easy_setopt(curl, CURLOPT_HTTPHEADER, header_list.list);
  curl_easy_setopt(curl, CURLOPT_POSTFIELDS, body.data());
  curl_easy_setopt(curl, CURLOPT_POSTFIELDSIZE, static_cast<long>(body.size()));
  curl_easy_setopt(curl, CURLOPT_WRITEFUNCTION, write_body);
  curl_easy_setopt(curl, CURLOPT_WRITEDATA, &response.body);
  curl_easy_setopt(curl, CURLOPT_HEADERFUNCTION, write_header);
  curl_easy_setopt(curl, CURLOPT_HEADERDATA, &response.headers);
  curl_easy_setopt(curl, CURLOPT_FOLLOWLOCATION, 0L);
  if (timeout_ms > 0) curl_easy_setopt(curl, CURLOPT_TIMEOUT_MS, static_cast<long>(timeout_ms));

  CURLcode rc = curl_easy_perform(curl);
  if (rc != CURLE_OK) throw std::runtime_error(std::string("tokuly: curl failed: ") + curl_easy_strerror(rc));
  long status = 0;
  curl_easy_getinfo(curl, CURLINFO_RESPONSE_CODE, &status);
  response.status = static_cast<int>(status);
  return response;
}

}  // namespace tokuly
#endif  // TOKULY_HAVE_CURL

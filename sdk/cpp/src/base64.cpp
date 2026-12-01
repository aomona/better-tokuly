// Tokuly C++ SDK — base64 implementation.
#include "tokuly/base64.hpp"

#include <stdexcept>

namespace tokuly {
namespace {
const char kAlphabet[] = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/";

int decode_char(char c) {
  if (c >= 'A' && c <= 'Z') return c - 'A';
  if (c >= 'a' && c <= 'z') return c - 'a' + 26;
  if (c >= '0' && c <= '9') return c - '0' + 52;
  if (c == '+') return 62;
  if (c == '/') return 63;
  return -1;
}
}  // namespace

std::string base64_encode(const uint8_t* data, size_t size) {
  std::string out;
  out.reserve(((size + 2) / 3) * 4);
  for (size_t i = 0; i < size; i += 3) {
    uint32_t group = static_cast<uint32_t>(data[i]) << 16;
    if (i + 1 < size) group |= static_cast<uint32_t>(data[i + 1]) << 8;
    if (i + 2 < size) group |= data[i + 2];
    out.push_back(kAlphabet[(group >> 18) & 0x3F]);
    out.push_back(kAlphabet[(group >> 12) & 0x3F]);
    out.push_back(i + 1 < size ? kAlphabet[(group >> 6) & 0x3F] : '=');
    out.push_back(i + 2 < size ? kAlphabet[group & 0x3F] : '=');
  }
  return out;
}

std::string base64_decode(const std::string& text) {
  if (text.size() % 4 != 0) throw std::runtime_error("invalid base64 length");
  size_t padding = 0;
  if (!text.empty() && text.back() == '=') {
    padding = 1;
    if (text.size() >= 2 && text[text.size() - 2] == '=') padding = 2;
  }
  std::string out;
  out.reserve((text.size() / 4) * 3);
  for (size_t i = 0; i < text.size(); i += 4) {
    int vals[4];
    for (int k = 0; k < 4; ++k) {
      char c = text[i + k];
      if (c == '=') {
        if (i + 4 != text.size() || k < 2) throw std::runtime_error("invalid base64 padding");
        vals[k] = 0;
      } else {
        vals[k] = decode_char(c);
        if (vals[k] < 0) throw std::runtime_error("invalid base64 character");
      }
    }
    uint32_t group = (static_cast<uint32_t>(vals[0]) << 18) | (static_cast<uint32_t>(vals[1]) << 12) |
                     (static_cast<uint32_t>(vals[2]) << 6) | static_cast<uint32_t>(vals[3]);
    out.push_back(static_cast<char>((group >> 16) & 0xFF));
    if (padding == 0 || i + 4 != text.size() || padding < 2)
      out.push_back(static_cast<char>((group >> 8) & 0xFF));
    if (padding == 0 || i + 4 != text.size()) out.push_back(static_cast<char>(group & 0xFF));
  }
  return out;
}

}  // namespace tokuly

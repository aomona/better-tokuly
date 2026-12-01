// Tokuly C++ SDK — base64 (RFC 4648) helpers for protoJSON bytes fields.
#pragma once

#include <cstdint>
#include <string>
#include <vector>

namespace tokuly {

// Standard base64 with padding, as used by protoJSON for bytes fields.
std::string base64_encode(const uint8_t* data, size_t size);
inline std::string base64_encode(const std::string& data) {
  return base64_encode(reinterpret_cast<const uint8_t*>(data.data()), data.size());
}
inline std::string base64_encode(const std::vector<uint8_t>& data) {
  return base64_encode(data.data(), data.size());
}

// Throws std::runtime_error on invalid input. Both padded and unpadded
// input are accepted; URL-safe alphabet is NOT accepted (protoJSON uses
// standard base64).
std::string base64_decode(const std::string& text);

}  // namespace tokuly

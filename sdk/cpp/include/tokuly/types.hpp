// Tokuly C++ SDK — core value types and protoJSON conversion helpers.
//
// google.protobuf.Timestamp is the only well-known type used by the Tokuly
// API surface; it maps to tokuly::Timestamp with RFC 3339 encoding, exactly
// like protoJSON. This header also defines the toJsonValue/fromJsonValue
// overload set that the generated message code builds on.
#pragma once

#include <cstdint>
#include <map>
#include <memory>
#include <optional>
#include <string>
#include <vector>

#include "tokuly/base64.hpp"
#include "tokuly/error.hpp"
#include "tokuly/json.hpp"

namespace tokuly {

// RFC 3339 timestamp, e.g. "2026-12-01T10:00:00Z". Mirrors
// google.protobuf.Timestamp (seconds since Unix epoch + nanos).
struct Timestamp {
  int64_t seconds = 0;
  int32_t nanos = 0;

  std::string to_rfc3339() const;
  static Timestamp parse_rfc3339(const std::string& text);
  bool operator==(const Timestamp& other) const {
    return seconds == other.seconds && nanos == other.nanos;
  }
  bool operator!=(const Timestamp& other) const { return !(*this == other); }
};

// --- protoJSON scalar conversions ------------------------------------------------

inline Json toJsonValue(bool value) { return Json(value); }
inline Json toJsonValue(int32_t value) { return Json(static_cast<int64_t>(value)); }
inline Json toJsonValue(uint32_t value) { return Json(static_cast<uint64_t>(value)); }
// protoJSON encodes 64-bit integers as strings to survive JSON number limits.
inline Json toJsonValue(int64_t value) { return Json(std::to_string(value)); }
inline Json toJsonValue(uint64_t value) { return Json(std::to_string(value)); }
inline Json toJsonValue(double value) { return Json(value); }
inline Json toJsonValue(const std::string& value) { return Json(value); }
inline Json toJsonValue(const char* value) { return Json(std::string(value)); }
inline Json toJsonValue(const Timestamp& value) { return Json(value.to_rfc3339()); }
inline const Json& toJsonValue(const Json& value) { return value; }

// bytes <-> base64 string. The byte content lives in a std::string.
struct Bytes {
  std::string data;
  Bytes() = default;
  Bytes(std::string d) : data(std::move(d)) {}
  bool operator==(const Bytes& other) const { return data == other.data; }
  bool operator!=(const Bytes& other) const { return !(*this == other); }
};
inline Json toJsonValue(const Bytes& value) { return Json(base64_encode(value.data)); }

inline void fromJsonValue(const Json& json, bool& out) {
  if (!json.is_bool()) throw JsonError("expected bool");
  out = json.as_bool();
}
inline void fromJsonValue(const Json& json, int32_t& out) {
  if (json.is_string()) {
    try {
      out = std::stoi(json.as_string());
      return;
    } catch (...) {
      throw JsonError("invalid int32 value");
    }
  }
  if (!json.is_number()) throw JsonError("expected int32");
  out = static_cast<int32_t>(json.as_int());
}
inline void fromJsonValue(const Json& json, uint32_t& out) {
  if (json.is_string()) {
    try {
      out = static_cast<uint32_t>(std::stoul(json.as_string()));
      return;
    } catch (...) {
      throw JsonError("invalid uint32 value");
    }
  }
  if (!json.is_number()) throw JsonError("expected uint32");
  out = static_cast<uint32_t>(json.as_uint());
}
// Accepts both the canonical string form and plain numbers.
inline void fromJsonValue(const Json& json, int64_t& out) {
  if (json.is_string()) {
    try {
      out = std::stoll(json.as_string());
      return;
    } catch (...) {
      throw JsonError("invalid int64 value");
    }
  }
  if (!json.is_number()) throw JsonError("expected int64");
  out = json.as_int();
}
inline void fromJsonValue(const Json& json, uint64_t& out) {
  if (json.is_string()) {
    try {
      out = std::stoull(json.as_string());
      return;
    } catch (...) {
      throw JsonError("invalid uint64 value");
    }
  }
  if (!json.is_number()) throw JsonError("expected uint64");
  out = json.as_uint();
}
inline void fromJsonValue(const Json& json, double& out) {
  if (json.is_string()) {
    try {
      out = std::stod(json.as_string());
      return;
    } catch (...) {
      throw JsonError("invalid double value");
    }
  }
  if (!json.is_number()) throw JsonError("expected double");
  out = json.as_double();
}
inline void fromJsonValue(const Json& json, std::string& out) {
  if (!json.is_string()) throw JsonError("expected string");
  out = json.as_string();
}
inline void fromJsonValue(const Json& json, Timestamp& out) {
  if (!json.is_string()) throw JsonError("expected Timestamp string");
  out = Timestamp::parse_rfc3339(json.as_string());
}
inline void fromJsonValue(const Json& json, Bytes& out) {
  if (!json.is_string()) throw JsonError("expected base64 string");
  try {
    out.data = base64_decode(json.as_string());
  } catch (const std::exception& e) {
    throw JsonError(std::string("invalid base64: ") + e.what());
  }
}
inline void fromJsonValue(const Json& json, Json& out) { out = json; }

// --- map keys (protoJSON maps are JSON objects, so keys are strings) ------------------

inline std::string toJsonKey(const std::string& key) { return key; }
inline std::string toJsonKey(bool key) { return key ? "true" : "false"; }
template <typename Key>
std::string toJsonKey(Key key) {
  return std::to_string(key);
}

inline void fromJsonKey(const std::string& text, std::string& out) { out = text; }
inline void fromJsonKey(const std::string& text, bool& out) {
  if (text == "true") out = true;
  else if (text == "false") out = false;
  else throw JsonError("invalid map key");
}
inline void fromJsonKey(const std::string& text, int32_t& out) {
  try {
    out = std::stoi(text);
  } catch (...) {
    throw JsonError("invalid map key");
  }
}
inline void fromJsonKey(const std::string& text, uint32_t& out) {
  try {
    out = static_cast<uint32_t>(std::stoul(text));
  } catch (...) {
    throw JsonError("invalid map key");
  }
}
inline void fromJsonKey(const std::string& text, int64_t& out) {
  try {
    out = std::stoll(text);
  } catch (...) {
    throw JsonError("invalid map key");
  }
}
inline void fromJsonKey(const std::string& text, uint64_t& out) {
  try {
    out = std::stoull(text);
  } catch (...) {
    throw JsonError("invalid map key");
  }
}

// --- containers and wrappers -----------------------------------------------------

template <typename T>
Json toJsonValue(const std::vector<T>& values) {
  Json out = Json::array();
  for (const auto& item : values) out.push_back(toJsonValue(item));
  return out;
}
template <typename T>
Json toJsonValue(const std::vector<std::unique_ptr<T>>& values) {
  Json out = Json::array();
  for (const auto& item : values) {
    if (!item) throw JsonError("null message in repeated field");
    out.push_back(toJsonValue(*item));
  }
  return out;
}
template <typename Key, typename T>
Json toJsonValue(const std::map<Key, T>& values) {
  Json out = Json::object();
  for (const auto& kv : values) out[toJsonKey(kv.first)] = toJsonValue(kv.second);
  return out;
}
template <typename Key, typename T>
Json toJsonValue(const std::map<Key, std::unique_ptr<T>>& values) {
  Json out = Json::object();
  for (const auto& kv : values) {
    if (!kv.second) throw JsonError("null message in map field");
    out[toJsonKey(kv.first)] = toJsonValue(*kv.second);
  }
  return out;
}
template <typename T>
Json toJsonValue(const std::unique_ptr<T>& value) {
  if (!value) return Json();
  return toJsonValue(*value);
}
template <typename T>
Json toJsonValue(const std::optional<T>& value) {
  if (!value) return Json();
  return toJsonValue(*value);
}

template <typename T>
void fromJsonValue(const Json& json, std::vector<T>& out) {
  if (json.is_null()) {
    out.clear();
    return;
  }
  if (!json.is_array()) throw JsonError("expected array");
  out.clear();
  for (const auto& item : json.as_array()) {
    T value{};
    fromJsonValue(item, value);
    out.push_back(std::move(value));
  }
}
template <typename T>
void fromJsonValue(const Json& json, std::vector<std::unique_ptr<T>>& out) {
  if (json.is_null()) {
    out.clear();
    return;
  }
  if (!json.is_array()) throw JsonError("expected array");
  out.clear();
  for (const auto& item : json.as_array()) {
    auto value = std::make_unique<T>();
    fromJsonValue(item, *value);
    out.push_back(std::move(value));
  }
}
template <typename Key, typename T>
void fromJsonValue(const Json& json, std::map<Key, T>& out) {
  if (json.is_null()) {
    out.clear();
    return;
  }
  if (!json.is_object()) throw JsonError("expected object");
  out.clear();
  for (const auto& kv : json.as_object()) {
    Key key{};
    fromJsonKey(kv.first, key);
    T value{};
    fromJsonValue(kv.second, value);
    out[std::move(key)] = std::move(value);
  }
}
template <typename Key, typename T>
void fromJsonValue(const Json& json, std::map<Key, std::unique_ptr<T>>& out) {
  if (json.is_null()) {
    out.clear();
    return;
  }
  if (!json.is_object()) throw JsonError("expected object");
  out.clear();
  for (const auto& kv : json.as_object()) {
    Key key{};
    fromJsonKey(kv.first, key);
    auto value = std::make_unique<T>();
    fromJsonValue(kv.second, *value);
    out[std::move(key)] = std::move(value);
  }
}
template <typename T>
void fromJsonValue(const Json& json, std::optional<T>& out) {
  if (json.is_null()) {
    out.reset();
    return;
  }
  T value{};
  fromJsonValue(json, value);
  out = std::move(value);
}
template <typename T>
void fromJsonValue(const Json& json, std::unique_ptr<T>& out) {
  if (json.is_null()) {
    out.reset();
    return;
  }
  auto value = std::make_unique<T>();
  fromJsonValue(json, *value);
  out = std::move(value);
}

// Deep-copies any generated message through its protoJSON representation.
template <typename T>
T clone_message(const T& value) {
  T out;
  fromJsonValue(toJsonValue(value), out);
  return out;
}

}  // namespace tokuly

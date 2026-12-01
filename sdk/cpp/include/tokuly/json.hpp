// Tokuly C++ SDK — minimal JSON value, parser and serializer.
//
// The SDK intentionally depends only on the C++ standard library. This small
// JSON implementation covers exactly what protoJSON (Connect JSON) needs:
// null, bool, integers (signed/unsigned 64 bit, so int64/uint64 survive),
// doubles, strings (with \u escapes incl. surrogate pairs), arrays and
// objects. It is not a general-purpose JSON library.
#pragma once

#include <cstdint>
#include <map>
#include <memory>
#include <stdexcept>
#include <string>
#include <variant>
#include <vector>

namespace tokuly {

class JsonError : public std::runtime_error {
 public:
  explicit JsonError(const std::string& message) : std::runtime_error(message) {}
};

class Json {
 public:
  enum class Type { Null, Bool, Int, UInt, Double, String, Array, Object };

  using Array = std::vector<Json>;
  using Object = std::map<std::string, Json>;

  Json() : storage_(std::monostate{}) {}
  Json(std::nullptr_t) : storage_(std::monostate{}) {}
  Json(bool value) : storage_(value) {}
  Json(int value) : storage_(static_cast<int64_t>(value)) {}
  Json(unsigned value) : storage_(static_cast<uint64_t>(value)) {}
  Json(int64_t value) : storage_(value) {}
  Json(uint64_t value) : storage_(value) {}
  Json(double value) : storage_(value) {}
  Json(const char* value) : storage_(std::string(value)) {}
  Json(const std::string& value) : storage_(value) {}
  Json(std::string&& value) : storage_(std::move(value)) {}
  Json(const Array& value) : storage_(value) {}
  Json(Array&& value) : storage_(std::move(value)) {}
  Json(const Object& value) : storage_(value) {}
  Json(Object&& value) : storage_(std::move(value)) {}

  static Json array() { return Json(Array{}); }
  static Json object() { return Json(Object{}); }

  Type type() const;
  bool is_null() const { return type() == Type::Null; }
  bool is_bool() const { return type() == Type::Bool; }
  bool is_int() const { return type() == Type::Int; }
  bool is_uint() const { return type() == Type::UInt; }
  bool is_double() const { return type() == Type::Double; }
  bool is_number() const { return is_int() || is_uint() || is_double(); }
  bool is_string() const { return type() == Type::String; }
  bool is_array() const { return type() == Type::Array; }
  bool is_object() const { return type() == Type::Object; }

  bool as_bool() const;
  int64_t as_int() const;
  uint64_t as_uint() const;
  double as_double() const;
  const std::string& as_string() const;
  const Array& as_array() const;
  Array& as_array();
  const Object& as_object() const;
  Object& as_object();

  size_t size() const;
  bool contains(const std::string& key) const;
  const Json& at(const std::string& key) const;
  const Json& at(size_t index) const;
  Json& operator[](const std::string& key);
  const Json& operator[](const std::string& key) const;
  Json& operator[](size_t index);
  const Json& operator[](size_t index) const;
  void push_back(Json value);

  // Serializes to canonical compact JSON. Object keys are sorted
  // (std::map), doubles use shortest round-trip representation.
  std::string dump() const;

  bool operator==(const Json& other) const;
  bool operator!=(const Json& other) const { return !(*this == other); }

 private:
  std::variant<std::monostate, bool, int64_t, uint64_t, double, std::string, Array, Object> storage_;
};

// Parses a complete JSON document; throws JsonError on invalid input.
Json parse_json(const std::string& text);
inline std::string dump_json(const Json& value) { return value.dump(); }

}  // namespace tokuly

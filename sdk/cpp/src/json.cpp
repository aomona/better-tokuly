// Tokuly C++ SDK — JSON parser/serializer implementation.
#include "tokuly/json.hpp"

#include <cctype>
#include <cstdio>
#include <sstream>

namespace tokuly {
namespace {

struct Parser {
  const char* cur;
  const char* end;

  [[noreturn]] void fail(const std::string& what) { throw JsonError("invalid JSON: " + what); }

  void skip_ws() {
    while (cur != end && (*cur == ' ' || *cur == '\t' || *cur == '\n' || *cur == '\r')) ++cur;
  }
  char peek() {
    if (cur == end) fail("unexpected end of input");
    return *cur;
  }
  char take() {
    if (cur == end) fail("unexpected end of input");
    return *cur++;
  }
  void expect(char c) {
    if (take() != c) fail(std::string("expected '") + c + "'");
  }
  void expect_literal(const char* word) {
    for (const char* p = word; *p; ++p) {
      if (cur == end || *cur != *p) fail(std::string("expected '") + word + "'");
      ++cur;
    }
  }

  uint32_t parse_hex4() {
    if (end - cur < 4) fail("bad \\u escape");
    uint32_t code = 0;
    for (int i = 0; i < 4; ++i) {
      char c = *cur++;
      code <<= 4;
      if (c >= '0' && c <= '9') code |= static_cast<uint32_t>(c - '0');
      else if (c >= 'a' && c <= 'f') code |= static_cast<uint32_t>(c - 'a' + 10);
      else if (c >= 'A' && c <= 'F') code |= static_cast<uint32_t>(c - 'A' + 10);
      else fail("bad \\u escape");
    }
    return code;
  }

  static void append_utf8(std::string& out, uint32_t cp) {
    if (cp < 0x80) {
      out.push_back(static_cast<char>(cp));
    } else if (cp < 0x800) {
      out.push_back(static_cast<char>(0xC0 | (cp >> 6)));
      out.push_back(static_cast<char>(0x80 | (cp & 0x3F)));
    } else if (cp < 0x10000) {
      out.push_back(static_cast<char>(0xE0 | (cp >> 12)));
      out.push_back(static_cast<char>(0x80 | ((cp >> 6) & 0x3F)));
      out.push_back(static_cast<char>(0x80 | (cp & 0x3F)));
    } else {
      out.push_back(static_cast<char>(0xF0 | (cp >> 18)));
      out.push_back(static_cast<char>(0x80 | ((cp >> 12) & 0x3F)));
      out.push_back(static_cast<char>(0x80 | ((cp >> 6) & 0x3F)));
      out.push_back(static_cast<char>(0x80 | (cp & 0x3F)));
    }
  }

  std::string parse_string() {
    expect('"');
    std::string out;
    while (true) {
      if (cur == end) fail("unterminated string");
      char c = *cur++;
      if (c == '"') break;
      if (c == '\\') {
        char e = take();
        switch (e) {
          case '"': out.push_back('"'); break;
          case '\\': out.push_back('\\'); break;
          case '/': out.push_back('/'); break;
          case 'b': out.push_back('\b'); break;
          case 'f': out.push_back('\f'); break;
          case 'n': out.push_back('\n'); break;
          case 'r': out.push_back('\r'); break;
          case 't': out.push_back('\t'); break;
          case 'u': {
            uint32_t cp = parse_hex4();
            if (cp >= 0xD800 && cp <= 0xDBFF) {
              if (cur == end || *cur != '\\') fail("lone surrogate");
              ++cur;
              if (cur == end || *cur != 'u') fail("lone surrogate");
              ++cur;
              uint32_t lo = parse_hex4();
              if (lo < 0xDC00 || lo > 0xDFFF) fail("lone surrogate");
              cp = 0x10000 + ((cp - 0xD800) << 10) + (lo - 0xDC00);
            } else if (cp >= 0xDC00 && cp <= 0xDFFF) {
              fail("lone surrogate");
            }
            append_utf8(out, cp);
            break;
          }
          default: fail("bad escape");
        }
      } else {
        if (static_cast<unsigned char>(c) < 0x20) fail("unescaped control character");
        out.push_back(c);
      }
    }
    return out;
  }

  Json parse_number() {
    const char* start = cur;
    if (cur != end && *cur == '-') ++cur;
    if (cur == end) fail("bad number");
    if (*cur == '0') {
      ++cur;
    } else if (*cur >= '1' && *cur <= '9') {
      while (cur != end && *cur >= '0' && *cur <= '9') ++cur;
    } else {
      fail("bad number");
    }
    bool is_double = false;
    if (cur != end && *cur == '.') {
      is_double = true;
      ++cur;
      if (cur == end || *cur < '0' || *cur > '9') fail("bad number");
      while (cur != end && *cur >= '0' && *cur <= '9') ++cur;
    }
    if (cur != end && (*cur == 'e' || *cur == 'E')) {
      is_double = true;
      ++cur;
      if (cur != end && (*cur == '+' || *cur == '-')) ++cur;
      if (cur == end || *cur < '0' || *cur > '9') fail("bad number");
      while (cur != end && *cur >= '0' && *cur <= '9') ++cur;
    }
    std::string token(start, cur);
    try {
      if (is_double) return Json(std::stod(token));
      if (!token.empty() && token[0] == '-') return Json(static_cast<int64_t>(std::stoll(token)));
      return Json(static_cast<uint64_t>(std::stoull(token)));
    } catch (const std::exception&) {
      // Out of 64-bit range: fall back to double (still finite precision).
      try {
        return Json(std::stod(token));
      } catch (const std::exception&) {
        fail("bad number");
      }
    }
    fail("bad number");
  }

  Json parse_value() {
    skip_ws();
    char c = peek();
    if (c == '{') return parse_object();
    if (c == '[') return parse_array();
    if (c == '"') return Json(parse_string());
    if (c == 't') {
      expect_literal("true");
      return Json(true);
    }
    if (c == 'f') {
      expect_literal("false");
      return Json(false);
    }
    if (c == 'n') {
      expect_literal("null");
      return Json();
    }
    if (c == '-' || (c >= '0' && c <= '9')) return parse_number();
    fail("unexpected character");
  }

  Json parse_object() {
    expect('{');
    Json obj = Json::object();
    skip_ws();
    if (peek() == '}') {
      ++cur;
      return obj;
    }
    while (true) {
      skip_ws();
      if (peek() != '"') fail("expected object key");
      std::string key = parse_string();
      skip_ws();
      expect(':');
      obj[key] = parse_value();
      skip_ws();
      char c = take();
      if (c == '}') break;
      if (c != ',') fail("expected ',' or '}'");
    }
    return obj;
  }

  Json parse_array() {
    expect('[');
    Json arr = Json::array();
    skip_ws();
    if (peek() == ']') {
      ++cur;
      return arr;
    }
    while (true) {
      arr.push_back(parse_value());
      skip_ws();
      char c = take();
      if (c == ']') break;
      if (c != ',') fail("expected ',' or ']'");
    }
    return arr;
  }
};

void dump_string(const std::string& s, std::string& out) {
  out.push_back('"');
  char buf[8];
  for (unsigned char c : s) {
    switch (c) {
      case '"': out += "\\\""; break;
      case '\\': out += "\\\\"; break;
      case '\b': out += "\\b"; break;
      case '\f': out += "\\f"; break;
      case '\n': out += "\\n"; break;
      case '\r': out += "\\r"; break;
      case '\t': out += "\\t"; break;
      default:
        if (c < 0x20) {
          std::snprintf(buf, sizeof(buf), "\\u%04x", c);
          out += buf;
        } else {
          out.push_back(static_cast<char>(c));
        }
    }
  }
  out.push_back('"');
}

void dump_value(const Json& v, std::string& out) {
  switch (v.type()) {
    case Json::Type::Null: out += "null"; break;
    case Json::Type::Bool: out += v.as_bool() ? "true" : "false"; break;
    case Json::Type::Int: out += std::to_string(v.as_int()); break;
    case Json::Type::UInt: out += std::to_string(v.as_uint()); break;
    case Json::Type::Double: {
      char buf[32];
      std::snprintf(buf, sizeof(buf), "%.17g", v.as_double());
      out += buf;
      break;
    }
    case Json::Type::String: dump_string(v.as_string(), out); break;
    case Json::Type::Array: {
      out.push_back('[');
      bool first = true;
      for (const auto& item : v.as_array()) {
        if (!first) out.push_back(',');
        first = false;
        dump_value(item, out);
      }
      out.push_back(']');
      break;
    }
    case Json::Type::Object: {
      out.push_back('{');
      bool first = true;
      for (const auto& kv : v.as_object()) {
        if (!first) out.push_back(',');
        first = false;
        dump_string(kv.first, out);
        out.push_back(':');
        dump_value(kv.second, out);
      }
      out.push_back('}');
      break;
    }
  }
}

}  // namespace

Json::Type Json::type() const {
  if (std::holds_alternative<std::monostate>(storage_)) return Type::Null;
  if (std::holds_alternative<bool>(storage_)) return Type::Bool;
  if (std::holds_alternative<int64_t>(storage_)) return Type::Int;
  if (std::holds_alternative<uint64_t>(storage_)) return Type::UInt;
  if (std::holds_alternative<double>(storage_)) return Type::Double;
  if (std::holds_alternative<std::string>(storage_)) return Type::String;
  if (std::holds_alternative<Array>(storage_)) return Type::Array;
  return Type::Object;
}

bool Json::as_bool() const {
  if (auto* p = std::get_if<bool>(&storage_)) return *p;
  throw JsonError("JSON value is not a bool");
}
int64_t Json::as_int() const {
  if (auto* p = std::get_if<int64_t>(&storage_)) return *p;
  if (auto* p = std::get_if<uint64_t>(&storage_)) return static_cast<int64_t>(*p);
  if (auto* p = std::get_if<double>(&storage_)) return static_cast<int64_t>(*p);
  throw JsonError("JSON value is not an integer");
}
uint64_t Json::as_uint() const {
  if (auto* p = std::get_if<uint64_t>(&storage_)) return *p;
  if (auto* p = std::get_if<int64_t>(&storage_)) return static_cast<uint64_t>(*p);
  if (auto* p = std::get_if<double>(&storage_)) return static_cast<uint64_t>(*p);
  throw JsonError("JSON value is not an integer");
}
double Json::as_double() const {
  if (auto* p = std::get_if<double>(&storage_)) return *p;
  if (auto* p = std::get_if<int64_t>(&storage_)) return static_cast<double>(*p);
  if (auto* p = std::get_if<uint64_t>(&storage_)) return static_cast<double>(*p);
  throw JsonError("JSON value is not a number");
}
const std::string& Json::as_string() const {
  if (auto* p = std::get_if<std::string>(&storage_)) return *p;
  throw JsonError("JSON value is not a string");
}
const Json::Array& Json::as_array() const {
  if (auto* p = std::get_if<Array>(&storage_)) return *p;
  throw JsonError("JSON value is not an array");
}
Json::Array& Json::as_array() {
  if (auto* p = std::get_if<Array>(&storage_)) return *p;
  throw JsonError("JSON value is not an array");
}
const Json::Object& Json::as_object() const {
  if (auto* p = std::get_if<Object>(&storage_)) return *p;
  throw JsonError("JSON value is not an object");
}
Json::Object& Json::as_object() {
  if (auto* p = std::get_if<Object>(&storage_)) return *p;
  throw JsonError("JSON value is not an object");
}

size_t Json::size() const {
  if (auto* p = std::get_if<Array>(&storage_)) return p->size();
  if (auto* p = std::get_if<Object>(&storage_)) return p->size();
  throw JsonError("JSON value has no size");
}
bool Json::contains(const std::string& key) const {
  if (auto* p = std::get_if<Object>(&storage_)) return p->find(key) != p->end();
  return false;
}
const Json& Json::at(const std::string& key) const {
  if (auto* p = std::get_if<Object>(&storage_)) {
    auto it = p->find(key);
    if (it == p->end()) throw JsonError("missing JSON key: " + key);
    return it->second;
  }
  throw JsonError("JSON value is not an object");
}
const Json& Json::at(size_t index) const {
  if (auto* p = std::get_if<Array>(&storage_)) {
    if (index >= p->size()) throw JsonError("JSON array index out of range");
    return (*p)[index];
  }
  throw JsonError("JSON value is not an array");
}
Json& Json::operator[](const std::string& key) {
  if (auto* p = std::get_if<Object>(&storage_)) return (*p)[key];
  throw JsonError("JSON value is not an object");
}
const Json& Json::operator[](const std::string& key) const { return at(key); }
Json& Json::operator[](size_t index) {
  if (auto* p = std::get_if<Array>(&storage_)) {
    if (index >= p->size()) throw JsonError("JSON array index out of range");
    return (*p)[index];
  }
  throw JsonError("JSON value is not an array");
}
const Json& Json::operator[](size_t index) const { return at(index); }
void Json::push_back(Json value) { as_array().push_back(std::move(value)); }

std::string Json::dump() const {
  std::string out;
  dump_value(*this, out);
  return out;
}

bool Json::operator==(const Json& other) const { return storage_ == other.storage_; }

Json parse_json(const std::string& text) {
  Parser parser{text.data(), text.data() + text.size()};
  Json value = parser.parse_value();
  parser.skip_ws();
  if (parser.cur != parser.end) throw JsonError("trailing characters after JSON document");
  return value;
}

}  // namespace tokuly

// Tokuly C++ SDK — RFC 3339 timestamp implementation.
#include "tokuly/types.hpp"

#include <cstdio>

namespace tokuly {
namespace {

bool parse_digits(const std::string& text, size_t pos, size_t count, int& out) {
  if (pos + count > text.size()) return false;
  int value = 0;
  for (size_t i = 0; i < count; ++i) {
    char c = text[pos + i];
    if (c < '0' || c > '9') return false;
    value = value * 10 + (c - '0');
  }
  out = value;
  return true;
}

// Days since 1970-01-01 (Howard Hinnant's algorithm).
int64_t days_from_civil(int year, unsigned month, unsigned day) {
  year -= month <= 2 ? 1 : 0;
  const int era = (year >= 0 ? year : year - 399) / 400;
  const unsigned yoe = static_cast<unsigned>(year - era * 400);
  const unsigned doy = (153 * (month + (month > 2 ? -3 : 9)) + 2) / 5 + day - 1;
  const unsigned doe = yoe * 365 + yoe / 4 - yoe / 100 + doy;
  return static_cast<int64_t>(era) * 146097 + static_cast<int64_t>(doe) - 719468;
}

}  // namespace

std::string Timestamp::to_rfc3339() const {
  int64_t s = seconds;
  int32_t ns = nanos;
  // Normalize nanos into [0, 999999999].
  if (ns < 0 || ns >= 1000000000) {
    int64_t adjust = ns / 1000000000;
    if (ns < 0) adjust -= 1;
    s += adjust;
    ns -= static_cast<int32_t>(adjust * 1000000000);
  }
  int64_t days = s / 86400;
  int64_t sod = s % 86400;
  if (sod < 0) {
    sod += 86400;
    days -= 1;
  }
  // days -> civil
  int64_t z = days + 719468;
  const int64_t era = (z >= 0 ? z : z - 146096) / 146097;
  const unsigned doe = static_cast<unsigned>(z - era * 146097);
  const unsigned yoe = (doe - doe / 1460 + doe / 36524 - doe / 146096) / 365;
  int year = static_cast<int>(yoe) + era * 400;
  const unsigned doy = doe - (365 * yoe + yoe / 4 - yoe / 100);
  const unsigned mp = (5 * doy + 2) / 153;
  const unsigned day = doy - (153 * mp + 2) / 5 + 1;
  const unsigned month = mp + (mp < 10 ? 3 : -9);
  year += month <= 2 ? 1 : 0;
  int hour = static_cast<int>(sod / 3600);
  int minute = static_cast<int>((sod % 3600) / 60);
  int second = static_cast<int>(sod % 60);
  char buf[64];
  if (ns == 0) {
    std::snprintf(buf, sizeof(buf), "%04d-%02u-%02uT%02d:%02d:%02dZ", year, month, day, hour,
                  minute, second);
  } else if (ns % 1000000 == 0) {
    std::snprintf(buf, sizeof(buf), "%04d-%02u-%02uT%02d:%02d:%02d.%03dZ", year, month, day, hour,
                  minute, second, ns / 1000000);
  } else if (ns % 1000 == 0) {
    std::snprintf(buf, sizeof(buf), "%04d-%02u-%02uT%02d:%02d:%02d.%06dZ", year, month, day, hour,
                  minute, second, ns / 1000);
  } else {
    std::snprintf(buf, sizeof(buf), "%04d-%02u-%02uT%02d:%02d:%02d.%09dZ", year, month, day, hour,
                  minute, second, ns);
  }
  return buf;
}

Timestamp Timestamp::parse_rfc3339(const std::string& text) {
  // Accepts "YYYY-MM-DDTHH:MM:SS[.frac](Z|±HH:MM)".
  int year = 0, month = 0, day = 0, hour = 0, minute = 0, second = 0;
  size_t pos = 0;
  if (!parse_digits(text, pos, 4, year)) throw JsonError("invalid Timestamp: " + text);
  pos += 4;
  if (pos >= text.size() || text[pos] != '-') throw JsonError("invalid Timestamp: " + text);
  if (!parse_digits(text, pos + 1, 2, month)) throw JsonError("invalid Timestamp: " + text);
  pos += 3;
  if (pos >= text.size() || text[pos] != '-') throw JsonError("invalid Timestamp: " + text);
  if (!parse_digits(text, pos + 1, 2, day)) throw JsonError("invalid Timestamp: " + text);
  pos += 3;
  if (pos >= text.size() || (text[pos] != 'T' && text[pos] != 't'))
    throw JsonError("invalid Timestamp: " + text);
  if (!parse_digits(text, pos + 1, 2, hour)) throw JsonError("invalid Timestamp: " + text);
  pos += 3;
  if (pos >= text.size() || text[pos] != ':') throw JsonError("invalid Timestamp: " + text);
  if (!parse_digits(text, pos + 1, 2, minute)) throw JsonError("invalid Timestamp: " + text);
  pos += 3;
  if (pos >= text.size() || text[pos] != ':') throw JsonError("invalid Timestamp: " + text);
  if (!parse_digits(text, pos + 1, 2, second)) throw JsonError("invalid Timestamp: " + text);
  pos += 3;
  int32_t nanos = 0;
  if (pos < text.size() && text[pos] == '.') {
    ++pos;
    size_t start = pos;
    while (pos < text.size() && text[pos] >= '0' && text[pos] <= '9') ++pos;
    size_t digits = pos - start;
    if (digits == 0 || digits > 9) throw JsonError("invalid Timestamp: " + text);
    int32_t scale = 1;
    for (size_t i = digits; i < 9; ++i) scale *= 10;
    int frac = 0;
    for (size_t i = start; i < pos; ++i) frac = frac * 10 + (text[i] - '0');
    nanos = frac * scale;
  }
  int offset_seconds = 0;
  if (pos < text.size() && (text[pos] == 'Z' || text[pos] == 'z')) {
    ++pos;
  } else if (pos < text.size() && (text[pos] == '+' || text[pos] == '-')) {
    bool negative = text[pos] == '-';
    int oh = 0, om = 0;
    if (!parse_digits(text, pos + 1, 2, oh)) throw JsonError("invalid Timestamp: " + text);
    if (pos + 3 >= text.size() || text[pos + 3] != ':')
      throw JsonError("invalid Timestamp: " + text);
    if (!parse_digits(text, pos + 4, 2, om)) throw JsonError("invalid Timestamp: " + text);
    offset_seconds = oh * 3600 + om * 60;
    if (negative) offset_seconds = -offset_seconds;
    pos += 6;
  } else {
    throw JsonError("invalid Timestamp: " + text);
  }
  if (pos != text.size()) throw JsonError("invalid Timestamp: " + text);
  Timestamp out;
  out.seconds =
      days_from_civil(year, static_cast<unsigned>(month), static_cast<unsigned>(day)) * 86400 +
      hour * 3600 + minute * 60 + second - offset_seconds;
  out.nanos = nanos;
  return out;
}

}  // namespace tokuly

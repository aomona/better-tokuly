// Tokuly C++ SDK — offline unit tests (no network, no credentials).
//
// Covers the hand-written core and the generated serde layer:
// JSON parse/dump, base64, RFC 3339 timestamps, the error model, the
// generated service catalog, and protoJSON round-trips for nested messages,
// enums, repeated fields, int64/bytes/Timestamp/oneof and maps.
#include <cmath>
#include <string>

#include "test_helpers.hpp"
#include "tokuly/base64.hpp"
#include "tokuly/error.hpp"
#include "tokuly/generated/catalog.hpp"
#include "tokuly/generated/types_common.hpp"
#include "tokuly/generated/types_geo.hpp"
#include "tokuly/generated/types_identity.hpp"
#include "tokuly/generated/types_spaces.hpp"
#include "tokuly/json.hpp"
#include "tokuly/types.hpp"

using namespace tokuly_test;
using namespace tokuly;

TOKULY_TEST(json_parse_and_dump) {
  Json v = parse_json(
      R"({"s":"hi \u00e9\uD83D\uDE00","i":3600,"big":"3600","f":1.5,"b":true,"n":null,"a":[1,2],"o":{"k":"v"}})");
  CHECK_EQ(v["s"].as_string(), std::string("hi \xc3\xa9\xf0\x9f\x98\x80"));
  CHECK_EQ(v["i"].as_int(), 3600);
  CHECK_EQ(v["big"].as_string(), std::string("3600"));
  CHECK(std::fabs(v["f"].as_double() - 1.5) < 1e-12);
  CHECK(v["b"].as_bool());
  CHECK(v["n"].is_null());
  CHECK_EQ(v["a"].size(), 2u);
  CHECK_EQ(v["o"]["k"].as_string(), std::string("v"));
  // Round-trips byte-identically (sorted keys, compact form).
  CHECK_EQ(parse_json(v.dump()), v);
  bool threw = false;
  try {
    parse_json("{bad");
  } catch (const JsonError&) {
    threw = true;
  }
  CHECK(threw);
}

TOKULY_TEST(json_int64_fidelity) {
  Json v = parse_json(R"({"max":"9223372036854775807","min":"-9223372036854775808"})");
  CHECK_EQ(v["max"].as_string(), std::string("9223372036854775807"));
  int64_t big = 0;
  fromJsonValue(Json(std::string("9223372036854775807")), big);
  CHECK_EQ(big, 9223372036854775807LL);
  int64_t neg = 0;
  fromJsonValue(Json(std::string("-9223372036854775808")), neg);
  CHECK_EQ(neg, (int64_t)-9223372036854775807LL - 1);
  // int64 serializes as a JSON string (protoJSON rule).
  CHECK_EQ(toJsonValue((int64_t)3600).as_string(), std::string("3600"));
  // ... but plain numbers are accepted on input too.
  int64_t plain = 0;
  fromJsonValue(Json((int64_t)3600), plain);
  CHECK_EQ(plain, 3600);
}

TOKULY_TEST(base64_round_trip) {
  CHECK_EQ(base64_encode(std::string()), std::string(""));
  CHECK_EQ(base64_decode("AQID"), std::string("\x01\x02\x03", 3));
  std::string raw(256, '\0');
  for (int i = 0; i < 256; ++i) raw[i] = static_cast<char>(i);
  CHECK_EQ(base64_decode(base64_encode(raw)), raw);
  bool threw = false;
  try {
    base64_decode("!!!");
  } catch (const std::exception&) {
    threw = true;
  }
  CHECK(threw);
}

TOKULY_TEST(timestamp_rfc3339) {
  Timestamp t = Timestamp::parse_rfc3339("2026-12-01T10:00:00Z");
  CHECK_EQ(t.to_rfc3339(), std::string("2026-12-01T10:00:00Z"));
  Timestamp frac = Timestamp::parse_rfc3339("2026-12-01T10:00:00.5Z");
  CHECK_EQ(frac.nanos, 500000000);
  CHECK_EQ(frac.to_rfc3339(), std::string("2026-12-01T10:00:00.500Z"));
  Timestamp offset = Timestamp::parse_rfc3339("2026-12-01T19:00:00+09:00");
  CHECK_EQ(offset.seconds, t.seconds);
  Timestamp epoch = Timestamp::parse_rfc3339("1970-01-01T00:00:00Z");
  CHECK_EQ(epoch.seconds, 0);
  CHECK_EQ(toJsonValue(t).as_string(), std::string("2026-12-01T10:00:00Z"));
  Timestamp back;
  fromJsonValue(Json(std::string("2026-12-01T10:00:00Z")), back);
  CHECK(back == t);
}

TOKULY_TEST(error_model) {
  std::map<std::string, std::string> headers = {{"content-type", "application/json"},
                                                {"x-tokuly-error", "RATE_LIMITED"}};
  std::string body =
      R"({"code":"resource_exhausted","message":"too many handle checks",)"
      R"("details":[{"type":"google.protobuf.StringValue","value":"RATE_LIMITED"}]})";
  ConnectError error = error_from_response(429, headers, body);
  CHECK_EQ(error.http_status(), 429);
  CHECK_EQ(error.code(), Code::ResourceExhausted);
  CHECK_EQ(error.code_string(), std::string("resource_exhausted"));
  CHECK_EQ(std::string(error.what()).find("too many handle checks") != std::string::npos, true);
  CHECK_EQ(error.details().size(), 1u);
  CHECK_EQ(error.details()[0]["value"].as_string(), std::string("RATE_LIMITED"));
  CHECK_EQ(error.tokuly_reason(), std::string("RATE_LIMITED"));
  CHECK_EQ(error.header("X-Tokuly-Error"), std::string("RATE_LIMITED"));

  // Non-JSON gateway bodies keep the HTTP status and the raw text.
  ConnectError gateway = error_from_response(
      502, {{"content-type", "text/plain"}}, "bad gateway");
  CHECK_EQ(gateway.http_status(), 502);
  CHECK_EQ(gateway.raw_body(), std::string("bad gateway"));

  // End-stream error envelopes.
  Json end =
      parse_json(R"({"metadata":{},"error":{"code":"permission_denied","message":"nope"}})");
  ConnectError stream = error_from_end_envelope(200, {}, end);
  CHECK_EQ(stream.code(), Code::PermissionDenied);

  CHECK_EQ(code_from_string("not_found"), Code::NotFound);
  CHECK_EQ(code_from_string("bogus"), Code::Unknown);
  CHECK_EQ(http_status_for_code(Code::Unauthenticated), 401);
}

TOKULY_TEST(generated_catalog_counts) {
  using tokuly::generated::kMethodCount;
  using tokuly::generated::kServiceCount;
  // The counts come from sdk/catalog/rpcs.json at generation time (the generator
  // fails when they drift), so this checks the shape instead of repeating numbers.
  CHECK(kServiceCount > 0);
  CHECK(kMethodCount >= kServiceCount);
  size_t streaming = 0;
  for (size_t i = 0; i < kMethodCount; ++i) {
    if (tokuly::generated::kRpcs[i].server_streaming) ++streaming;
  }
  CHECK(streaming > 0);
  CHECK_EQ(std::string(tokuly::generated::kDescriptorSha256).size(), static_cast<size_t>(64));
  const tokuly::RpcInfo* rpc = tokuly::generated::find_rpc("tokuly.geo.v1.LocationService",
                                                          "WatchFriendLocations");
  CHECK(rpc != nullptr);
  CHECK_EQ(std::string(rpc->path), std::string("/tokuly.geo.v1.LocationService/WatchFriendLocations"));
  CHECK(rpc->server_streaming);
  CHECK_EQ(std::string(rpc->request_type), std::string("tokuly.geo.v1.WatchFriendLocationsRequest"));
  CHECK(tokuly::generated::find_rpc("tokuly.nope.v1.Nope", "Nope") == nullptr);
}

TOKULY_TEST(serde_nested_enum_repeated) {
  namespace identity = tokuly::identity::v1;
  identity::SignInRequest req;
  req.identifier = "alice";
  req.password = "secret";
  auto client = std::make_unique<identity::ClientInfo>();
  client->platform = tokuly::common::v1::Platform::PLATFORM_ANDROID;
  client->device_name = "Pixel 10";
  client->app_version = "1.0.0";
  client->device_id = "device-1";
  client->locale = "ja-JP";
  client->time_zone = "Asia/Tokyo";
  req.client = std::move(client);
  req.add_account = false;

  Json json = toJsonValue(req);
  CHECK_EQ(json["identifier"].as_string(), std::string("alice"));
  CHECK_EQ(json["client"]["platform"].as_string(), std::string("PLATFORM_ANDROID"));
  CHECK_EQ(json["client"]["timeZone"].as_string(), std::string("Asia/Tokyo"));
  // Implicit-presence defaults are omitted in canonical protoJSON.
  CHECK(!json.contains("addAccount"));
  CHECK(!json.contains("totpCode"));

  identity::SignInRequest back;
  fromJsonValue(parse_json(json.dump()), back);
  CHECK(back == req);
  CHECK(back.client && back.client->device_name == "Pixel 10");
  CHECK(clone_message(req) == req);
}

TOKULY_TEST(serde_optional_timestamp) {
  namespace spaces = tokuly::spaces::v1;
  spaces::UpdateSpaceRequest req;
  req.space_id = "space-1";
  req.title = "勉強会";
  req.tags = {"study", "friends"};
  req.set_tags = true;
  req.audience = spaces::SpaceAudience::SPACE_AUDIENCE_FRIENDS;
  req.scheduled_at = Timestamp::parse_rfc3339("2026-12-01T10:00:00Z");

  Json json = toJsonValue(req);
  CHECK_EQ(json["title"].as_string(), std::string("勉強会"));
  CHECK_EQ(json["tags"].size(), 2u);
  CHECK_EQ(json["audience"].as_string(), std::string("SPACE_AUDIENCE_FRIENDS"));
  CHECK_EQ(json["scheduledAt"].as_string(), std::string("2026-12-01T10:00:00Z"));

  spaces::UpdateSpaceRequest back;
  fromJsonValue(json, back);
  CHECK(back == req);
  CHECK(back.title && *back.title == "勉強会");

  // Unset optionals are omitted from the wire JSON.
  spaces::UpdateSpaceRequest empty;
  empty.space_id = "space-1";
  Json empty_json = toJsonValue(empty);
  CHECK(!empty_json.contains("title"));
  CHECK(!empty_json.contains("audience"));
  CHECK(!empty_json.contains("scheduledAt"));
}

TOKULY_TEST(serde_oneof) {
  namespace geo = tokuly::geo::v1;
  geo::WatchFriendLocationsResponse msg;
  CHECK(msg.update_case() == geo::WatchFriendLocationsResponse::UpdateCase::kNone);
  geo::WatchFriendLocationsResponse::Oneof_update_location alt;
  alt.value = std::make_unique<geo::FriendLocation>();
  alt.value->user_id = "user-1";
  msg.update = std::move(alt);
  CHECK(msg.update_case() == geo::WatchFriendLocationsResponse::UpdateCase::kLocation);

  Json json = toJsonValue(msg);
  CHECK(json.contains("location"));
  CHECK(!json.contains("snapshot"));
  CHECK(!json.contains("removedUserId"));
  CHECK_EQ(json["location"]["userId"].as_string(), std::string("user-1"));

  geo::WatchFriendLocationsResponse back;
  fromJsonValue(json, back);
  CHECK(back.update_case() == geo::WatchFriendLocationsResponse::UpdateCase::kLocation);
  auto* loc = std::get_if<geo::WatchFriendLocationsResponse::Oneof_update_location>(&back.update);
  CHECK(loc != nullptr && loc->value && loc->value->user_id == "user-1");
}

TOKULY_TEST(serde_bytes_int64_enum_number) {
  // bytes <-> base64
  tokuly::Bytes bytes;
  fromJsonValue(Json(std::string("AQID")), bytes);
  CHECK_EQ(bytes.data, std::string("\x01\x02\x03", 3));
  CHECK_EQ(toJsonValue(bytes).as_string(), std::string("AQID"));
  // enum accepts numeric form on input
  tokuly::common::v1::Platform platform = tokuly::common::v1::Platform::PLATFORM_UNSPECIFIED;
  fromJsonValue(Json((int64_t)3), platform);
  CHECK_EQ(platform, tokuly::common::v1::Platform::PLATFORM_ANDROID);
}

int main() { return tokuly_test::Registry::instance().run(); }

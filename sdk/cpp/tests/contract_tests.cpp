// Tokuly C++ SDK — contract tests (run against tests/mock_server.py).
//
// Every case in sdk/contract/cases.json is exercised through the generated
// typed clients: request path, Connect headers, bearer token, protoJSON
// lowerCamelCase, nested messages, enums, repeated fields, int64-as-string,
// bytes-as-base64, Timestamps, oneofs, Connect errors (code/message/details
// + x-tokuly-error), non-JSON gateway errors, and both server-streaming
// vectors (data/end frames and end error frames).
//
// The mock URL comes from the TOKULY_MOCK_URL environment variable
// (set by tests/run_tests.sh); no real credentials are used.
#include <cctype>
#include <cstdlib>
#include <string>

#include "test_helpers.hpp"
#include "tokuly/client.hpp"
#include "tokuly/error.hpp"
#include "tokuly/generated/services_ask.hpp"
#include "tokuly/generated/services_geo.hpp"
#include "tokuly/generated/services_identity.hpp"
#include "tokuly/generated/services_social.hpp"
#include "tokuly/generated/services_spaces.hpp"
#include "tokuly/generated/services_stamp.hpp"
#include "tokuly/http.hpp"
#include "tokuly/json.hpp"

using namespace tokuly_test;
using namespace tokuly;

namespace {

std::string mock_url() {
  const char* url = std::getenv("TOKULY_MOCK_URL");
  if (!url || !*url) throw Failure("TOKULY_MOCK_URL is not set (run tests/run_tests.sh)");
  std::string base(url);
  while (!base.empty() && base.back() == '/') base.pop_back();
  return base;
}

Client make_client() {
  ClientOptions options;
  options.base_url = mock_url();
  options.access_token = "contract-token";
  options.client_platform = "cpp-contract-test";
  return Client(options);
}

// The mock records every request; fetch (and clear) the recording.
Json recorded_requests() {
  SocketHttpTransport transport;
  HttpResponse response = transport.post(mock_url() + "/__contract/requests", {}, "", 10000);
  if (response.status != 200) throw Failure("requests endpoint failed");
  return parse_json(response.body)["requests"];
}

void reset_recording() {
  SocketHttpTransport transport;
  transport.post(mock_url() + "/__contract/reset", {}, "", 10000);
}

const Json& find_request(const Json& requests, const std::string& path) {
  for (const auto& item : requests.as_array()) {
    if (item["path"].as_string() == path) return item;
  }
  throw Failure("no recorded request for " + path);
}

std::string recorded_header(const Json& request, const std::string& name) {
  for (const auto& kv : request["headers"].as_object()) {
    std::string key = kv.first;
    for (auto& c : key) c = static_cast<char>(tolower(c));
    if (key == name) return kv.second.as_string();
  }
  return "";
}

}  // namespace

TOKULY_TEST(contract_auth_capabilities) {
  reset_recording();
  Client client = make_client();
  identity::v1::AuthServiceClient auth(client);
  identity::v1::GetAuthCapabilitiesRequest req;
  identity::v1::GetAuthCapabilitiesResponse resp = auth.getAuthCapabilities(req);
  CHECK(resp.capabilities && resp.capabilities->passkeys_available);

  Json requests = recorded_requests();
  CHECK_EQ(requests.size(), 1u);
  const Json& recorded = find_request(requests, "/tokuly.identity.v1.AuthService/GetAuthCapabilities");
  CHECK_EQ(recorded_header(recorded, "content-type"), std::string("application/json"));
  CHECK_EQ(recorded_header(recorded, "connect-protocol-version"), std::string("1"));
  CHECK_EQ(recorded_header(recorded, "authorization"), std::string("Bearer contract-token"));
  CHECK_EQ(recorded_header(recorded, "x-tokuly-client"), std::string("cpp-contract-test"));
}

TOKULY_TEST(contract_sign_in_nested) {
  reset_recording();
  Client client = make_client();
  identity::v1::AuthServiceClient auth(client);
  identity::v1::SignInRequest req;
  req.identifier = "alice";
  req.password = "secret";
  auto info = std::make_unique<identity::v1::ClientInfo>();
  info->platform = common::v1::Platform::PLATFORM_ANDROID;
  info->device_name = "Pixel 10";
  info->app_version = "1.0.0";
  info->device_id = "device-1";
  info->locale = "ja-JP";
  info->time_zone = "Asia/Tokyo";
  req.client = std::move(info);
  identity::v1::AuthResponse resp = auth.signIn(req);
  CHECK_EQ(resp.access_token, std::string("access-token"));

  Json requests = recorded_requests();
  const Json& recorded =
      find_request(requests, "/tokuly.identity.v1.AuthService/SignIn");
  CHECK_EQ(recorded["body"]["identifier"].as_string(), std::string("alice"));
  CHECK_EQ(recorded["body"]["client"]["platform"].as_string(), std::string("PLATFORM_ANDROID"));
  CHECK_EQ(recorded["body"]["client"]["deviceName"].as_string(), std::string("Pixel 10"));
  CHECK_EQ(recorded["body"]["client"]["timeZone"].as_string(), std::string("Asia/Tokyo"));
}

TOKULY_TEST(contract_update_space_well_known) {
  reset_recording();
  Client client = make_client();
  spaces::v1::SpaceServiceClient spaces_svc(client);
  spaces::v1::UpdateSpaceRequest req;
  req.space_id = "space-1";
  req.title = "勉強会";
  req.tags = {"study", "friends"};
  req.set_tags = true;
  req.audience = spaces::v1::SpaceAudience::SPACE_AUDIENCE_FRIENDS;
  req.scheduled_at = Timestamp::parse_rfc3339("2026-12-01T10:00:00Z");
  spaces::v1::UpdateSpaceResponse resp = spaces_svc.updateSpace(req);
  (void)resp;

  Json requests = recorded_requests();
  const Json& recorded =
      find_request(requests, "/tokuly.spaces.v1.SpaceService/UpdateSpace");
  CHECK_EQ(recorded["body"]["title"].as_string(), std::string("勉強会"));
  CHECK_EQ(recorded["body"]["tags"].size(), 2u);
  CHECK_EQ(recorded["body"]["audience"].as_string(), std::string("SPACE_AUDIENCE_FRIENDS"));
  CHECK_EQ(recorded["body"]["scheduledAt"].as_string(), std::string("2026-12-01T10:00:00Z"));
}

TOKULY_TEST(contract_follow_prefs_int64) {
  reset_recording();
  Client client = make_client();
  social::v1::FollowServiceClient follows(client);
  social::v1::UpdateFollowPrefsRequest req;
  req.user_id = "user-1";
  req.muted = true;
  req.mute_seconds = 3600;
  req.notify_level = social::v1::FollowNotifyLevel::FOLLOW_NOTIFY_LEVEL_ALL;
  social::v1::UpdateFollowPrefsResponse resp = follows.updateFollowPrefs(req);
  (void)resp;

  Json requests = recorded_requests();
  const Json& recorded =
      find_request(requests, "/tokuly.social.v1.FollowService/UpdateFollowPrefs");
  // protoJSON encodes int64 as a string so large values survive JSON numbers.
  CHECK_EQ(recorded["body"]["muteSeconds"].as_string(), std::string("3600"));
  CHECK_EQ(recorded["body"]["muted"].as_bool(), true);
  CHECK_EQ(recorded["body"]["notifyLevel"].as_string(), std::string("FOLLOW_NOTIFY_LEVEL_ALL"));
}

TOKULY_TEST(contract_cut_out_subject_bytes) {
  reset_recording();
  Client client = make_client();
  stamp::v1::StampLibraryServiceClient stamps(client);
  stamp::v1::CutOutSubjectRequest req;
  req.image.data = std::string("\x01\x02\x03", 3);
  stamp::v1::CutOutSubjectResponse resp = stamps.cutOutSubject(req);
  (void)resp;

  Json requests = recorded_requests();
  const Json& recorded =
      find_request(requests, "/tokuly.stamp.v1.StampLibraryService/CutOutSubject");
  CHECK_EQ(recorded["body"]["image"].as_string(), std::string("AQID"));
}

TOKULY_TEST(contract_block_sender_oneof) {
  reset_recording();
  Client client = make_client();
  ask::v1::QuestionBoxServiceClient questions(client);
  ask::v1::BlockSenderRequest req;
  ask::v1::BlockSenderRequest::Oneof_target_question_id alt;
  alt.value = "question-1";
  req.target = std::move(alt);
  CHECK(req.target_case() == ask::v1::BlockSenderRequest::TargetCase::kQuestionId);
  ask::v1::BlockSenderResponse resp = questions.blockSender(req);
  (void)resp;

  Json requests = recorded_requests();
  const Json& recorded =
      find_request(requests, "/tokuly.ask.v1.QuestionBoxService/BlockSender");
  // Exactly one oneof member hits the wire.
  CHECK_EQ(recorded["body"].size(), 1u);
  CHECK_EQ(recorded["body"]["questionId"].as_string(), std::string("question-1"));
}

TOKULY_TEST(contract_connect_error) {
  reset_recording();
  Client client = make_client();
  identity::v1::AuthServiceClient auth(client);
  identity::v1::CheckHandleRequest req;
  req.handle = "rate-limited";
  bool threw = false;
  try {
    auth.checkHandle(req);
  } catch (const ConnectError& error) {
    threw = true;
    CHECK_EQ(error.http_status(), 429);
    CHECK_EQ(error.code(), Code::ResourceExhausted);
    CHECK_EQ(error.code_string(), std::string("resource_exhausted"));
    CHECK(std::string(error.what()).find("too many handle checks") != std::string::npos);
    CHECK_EQ(error.details().size(), 1u);
    CHECK_EQ(error.details()[0]["value"].as_string(), std::string("RATE_LIMITED"));
    CHECK_EQ(error.tokuly_reason(), std::string("RATE_LIMITED"));
    CHECK_EQ(error.header("x-tokuly-error"), std::string("RATE_LIMITED"));
  }
  CHECK(threw);
}

TOKULY_TEST(contract_non_json_gateway_error) {
  reset_recording();
  Client client = make_client();
  identity::v1::AuthServiceClient auth(client);
  identity::v1::VerifyEmailRequest req;
  req.token = "gateway-error";
  bool threw = false;
  try {
    auth.verifyEmail(req);
  } catch (const ConnectError& error) {
    threw = true;
    CHECK_EQ(error.http_status(), 502);
    CHECK_EQ(error.raw_body(), std::string("bad gateway"));
  }
  CHECK(threw);
}

TOKULY_TEST(contract_watch_friend_locations_stream) {
  reset_recording();
  Client client = make_client();
  geo::v1::LocationServiceClient locations(client);
  geo::v1::WatchFriendLocationsRequest req;
  std::vector<std::string> user_ids;
  int callbacks = 0;
  locations.watchFriendLocations(req, [&](geo::v1::WatchFriendLocationsResponse&& message) {
    ++callbacks;
    auto* alt = std::get_if<geo::v1::WatchFriendLocationsResponse::Oneof_update_location>(
        &message.update);
    CHECK(alt != nullptr && alt->value);
    user_ids.push_back(alt->value->user_id);
    return true;
  });
  CHECK_EQ(callbacks, 2);
  CHECK_EQ(user_ids.size(), 2u);
  CHECK_EQ(user_ids[0], std::string("user-1"));
  CHECK_EQ(user_ids[1], std::string("user-2"));

  Json requests = recorded_requests();
  const Json& recorded = find_request(requests,
                                      "/tokuly.geo.v1.LocationService/WatchFriendLocations");
  CHECK_EQ(recorded_header(recorded, "content-type"), std::string("application/connect+json"));
  CHECK_EQ(recorded_header(recorded, "connect-protocol-version"), std::string("1"));
}

TOKULY_TEST(contract_watch_live_share_stream_error) {
  reset_recording();
  Client client = make_client();
  geo::v1::LocationServiceClient locations(client);
  geo::v1::WatchLiveShareRequest req;
  req.token = "expired-token";
  bool threw = false;
  try {
    locations.watchLiveShare_all(req);
  } catch (const ConnectError& error) {
    threw = true;
    CHECK_EQ(error.code(), Code::PermissionDenied);
    CHECK_EQ(error.code_string(), std::string("permission_denied"));
    CHECK(std::string(error.what()).find("location sharing is disabled") != std::string::npos);
  }
  CHECK(threw);
}

TOKULY_TEST(contract_token_provider_and_raw_escape_hatch) {
  reset_recording();
  ClientOptions options;
  options.base_url = mock_url();
  options.token_provider = [] { return std::string("provider-token"); };
  Client client(options);

  // Dynamic dispatch without generated types: the low-level escape hatch.
  Json body = Json::object();
  Json raw = client.call_unary_raw("/tokuly.identity.v1.AuthService/GetAuthCapabilities", body);
  CHECK_EQ(raw["capabilities"]["passkeysAvailable"].as_bool(), true);

  Json requests = recorded_requests();
  const Json& recorded = find_request(
      requests, "/tokuly.identity.v1.AuthService/GetAuthCapabilities");
  CHECK_EQ(recorded_header(recorded, "authorization"), std::string("Bearer provider-token"));
}

int main() { return tokuly_test::Registry::instance().run(); }

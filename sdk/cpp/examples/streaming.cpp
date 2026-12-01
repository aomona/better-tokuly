// Tokuly C++ SDK streaming example: watch friend locations.
//
// Server-streaming RPCs deliver each message to a callback as its Connect
// frame arrives (no full buffering). Return false from the callback to stop
// reading early.
//
// Usage:
//   ./streaming [base-url] [access-token]
#include <cstdio>
#include <string>

#include "tokuly/generated/services_geo.hpp"
#include "tokuly/tokuly.hpp"

int main(int argc, char** argv) {
  std::string base_url = argc > 1 ? argv[1] : "http://127.0.0.1:8080";
  tokuly::ClientOptions options;
  options.base_url = base_url;
  if (argc > 2) options.access_token = argv[2];

  try {
    tokuly::Client client(options);
    tokuly::geo::v1::LocationServiceClient locations(client);
    tokuly::geo::v1::WatchFriendLocationsRequest request;

    int seen = 0;
    locations.watchFriendLocations(
        request, [&](tokuly::geo::v1::WatchFriendLocationsResponse&& message) {
          ++seen;
          using Update = tokuly::geo::v1::WatchFriendLocationsResponse;
          if (auto* alt = std::get_if<Update::Oneof_update_location>(&message.update)) {
            std::printf("location: userId=%s\n", alt->value->user_id.c_str());
          } else if (std::holds_alternative<Update::Oneof_update_snapshot>(message.update)) {
            std::printf("snapshot received\n");
          } else if (auto* removed =
                         std::get_if<Update::Oneof_update_removed_user_id>(&message.update)) {
            std::printf("removed: %s\n", removed->value.c_str());
          }
          return seen < 10;  // stop after 10 updates
        });
    std::printf("stream ended after %d message(s)\n", seen);
  } catch (const tokuly::ConnectError& error) {
    std::printf("stream failed: %s (http=%d reason=%s)\n", error.what(), error.http_status(),
                error.tokuly_reason().c_str());
    return 1;
  }
  return 0;
}

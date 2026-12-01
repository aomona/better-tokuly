// Minimal Tokuly C++ SDK example: print the server's auth capabilities.
//
// Usage:
//   ./hello [base-url] [access-token]
// Defaults to the local contract mock (see tests/mock_server.py).
#include <cstdio>
#include <string>

#include "tokuly/generated/services_identity.hpp"
#include "tokuly/tokuly.hpp"

int main(int argc, char** argv) {
  std::string base_url = argc > 1 ? argv[1] : "http://127.0.0.1:8080";
  tokuly::ClientOptions options;
  options.base_url = base_url;
  if (argc > 2) options.access_token = argv[2];
  options.client_platform = "cpp-example-hello/0.1.0";

  try {
    tokuly::Client client(options);
    tokuly::identity::v1::AuthServiceClient auth(client);
    tokuly::identity::v1::GetAuthCapabilitiesRequest request;
    tokuly::identity::v1::GetAuthCapabilitiesResponse response =
        auth.getAuthCapabilities(request);
    std::printf("passkeysAvailable: %s\n",
                response.capabilities && response.capabilities->passkeys_available ? "true"
                                                                                  : "false");
  } catch (const tokuly::ConnectError& error) {
    std::printf("request failed: %s (http=%d reason=%s)\n", error.what(), error.http_status(),
                error.tokuly_reason().c_str());
    return 1;
  }
  return 0;
}

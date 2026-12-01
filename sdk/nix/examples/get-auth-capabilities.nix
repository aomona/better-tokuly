# Example: pure Nix request-builder usage (no network at eval time).
#
# Evaluate with:
#   nix-instantiate --eval examples/get-auth-capabilities.nix
# or inside a flake:
#   nix repl -f '<nixpkgs>'  # then :l ./lib ...
#
# This only *describes* the call. Performing it is impure and belongs to
# bin/tokuly-call / `nix run .#tokuly-call`.
let
  tokuly = import ../lib { };
  client = tokuly.mkClient {
    baseUrl = "https://api.tokuly.example";
    accessToken = "YOUR_TOKEN"; # or leave null and use --token-cmd at call time
    clientPlatform = "nix-sdk-example/0.1.0";
  };
  spec = client.callSpec
    "tokuly.identity.v1.AuthService"
    "GetAuthCapabilities";
in {
  # POST this URL with Content-Type: application/json.
  url = spec.url;
  # Headers to send (connect-protocol-version is mandatory).
  headers = client.baseHeaders;
  # Request body (protoJSON, lowerCamelCase): empty message here.
  body = builtins.toJSON { };
  # Equivalent shell invocation:
  argv = [
    "tokuly-call"
    "--base-url"
    client.baseUrlTrimmed
    "tokuly.identity.v1.AuthService/GetAuthCapabilities"
  ];
}

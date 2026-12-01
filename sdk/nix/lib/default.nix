# Tokuly Nix SDK — library entry point.
#
# Pure, side-effect free: importing this file performs no network I/O.
# All service/method data comes from generated/rpcs.nix (produced by
# tools/generate-nix.py from the compiler-validated sdk/catalog/rpcs.json).
{ }:
let
  rpcs = import ../generated/rpcs.nix;
  catalog = import ./catalog.nix { inherit rpcs; };
  clientLib = import ./client.nix { inherit catalog; };
  errors = import ./errors.nix { };
  protojson = import ./protojson.nix { };
  streaming = import ./streaming.nix { inherit catalog; };
in {
  inherit catalog errors protojson streaming;
  inherit (clientLib) mkClient trimTrailingSlash;
  inherit (catalog)
    serviceNames getService method methodNames methodPath isStreaming kindOf
    allMethods streamingMethods unaryMethods byDomain assertDescriptorSha
    descriptorSha256 serviceCount methodCount;
  mkClientWithCatalogue = clientLib.mkClient;
}

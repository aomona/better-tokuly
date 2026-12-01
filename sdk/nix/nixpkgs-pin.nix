# Pinned nixpkgs for the legacy (non-flake) entry point.
# Keep in sync with flake.nix (nixos-24.11).
#
# NOTE: sha256 below is a placeholder. Fill it in with:
#   nix-prefetch-url --unpack https://github.com/NixOS/nixpkgs/archive/nixos-24.11.tar.gz
# Flake users (the recommended path) do not need this file at all.
{
  url = "https://github.com/NixOS/nixpkgs/archive/nixos-24.11.tar.gz";
  sha256 = "0000000000000000000000000000000000000000000000000000"; # TODO: nix-prefetch-url
}

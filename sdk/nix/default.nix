# Tokuly Nix SDK — legacy non-flake entry point (nix-build / nix-instantiate).
#
# Usage:
#   nix-build -A tokuly-call
#   nix-instantiate --eval -A lib.serviceCount
{ system ? builtins.currentSystem }:
let
  pin = import ./nixpkgs-pin.nix;
  pkgs = import (fetchTarball { inherit (pin) url sha256; }) { inherit system; };
  lib = import ./lib { };
  wrap = name: src: pkgs.writeShellApplication {
    inherit name;
    runtimeInputs = [ pkgs.curl pkgs.python3 pkgs.coreutils pkgs.gnused ];
    text = builtins.readFile src;
  };
in {
  inherit lib;
  tokuly-call = wrap "tokuly-call" ./bin/tokuly-call;
  tokuly-stream = wrap "tokuly-stream" ./bin/tokuly-stream;
  tokuly = pkgs.symlinkJoin {
    name = "tokuly-nix-sdk";
    paths = [
      (wrap "tokuly-call" ./bin/tokuly-call)
      (wrap "tokuly-stream" ./bin/tokuly-stream)
    ];
  };
}

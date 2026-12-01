# Tokuly Nix SDK — Nix flake.
#
# Exposes the Tier 3 transport binding:
#   packages: tokuly-call, tokuly-stream, tokuly (both), contract checks
#   apps:     tokuly-call, tokuly-stream
#   lib:      pure Nix request-builder / catalog / error / protoJSON helpers
#   devShells: local development + contract-test environment
{
  description = "Tokuly SDK for Nix — Connect JSON transport binding (Tier 3)";

  inputs = {
    nixpkgs.url = "github:NixOS/nixpkgs/nixos-24.11";
  };

  outputs = { self, nixpkgs }:
    let
      systems = [
        "x86_64-linux"
        "aarch64-linux"
        "x86_64-darwin"
        "aarch64-darwin"
      ];
      forAllSystems = f: nixpkgs.lib.genAttrs systems (system: f system);
      pkgsFor = system: import nixpkgs { inherit system; };

      scriptsFor = pkgs: {
        tokuly-call = pkgs.writeShellApplication {
          name = "tokuly-call";
          runtimeInputs = [ pkgs.curl pkgs.python3 pkgs.coreutils pkgs.gnused ];
          text = builtins.readFile ./bin/tokuly-call;
        };
        tokuly-stream = pkgs.writeShellApplication {
          name = "tokuly-stream";
          runtimeInputs = [ pkgs.curl pkgs.python3 pkgs.coreutils pkgs.gnused ];
          text = builtins.readFile ./bin/tokuly-stream;
        };
      };
    in
    {
      lib = import ./lib { };

      packages = forAllSystems (system:
        let
          pkgs = pkgsFor system;
          scripts = scriptsFor pkgs;
        in
        {
          tokuly-call = scripts.tokuly-call;
          tokuly-stream = scripts.tokuly-stream;
          tokuly = pkgs.symlinkJoin {
            name = "tokuly-nix-sdk";
            paths = [ scripts.tokuly-call scripts.tokuly-stream ];
          };
          default = scripts.tokuly-call;
        });

      apps = forAllSystems (system:
        let pkgs = pkgsFor system;
        in {
          tokuly-call = {
            type = "app";
            program = "${self.packages.${system}.tokuly-call}/bin/tokuly-call";
          };
          tokuly-stream = {
            type = "app";
            program = "${self.packages.${system}.tokuly-stream}/bin/tokuly-stream";
          };
        });

      checks = forAllSystems (system:
        let pkgs = pkgsFor system;
        in {
          generated = pkgs.runCommand "tokuly-nix-generated-check" { } ''
            ${pkgs.python3}/bin/python3 ${./tools/generate-nix.py} --check
            touch $out
          '';
          contract = pkgs.runCommand "tokuly-nix-contract" {
            nativeBuildInputs = [ pkgs.curl pkgs.python3 pkgs.jq ];
          } ''
            cp -r ${./.} src && chmod -R u+w src
            cd src && sh tests/run-tests.sh --no-node
            touch $out
          '';
        });

      devShells = forAllSystems (system:
        let pkgs = pkgsFor system;
        in {
          default = pkgs.mkShell {
            packages = [
              pkgs.curl
              pkgs.python3
              pkgs.jq
              pkgs.nodejs_22
              pkgs.shellcheck
            ];
            shellHook = ''
              echo "tokuly-nix dev shell: ./bin/tokuly-call, ./bin/tokuly-stream, tests/run-tests.sh"
            '';
          };
        });
    };
}

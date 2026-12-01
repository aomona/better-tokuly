# Tokuly Nix SDK — catalog accessors over the generated RPC table.
#
# generated/rpcs.nix is produced by tools/generate-nix.py from
# sdk/catalog/rpcs.json (compiler-validated FileDescriptorSet output). This
# file only reads that data; it contains no hand-written service/method
# names, so API coverage can never silently fall behind the protos.
{ rpcs }:
let
  serviceNames = builtins.attrNames rpcs.services;

  getService = serviceName:
    rpcs.services.${serviceName} or (throw "tokuly: unknown service '${serviceName}'");

  method = serviceName: methodName:
    let svc = getService serviceName;
    in svc.methods.${methodName}
      or (throw "tokuly: unknown method '${serviceName}/${methodName}'");

  methodNames = serviceName: builtins.attrNames (getService serviceName).methods;

  methodPath = serviceName: methodName: (method serviceName methodName).path;

  isStreaming = serviceName: methodName: (method serviceName methodName).serverStreaming;

  kindOf = serviceName: methodName: (method serviceName methodName).kind;

  # Flat list of every RPC: [{ service, method, path, kind, ... }].
  # Used by checks/tests to prove full-surface coverage.
  allMethods =
    builtins.concatMap
      (serviceName:
        let svc = rpcs.services.${serviceName}; in
        map
          (methodName:
            let m = svc.methods.${methodName}; in m // { service = serviceName; method = methodName; })
          (builtins.attrNames svc.methods))
      serviceNames;

  streamingMethods = builtins.filter (m: m.serverStreaming) allMethods;
  unaryMethods = builtins.filter (m: !m.serverStreaming) allMethods;

  byDomain = builtins.groupBy (m: rpcs.services.${m.service}.domain) allMethods;

  # Fail evaluation with a precise message when the committed catalog drifts
  # from the descriptor hash pinned at generation time.
  assertDescriptorSha = expected:
    if rpcs.descriptorSha256 == expected then true
    else throw
      "tokuly: descriptor drift (generated ${rpcs.descriptorSha256}, expected ${expected}); regenerate with python3 tools/generate-nix.py";
in {
  inherit serviceNames getService method methodNames methodPath isStreaming
    kindOf allMethods streamingMethods unaryMethods byDomain assertDescriptorSha;
  inherit (rpcs) descriptorSha256 serviceCount methodCount;
}

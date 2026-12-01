# Tokuly Nix SDK — pure request builder (Tier 3 transport binding).
#
# The Nix expression language has no sockets, no async I/O, and no general
# HTTP client: builtins.fetchurl can only perform fixed-output GETs at eval
# time. It therefore cannot speak the Connect RPC protocol (POST with JSON
# bodies, bearer headers, streaming envelopes). Impure network I/O lives in
# the packaged shell transport (bin/tokuly-call, bin/tokuly-stream, which the
# flake exposes as apps/packages with curl + python3 runtime inputs).
#
# What this file provides instead — purely, reproducibly, with no network —
# is the client configuration model: base URL normalization, header
# derivation, per-method call descriptors (URL path, content type, streaming
# kind), and timeout/client-platform plumbing. Every value derived here is
# passed verbatim to bin/tokuly-call / bin/tokuly-stream.
{ catalog }:
let
  trimTrailingSlash = url:
    let m = builtins.match "(.*[^/])/+" url;
    in if m == null then url else builtins.head m;

  # mkClient { baseUrl, accessToken ?, timeoutSecs ?, clientPlatform ?, extraHeaders ? }
  # Returns a client attrset. accessToken may be a literal token string; when
  # the token must be resolved impurely (e.g. from a secret store), pass
  # accessTokenCmd (a shell argv list) through to the transport instead —
  # Nix itself never touches secret material at eval time.
  mkClient = { baseUrl, accessToken ? null, accessTokenCmd ? null
    , timeoutSecs ? 30, clientPlatform ? "nix-sdk", extraHeaders ? { } }:
    assert builtins.isString baseUrl && baseUrl != "";
    assert accessToken == null || builtins.isString accessToken;
    assert timeoutSecs == null || (builtins.isInt timeoutSecs && timeoutSecs > 0);
    let base = trimTrailingSlash baseUrl; in {
      inherit baseUrl accessToken accessTokenCmd timeoutSecs clientPlatform extraHeaders;
      baseUrlTrimmed = base;

      # Fully qualified request URL for a catalog method entry.
      urlFor = method: "${base}${method.path}";

      # Header set (Nix attrset) sent for every RPC.
      baseHeaders = { "connect-protocol-version" = "1"; }
        // (if accessToken != null && accessToken != ""
            then { authorization = "Bearer ${accessToken}"; } else { })
        // (if clientPlatform != null && clientPlatform != ""
            then { "x-tokuly-client" = clientPlatform; } else { })
        // extraHeaders;

      # Complete call descriptor handed to the shell transport: everything
      # needed to perform POST {url} without further lookup.
      callSpec = serviceName: methodName:
        let method = catalog.method serviceName methodName; in {
          service = serviceName;
          method = methodName;
          url = "${base}${method.path}";
          path = method.path;
          kind = method.kind;
          serverStreaming = method.serverStreaming;
          contentType = if method.serverStreaming
            then "application/connect+json"
            else "application/json";
          requestType = method.requestType;
          responseType = method.responseType;
        };
    };
in { inherit mkClient trimTrailingSlash; }

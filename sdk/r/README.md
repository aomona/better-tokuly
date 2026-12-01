# Tokuly R SDK

R client for the Tokuly public API. It is a client of `proto/tokuly` and does not depend on `apps/*`.

- The whole API surface is covered by generated code, not a hand-picked subset: every service and RPC listed in `sdk/catalog/rpcs.json` gets a registry entry and a service-wrapper constructor (currently 123 services / 1155 RPCs).
- Requests use Connect JSON (`POST {baseUrl}/{service}/{Method}`).
- Request bodies are validated and converted with descriptor-driven metadata generated from `sdk/ir/api.json` + `sdk/catalog/rpcs.json` (both derived from the protobuf `FileDescriptorSet`): lowerCamelCase names, enum names, int64-as-string, bytes-as-base64, RFC3339 Timestamps, oneof rules.
- Both unary and server-streaming RPCs are supported. Streams decode incrementally line by line and can invoke an `on_message` callback per frame.
- Failures are signalled as `tokuly_error` conditions preserving HTTP status, Connect `code`/`message`/`details`, response headers, the `x-tokuly-error` reason, and raw text for non-JSON bodies.

Support tier: **Tier 2 (generated dynamic SDK)**. R has no maintained protobuf binary runtime bundled with the language, so this SDK uses Connect JSON rather than Connect binary. Typed binary support would need `RProtoBuf` plus descriptors and is out of scope (see limitations).

日本語のドキュメントは [README.ja.md](README.ja.md) にあります。

## Install

```r
# Dependencies: jsonlite (required), httr2 or httr (for live calls), testthat (for tests)
install.packages(c("jsonlite", "httr2", "testthat"))

# Install from a checkout (run tools/generate.py first if you changed the generator inputs)
# R CMD INSTALL sdk/r
```

## Use

```r
library(tokuly)

client <- tokuly_client(
  base_url = "https://api.tokuly.example",
  access_token = Sys.getenv("TOKULY_ACCESS_TOKEN"),  # or a function() returning a token
  client_platform = "my-r-app"
)

# Generated service wrappers (one constructor per service)
auth <- identity_auth_service(client)
caps <- auth$get_auth_capabilities(list())

# Escape hatch: call any RPC directly
resp <- tokuly_call(client, "tokuly.identity.v1.AuthService", "CheckHandle",
  body = list(handle = "alice"))  # snake_case or lowerCamelCase keys both work

# Server streaming
locations <- geo_location_service(client)
frames <- locations$watch_friend_locations(list(), on_message = function(m) {
  cat("frame:", m$location$userId, "\n")
})

# Errors
err <- tryCatch(auth$check_handle(list(handle = "rate-limited")),
  error = function(e) e)
if (is_tokuly_error(err)) {
  tokuly_status(err)  # HTTP status
  tokuly_code(err)    # e.g. "resource_exhausted"
  tokuly_reason(err)  # x-tokuly-error reason
  tokuly_details(err) # Connect details
}
```

`tokuly_services()` lists every service; `tokuly_service_methods("tokuly.identity.v1.AuthService")` lists the RPCs of one service. See `examples/basic.R` for an offline end-to-end demo.

## Build / test / regenerate

```bash
cd sdk/r
python3 tools/generate.py   # regenerate from sdk/ir + sdk/catalog (stdlib only)
python3 tools/smoke_test.py # structure/coverage check, no R needed
mkdir -p .Rlib
R CMD INSTALL -l .Rlib .
R_LIBS="$PWD/.Rlib" Rscript -e 'library(tokuly); testthat::test_dir("tests/testthat")'
R_LIBS="$PWD/.Rlib" Rscript examples/basic.R
```

The testthat suite runs fully offline through an injected mock transport. The contract tests (`tests/testthat/test-contract.R`) replay the language-neutral vectors in `sdk/contract/cases.json`; the coverage tests (`tests/testthat/test-coverage.R`) invoke every RPC in the registry through service objects and compare the registry entry-by-entry against `sdk/catalog/rpcs.json`.

After a `proto/` change, first refresh the shared artifacts (`python3 sdk/ir/generate.py`) and then rerun `python3 tools/generate.py`; `TOKULY_DESCRIPTOR_SHA` and the diff tell you what moved.

## Generated-code policy

The following are generator output and must not be hand-edited:

- `R/generated_services.R` — service/method registry plus one client constructor per service
- `inst/tokuly/ir.json` — compact message/enum metadata for runtime protoJSON validation
- `NAMESPACE` — hand-written exports plus one generated `export()` per service constructor
- `man/<domain>_<service>.Rd` — one reference page per generated constructor

They are committed on purpose: R installs a package from its source tree, so `R CMD INSTALL` needs `R/` and `NAMESPACE` to already contain the generated service surface; there is deliberately no install-time code generation. The generator is deterministic — running `python3 tools/generate.py` on a clean tree produces no diff — and CI regenerates and fails on any drift (see `.github/workflows/sdk-r.yml`).

## Third-party code and licences

This package vendors no third-party code. All dependencies come from CRAN:

- [jsonlite](https://cran.r-project.org/package=jsonlite) (MIT) — required; JSON encoding/decoding and base64
- [httr2](https://cran.r-project.org/package=httr2) (MIT) — preferred HTTP transport
- [httr](https://cran.r-project.org/package=httr) (MIT) — fallback HTTP transport when httr2 is unavailable
- [testthat](https://cran.r-project.org/package=testthat) (MIT) — tests only (Suggests)

The package itself is MIT-licensed; see [LICENSE](LICENSE).

## Coverage and limitations (Tier 2)

- All RPCs — unary and server-streaming — are callable through service objects.
- `access_token` is a fixed string or a provider function; refresh/rotation is out of scope for the SDK.
- `timeout` (seconds) is configurable. Streaming cancellation is done by escaping from the `on_message` callback.
- No Connect binary (`application/proto` / `application/connect+proto`) encode/decode: binary frames produce an explicit error pointing at the JSON protocol. Binary support via `RProtoBuf` is left as future work.
- With no maintained protobuf codegen for R, requests/responses are descriptor-validated named lists rather than typed S4/R6 classes (documented Tier 2 exception).
- `google.protobuf.Timestamp` accepts `POSIXct` / RFC3339 strings and is sent as RFC3339 (`Z`). It is the only well-known type referenced by the current RPC surface.

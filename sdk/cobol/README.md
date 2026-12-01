# Tokuly COBOL SDK (Tier 3: transport / bindings)

A Tokuly API client for COBOL. This is a **Tier 3 (transport/bindings)** SDK:
there is no maintained COBOL protobuf runtime or HTTP client, so this package
does **not** claim to be a typed SDK. It provides:

- Idiomatic COBOL `CALL` programs (`TOKULY-CLIENT` / `TOKULY-STREAM` /
  `TOKULY-LOOKUP`) with copybooks (`copybooks/` plus generated `generated/`)
- Full RPC coverage from the generated catalog (123 services / 1156 RPCs,
  nothing hand-picked)
- A stdlib-only Connect JSON transport helper (`bin/tokuly-cobol`)
- Shared wire rules: `POST {baseUrl}/{service}/{method}`,
  `Connect-Protocol-Version: 1`, bearer tokens, protoJSON lowerCamelCase, and
  error preservation (HTTP status / Connect code+message+details / response
  headers / `x-tokuly-error` / raw text of non-JSON bodies)

A Japanese translation of this document is available at
[`README.ja.md`](README.ja.md); this file (English) is canonical.

## Requirements

- Python 3.8+ (stdlib only; runs `bin/tokuly-cobol` and the test mock)
- GnuCOBOL 3.x (to compile the COBOL sources; CLI and tests work without it)

## Install / build / test

```sh
cd sdk/cobol
make generate   # regenerate generated/ from rpcs.json/IR (rarely needed)
make check      # verify the committed generated files match the catalog
make build      # compile COBOL examples into build/ (needs cobc)
make test       # contract + coverage tests (no credentials needed)
```

Add `bin/` to `PATH` to use `tokuly-cobol` directly.

## Use (COBOL)

```cobol
       COPY "TOKULY-CONFIG.cpy".
       COPY "TOKULY-REQUEST.cpy".
       COPY "TOKULY-RESULT.cpy".
      * ... set base-url / token / service / method / files ...
        CALL "TOKULY-CLIENT" USING TOKULY-CONFIG TOKULY-REQUEST
            TOKULY-RESULT
        END-CALL
        IF TOKULY-OK
            DISPLAY "OK"
        ELSE
            DISPLAY TOKULY-CONNECT-CODE TOKULY-ERR-REASON
        END-IF
```

Blank `TOKULY-TRANSPORT` runs `tokuly-cobol` via `PATH`; an explicit command
such as `"python3 /opt/tokuly/sdk/cobol/bin/tokuly-cobol"` also works.
A blank token falls back to `TOKULY_ACCESS_TOKEN`. See `examples/HELLO.cbl`
(unary) and `examples/WATCH.cbl` (streaming) for complete programs.

## Use (CLI / shell binding)

```sh
export TOKULY_ACCESS_TOKEN=...
echo '{}' > req.json
tokuly-cobol unary --base-url https://api.tokuly.example \
  --service tokuly.identity.v1.AuthService \
  --method GetAuthCapabilities --request-file req.json \
  --output resp.json --error-file err.json --result-file result.txt
tokuly-cobol stream --base-url https://api.tokuly.example \
  --service tokuly.geo.v1.LocationService \
  --method WatchFriendLocations --request-file req.json \
  --output-dir ./frames
tokuly-cobol catalog --service tokuly.geo.v1.LocationService
```

Exit codes: `0` success, `1` usage/unknown service or method, `2` RPC error
response (Connect error, gateway error, end-frame error; details in the error
JSON), `3` transport failure (refused/timed out).

## Generated code

`generated/` is committed so the SDK works from a plain checkout with no
build step beyond the generator itself:

- `generated/TOKULY-SERVICES.cpy` — RPC dispatch table (one row per RPC)
- `generated/tokuly-catalog.json` — compact catalog consumed by
  `bin/tokuly-cobol`
- `generated/GENERATION.txt` — provenance (descriptor SHA, counts, hashes)

The output is small (~550 KB total) and fully reproducible from
`sdk/catalog/rpcs.json` (+ a `sdk/ir/api.json` hash cross-check) via
`sdk/cobol/tools/generate_cobol.py`, which uses only the Python standard
library. CI proves the committed files are current: the `sdk-cobol` job
regenerates and fails on any diff, and the test suite asserts
`generate_cobol.py --check` passes (`test_generator_is_reproducible`).
After `proto/` changes, regenerate from the repo root:

```sh
python3 sdk/ir/generate.py                  # regenerate IR/catalog (repo root)
python3 sdk/cobol/tools/generate_cobol.py   # regenerate COBOL artifacts
```

`generate_cobol.py --check` detects drift without writing (also exercised by
the tests and `make check`). Never edit `generated/` by hand.

## Coverage

- All 123 services / 1156 RPCs (1152 unary + 4 server-streaming) covered by
  the generated catalog; `TOKULY-LOOKUP` resolves
  `(service, method)` to Connect path/kind.
- protoJSON lowerCamelCase, nesting, enums, repeated fields, int64-as-string,
  bytes-as-base64, Timestamps, and oneof members pass through and are
  contract-tested against `sdk/contract/cases.json`.
- Server streaming decodes Connect envelope framing incrementally into
  `FRAME-nnnnnn.JSON` + `END.JSON` (never buffered whole).

## Limitations (documented as Tier 3)

- Not a typed protobuf SDK: requests/responses are protoJSON files; only
  JSON-syntax validation, no descriptor-driven type checking.
- No Connect binary (proto) support; Connect JSON only.
- No client/bidi streaming (the current API has none, so nothing is lost).
- No async cancellation; `TOKULY-TIMEOUT-SECS` timeouts only.
- No token refresh/rotation (static value or environment variable).
- `CALL "SYSTEM"` exit codes are normalized for both GnuCOBOL wait-status
  and plain exit codes, but unverified on non-GnuCOBOL runtimes.

## Third-party code and licence

This SDK vendors no third-party code: `bin/tokuly-cobol`, the generator, and
the test mock use only the Python standard library, and the COBOL sources
need only GnuCOBOL. The SDK is covered by the repository's MIT licence
([`LICENSE`](../../LICENSE)).

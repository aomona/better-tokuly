# Tokuly Lua SDK

Tokuly API client for Lua (Connect JSON / Tier 2 generated dynamic SDK),
covering the whole public API surface (123 services / 1156 RPCs:
1152 unary, 4 server-streaming).

> **Tier 2: generated dynamic SDK** — Lua has no maintained protobuf runtime,
> so instead of statically generated message types this SDK validates and
> normalizes requests against a generated schema derived from the
> compiler-validated descriptors (`sdk/ir/api.json`). It is not a Tier 1
> typed SDK, by design; the limits are documented below.
>
> 日本語のドキュメントは [README.ja.md](README.ja.md) にあります。

## Requirements

- Lua 5.1+ (tested on 5.1 / 5.3; written for 5.1+ including LuaJIT)
- No mandatory dependencies (pure Lua only). Optional:
  - `luasocket` (default HTTP transport; otherwise inject `perform`)
  - `curl` CLI (for `transport.curl_adapter()` / E2E checks)

## Install / build

```bash
cd sdk/lua
# Use directly (add src/ to package.path)
lua5.4 -e "package.path='src/?.lua;src/?/init.lua;'..package.path" examples/main.lua

# With luarocks
luarocks make tokuly-0.1.0-1.rockspec
```

Regenerate the generated files (sources of truth: `sdk/ir/api.json` and
`sdk/catalog/rpcs.json`; `.proto` text is never read):

```bash
python3 sdk/lua/tools/generate.py          # regenerates catalog.lua + schema.lua
python3 sdk/lua/tools/generate.py --check  # drift check (also runs in CI)
```

## Generated code policy

`src/tokuly/catalog.lua` (service/RPC index) and `src/tokuly/schema.lua`
(request validation schema) are committed to the repository even though
they are machine-generated. They ship inside the rock so the SDK installs
and works with nothing but Lua — a luarocks install cannot run the Python
generator and has no access to `sdk/ir` / `sdk/catalog`. The TypeScript SDK
follows the same pattern (committed `src/gen` plus a CI drift check).

Freshness is enforced mechanically: `generate.py --check` fails on any
drift, and the `sdk-lua` CI job runs it on every change to `sdk/lua/**`,
`sdk/ir/**`, `sdk/catalog/**`, `sdk/contract/**`, or `proto/**`. After any
`.proto` change, re-run `python3 sdk/lua/tools/generate.py` and commit the
result together with the updated coverage counts in this README.

## Tests

No real credentials needed; everything runs locally.

```bash
cd sdk/lua
lua5.4 spec/run.lua        # unit + contract tests: 155 checks (Lua 5.1–5.4)
sh tools/e2e.sh            # live E2E over real HTTP vs the reference mock server: 18 checks
lua5.4 examples/main.lua  # minimal sample (offline)
```

`spec/test_contract.lua` replays all 10 vectors from `sdk/contract/cases.json`
(unary success, bearer/Connect headers, lowerCamelCase, nested/enum/repeated/
int64/bytes/Timestamp/oneof, Connect errors, non-JSON gateway errors, stream
success/error frames) through an in-process mock transport.

## Usage

```lua
package.path = "src/?.lua;src/?/init.lua;" .. package.path
local tokuly = require("tokuly")

local client = tokuly.Client.new({
  base_url = "https://api.tokuly.example",
  access_token = "YOUR_TOKEN",          -- string or function() return token end
  client_platform = "my-app/1.0",      -- sent as x-tokuly-client
  timeout_ms = 10000,
})

-- Unary (Original or lowerCamelCase spelling)
local auth = client:service("tokuly.identity.v1.AuthService")
local caps = auth:getAuthCapabilities({})

-- Server streaming (incremental iterator; never buffers-to-end)
local geo = client:service("tokuly.geo.v1.LocationService")
for msg in geo:watchFriendLocations({}) do
  print(msg.location.userId)
end

-- Errors are TokulyError tables preserving everything mechanical:
local ok, err = pcall(function() return auth:checkHandle({ handle = "x" }) end)
if not ok and tokuly.errors.is_tokuly_error(err) then
  print(tostring(err))  -- tokuly: code=resource_exhausted http=429 reason=RATE_LIMITED ...
end
```

Value conventions (protoJSON mapping):

| proto | Lua |
| --- | --- |
| `int64`/`uint64` | decimal strings (recommended, exact past 2^53); numbers accepted but stringified |
| `bytes` | **raw byte strings** (base64-encoded on the wire). `"\1\2\3"` → `"AQID"` |
| `enum` | name strings (recommended) or numbers (resolved to names when sent) |
| `Timestamp` | RFC 3339 strings (recommended) or `os.time()` numbers (formatted as UTC) |
| `repeated` | 1-based array tables. Empty `{}` is sent as `[]` |
| `map` | keyed tables |
| `oneof` | real oneofs (names not starting with `_`) hold at most 1 member; proto3-optional fields are free |
| unknown fields | rejected at send time with `invalid_argument` (descriptor-driven validation) |

## Support tier and limitations

- **Tier 2 dynamic**: all RPC wrappers come from the generated catalog — no
  hand-written service/method names. No static message types (beyond the
  `map`/untyped stage: requests are schema-validated, which is this tier's
  completed form).
- **Synchronous blocking transport** (idiomatic Lua). No async runtime;
  inject a custom `perform` for OpenResty/copas-style transports. Streaming
  decodes incrementally per chunk; with a blocking transport iteration starts
  once the response arrives, while transports returning `body_chunks` stream
  truly progressively.
- **Connect JSON only**. Binary (proto) payloads and compression (flag
  `0x01`) are rejected, not negotiated.
- No client/bidi streaming exists in the current API (future `kind` IR
  extensions will be followed).
- `details[].value` is kept as raw bytes decoded from base64; undecodable
  values are kept verbatim (contract-vector compatible).

## Directory layout

```text
sdk/lua/
  README.md            this file (English; see README.ja.md for Japanese)
  README.ja.md         Japanese translation
  tokuly-0.1.0-1.rockspec
  tools/generate.py    generator (sources of truth: sdk/ir/api.json + sdk/catalog/rpcs.json)
  tools/e2e.sh         live E2E over real HTTP against the reference mock server
  src/tokuly/
    init.lua           client (unary + streaming, service dispatch)
    catalog.lua        generated: 123 services / 1156 RPCs
    schema.lua         generated: 3011 messages / 245 enums (validation)
    protojson.lua      schema-driven encode/validate + straightforward decode
    envelope.lua       Connect envelope encode / incremental decode / end-stream parsing
    errors.lua         TokulyError (code/message/details/reason/headers/raw_body)
    transport.lua      luasocket / curl adapters (perform injectable)
    services.lua       catalog lookup helpers
    json.lua           original pure-Lua JSON (no dependencies; empty table encodes as {})
    base64.lua         original pure-Lua base64
  spec/                tests (lua spec/run.lua)
  examples/main.lua    minimal sample (offline)
```

## License

MIT, see the repository [LICENSE](../../LICENSE). `json.lua` and `base64.lua`
are original code written for this SDK under that license — no third-party
code is vendored. The optional `luasocket` transport and `curl` CLI are
used when present on the system but are never bundled.

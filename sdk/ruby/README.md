# Tokuly Ruby SDK

Tier 1 typed Ruby client for the Tokuly API. Typed message classes are built
from the compiler-validated descriptor set (`sdk/ir/descriptors.bin`) via
`google-protobuf`, speaking the Connect protocol (unary + server-streaming).
No regex parsing of `.proto` text is performed.

- Full coverage: **123 services / 1155 RPCs** (1151 unary + 4 server-streaming), all generated
- Japanese documentation is available in [README.ja.md](README.ja.md).

## Requirements

- Ruby >= 3.0 (verified on 3.0.2)
- `google-protobuf` gem >= 3.24, < 5 (verified with 3.25.1 and 4.30.2)
- Transport uses stdlib only (`net/http`); tests use bundled `minitest` + `webrick`

## Install

```bash
gem install google-protobuf
```

From the gemspec:

```bash
gem build tokuly.gemspec
gem install ./tokuly-0.1.0.gem
```

For development (no bundler needed):

```bash
gem install google-protobuf rake minitest
rake test
```

## Usage

```ruby
require "tokuly"

client = Tokuly::Client.new(
  base_url: "https://api.tokuly.example",
  access_token: ENV["TOKULY_ACCESS_TOKEN"], # or a zero-arity provider: -> { refresher.call }
  client_platform: "my-app/1.2.3",          # x-tokuly-client header
  timeout: 30,                               # read timeout (seconds)
  use_binary_format: true                    # false for Connect JSON (protoJSON)
)

# Typed service client
auth = client.service("tokuly.identity.v1.AuthService")
res = auth.sign_in(
  identifier: "alice",
  password: "secret",
  client: { platform: :PLATFORM_ANDROID, device_name: "Pixel 10" }
)
puts res.access_token        # typed response message
puts res.session_id

# Hashes (snake_case or lowerCamelCase keys) or message instances also work
# Hashes with snake_case or lowerCamelCase keys, or message instances, also work
auth.get_auth_capabilities({})
client.call("tokuly.identity.v1.AuthService", "GetAuthCapabilities", {})

# Server streaming: Enumerator with incremental decoding
client.service("tokuly.geo.v1.LocationService")
      .watch_friend_locations({})
      .each { |msg| puts msg.location.user_id }

# Use the block form for early exit
svc.watch_friend_locations({}) { |msg| break if msg.location.user_id == "user-1" }
```

### Errors

Connect errors are raised as exceptions with wire details preserved:

```ruby
begin
  auth.check_handle(handle: "taken")
rescue Tokuly::ConnectError => e
  e.http_status # => 429
  e.code        # => "resource_exhausted" (Connect code, snake_case)
  e.message     # => raw server message
  e.details     # => Array of Hash (e.g. google.protobuf.StringValue)
  e.headers     # => downcased response headers
  e.reason      # => value of x-tokuly-error
  e.raw_body    # => raw body for non-JSON gateway responses
  e.to_s        # => "message (http_status=..., code=..., reason=...)"
end
```

`Tokuly::TransportError` wraps connection/timeout failures (original in `cause`).

### Field conventions

- Requests accept a typed message, a Hash, or kwargs; Hash keys may be snake_case or lowerCamelCase, including nested messages
- Enums accept Symbols/Strings/Integers; int64 accepts Integer; bytes accept binary Strings; Timestamps accept Time/DateTime/Integer/RFC3339 String
- Validation, oneofs and defaults follow the protobuf schema

### Binary / JSON

- Default is Connect binary (`application/proto`, streaming uses `application/connect+proto`)
- Pass `use_binary_format: false` for Connect JSON (lowerCamelCase protoJSON)

## Tests

No credentials needed. All 10 vectors from `sdk/contract/cases.json` run in
both binary and JSON modes against an in-process mock speaking real Connect
framing (`test/support/contract_mock.rb`).

```bash
rake test
# or:
ruby -Ilib -Itest test/contract_test.rb
ruby -Ilib -Itest test/coverage_test.rb   # 123 services / 1155 RPCs completeness
ruby -Ilib -Itest test/transport_test.rb  # envelope / error / coercion unit tests
```

## Example

```bash
ruby -Ilib examples/basic.rb   # offline demo against the mock: unary + streaming + errors
```

## Regeneration

Generated code under `lib/tokuly/generated/` is committed so the gem works
without a protobuf toolchain at install time. The files are never hand-edited;
CI regenerates them and fails on any diff (see the `SDK: Ruby` job in
`.github/workflows/ci.yml`).

After proto changes, regenerate in this order:

```bash
python3 ../ir/generate.py          # regenerate IR + catalog first (requires buf)
ruby codegen/generate.rb           # regenerate Ruby clients
rake test                          # contract + coverage + transport tests
```

`codegen/generate.rb` reads only `sdk/catalog/rpcs.json` (never `.proto`
files) and emits 123 per-service files plus `services_registry.rb` and
`metadata.rb`. It vendors `sdk/ir/descriptors.bin` after verifying its
SHA-256 against the catalog. Re-runs are byte-identical.

Size note: `lib/tokuly/generated/` is about 1.6 MB (123 service files plus a
~630 KB vendored descriptor set). This is committed intentionally — it is the
runtime surface of the SDK — and drift is guarded by CI, following the same
pattern as the TypeScript SDK (`sdk/typescript/src/gen`).

## Support tier and limitations

- **Tier 1 (typed)**: real `google-protobuf` message classes, typed service clients, unary + streaming, Connect binary/JSON.
- Synchronous blocking I/O only; no async/eventmachine support. Streaming decodes incrementally as chunks arrive (never buffers the whole stream).
- No client/bidi streaming exists in the current protos (all 4 non-unary RPCs are server-streaming); the IR `kind` field will guide future extension.
- Message classes (~3000) are materialized once at first use, like generated `_pb.rb` files. `generated_pool` is shared, so if the `grpc` gem (or similar) is loaded first, its registrations take precedence.
- No proto field is currently named `message`, `headers` or `timeout`, so per-call options (`headers:`/`timeout:`) never collide; use Hash/message form if such fields ever appear.
- Ruby >= 3.0 required; the `google-protobuf` native gem must be installed (`gem install google-protobuf`).

## Third-party licences

No third-party code is vendored in this SDK. `lib/tokuly/generated/descriptors.bin`
is generated from this repository's own `proto/` definitions via `sdk/ir`.

Runtime and development dependencies (installed via RubyGems, not vendored):

- `google-protobuf` — BSD-3-Clause
- `minitest` (development/test only) — MIT
- `rake` (development/test only) — MIT

The SDK itself is MIT licensed (see the repository `LICENSE`).

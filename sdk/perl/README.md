# Tokuly Perl SDK

A Perl client for the Tokuly Connect API, implemented as a **Tier 2:
generated dynamic SDK**. It never reads `.proto` text directly; all code is
generated from the compiler-validated artifacts `sdk/ir/api.json` and
`sdk/catalog/rpcs.json` only.

A Japanese translation of this document lives in `README.ja.md`. The English
text here is canonical.

## Coverage

- **Every service and RPC in `sdk/catalog/rpcs.json`** — no hand-picked
  subset of representative RPCs. Totals track the current API surface
  (run `perl script/generate.pl` to print the service/method counts).
- One generated client class per service
  (`Tokuly::Services::<Domain>::<V1>::<Service>`) with one `snake_case`
  method per RPC (for example `$auth->sign_in({...})`).
  `camelCase` / `PascalCase` spellings work as well.
- Transport is Connect JSON (unary `application/json`, streaming
  `application/connect+json`), sending `Content-Type` /
  `Connect-Protocol-Version: 1` / `Authorization: Bearer <token>` /
  optional `X-Tokuly-Client`.
- Failures arrive as `Tokuly::Error` exceptions preserving the HTTP status,
  the Connect `code` / `message` / `details`, response headers, the
  machine-readable `x-tokuly-error` reason, and raw bodies of non-JSON
  gateway errors.
- Server-streaming decodes Connect envelopes (1-byte flags + 4-byte
  big-endian length + payload) **incrementally**, delivering each frame to
  `on_message` as it arrives. Structured end-stream errors become
  `Tokuly::Error`.
- Dependencies are Perl core modules only (`HTTP::Tiny`, `JSON::PP`,
  `Test::More`, `IO::Socket::INET`, `File::Temp`, and friends). Perl has no
  maintained protobuf generator/runtime, so requests/responses are protoJSON
  hashrefs — **no typed message classes** (dynamic Tier 2 style). Optional
  pre-send structural validation uses descriptor-derived metadata
  (`Tokuly::Schema` + `Tokuly::Validation`).

## Install / build / test

```bash
cd sdk/perl
perl script/generate.pl     # regenerate the client tree (see below)
perl Makefile.PL && make    # build (Makefile.PL regenerates first)
make test                   # same as: prove -Ilib -It/lib t/
# or directly:
prove -Ilib -It/lib t/
perl examples/basic.pl      # minimal example, no credentials needed (built-in mock)
perl examples/streaming.pl  # server-streaming example (same)
```

`script/generate.pl` needs only Perl core modules. It is the only
generator: no `protoc`, `buf`, or CPAN download is required to build or
test this SDK.

Tests need no real Tokuly server and no credentials. `t/lib/ContractMock.pm`
forks a mock HTTP server driven by the vectors in
`sdk/contract/cases.json`; `t/contract.t` checks paths, headers, tokens,
protoJSON round-trips, error preservation, and stream frames. `t/catalog.t`
checks the whole generated surface against `sdk/catalog/rpcs.json` and
`sdk/ir/api.json` (service/method counts, paths, kinds, descriptor SHA).
`t/validation.t` covers descriptor-driven validation.

## Example

```perl
use Tokuly::Client;
use Tokuly::Error;

my $client = Tokuly::Client->new(
    base_url        => 'https://api.tokuly.example',
    access_token    => $ENV{TOKULY_ACCESS_TOKEN},  # string or sub { ... } allowed
    client_platform => 'my-app/1.0 perl',
    timeout         => 10,                        # seconds; also sent as Connect-Timeout-Ms
    validate        => 1,                         # validate requests against descriptor metadata
);

my $auth = $client->service('tokuly.identity.v1.AuthService');
my $res  = $auth->sign_in({ identifier => 'alice', password => 'secret' });

# Low-level escape hatch (any service/method spelling works):
my $caps = $client->call('tokuly.identity.v1.AuthService', 'get_auth_capabilities', {});

# Server-streaming (messages arrive incrementally):
my $msgs = $client->call_stream(
    'tokuly.geo.v1.LocationService', 'watch_friend_locations', {},
    on_message => sub { my ($m) = @_; ... },
);

eval { $auth->check_handle({ handle => 'x' }) };
if (my $err = $@) {
    # $err is a Tokuly::Error: http_status / code / message / details / reason / raw_body
    warn "failed: " . $err->code . ' ' . $err->message . "\n";
}
```

## Support tier and limitations

- Tier 2 (generated dynamic SDK). There is no maintained Perl protobuf
  generator/runtime, so this SDK has no generated protobuf types and no
  Connect binary format.
- Request/response keys pass through as protoJSON (lowerCamelCase).
  `int64` stays a string, `bytes` stay base64, enums use name strings
  (numbers accepted), `Timestamp` is an RFC3339 string.
- `validate => 1` performs structural checks only (unknown fields, kinds,
  repeated, maps, enum values) — not value ranges or oneof exclusivity.
  The server is authoritative.
- Compressed envelopes are not supported (protocol error if received).
  The current API has no client/bidi-streaming RPCs (a future IR `kind`
  addition would be the extension point).
- Synchronous I/O only. The timeout covers the whole request (no
  cancellation API).

## Regeneration and generated-code policy

The client tree — `lib/Tokuly/Catalog.pm`, `lib/Tokuly/Schema.pm`, and
`lib/Tokuly/Services/...` (one class per service) — is **generated at
build time and never committed**. `perl Makefile.PL` runs
`script/generate.pl` automatically when the monorepo specs are present,
and CI regenerates before testing.

```bash
cd sdk && python3 ir/generate.py   # refresh IR / catalog from protos
cd perl && perl script/generate.pl  # regenerate Catalog.pm / Schema.pm / Services/*
```

Generation is reproducible: same inputs always produce byte-identical
output (verified by running the generator twice), inputs are the
compiler-validated `sdk/ir/api.json` / `sdk/catalog/rpcs.json` (never
`.proto` text), and the generator asserts that both specs agree on the
descriptor SHA. `t/catalog.t` fails the build if the generated tree ever
drifts from the catalog.

## Third-party code and licences

This SDK vendors no third-party code. Every dependency is a Perl core
module. The SDK itself is distributed under the MIT licence in the
repository-root `LICENSE` file.

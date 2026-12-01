# Tokuly PowerShell SDK

A PowerShell client for the Tokuly API. It calls all 123 services / 1156 RPCs
over the Connect JSON transport. Service constants and per-RPC wrappers are
generated from the descriptor-derived catalog (`sdk/catalog/rpcs.json`); the
generator never parses `.proto` text.

A Japanese translation of this document lives in
[`README.ja.md`](README.ja.md).

## Support tier

This is a **Tier 2 (generated dynamic) SDK**. There is no maintained protobuf
runtime for PowerShell, so instead of statically generated message types it
provides a dynamic client built on protoJSON `hashtable` payloads. Every RPC
gets a generated wrapper, service/method existence is validated locally
against the descriptor-derived catalog, and field-level validation happens
server-side. See "Limitations" below.

## Requirements

- PowerShell 7.0 or later (`pwsh`)
- No external module dependencies (uses only `System.Net.Http.HttpClient`)
- Tests and the mock server run without real Tokuly credentials

## Install

This SDK is not published to a registry. Import it directly from the
repository:

```powershell
Import-Module ./sdk/powershell/Tokuly.psd1 -Force
```

## Usage

```powershell
$client = New-TokulyClient -BaseUrl 'https://api.tokuly.example' `
  -AccessToken 'YOUR_TOKEN' -ClientPlatform 'powershell/windows'

# Generated wrapper (tab-completable)
$caps = Invoke-TokulyIdentityAuthGetAuthCapabilities -Client $client

# Generic escape hatch (covers all 1156 RPCs)
$res = Invoke-TokulyRpc -Client $client `
  -Service 'tokuly.identity.v1.AuthService' -Method 'SignIn' -Body @{
    identifier = 'alice'
    password   = 'secret'
    client     = @{ platform = 'PLATFORM_ANDROID'; deviceName = 'Pixel 10' }
  }

# Service-scoped proxy
$auth = New-TokulyServiceClient -Client $client -Service 'tokuly.identity.v1.AuthService'
$auth.SignIn(@{ identifier = 'alice'; password = 'secret' })

# protoJSON conventions: lowerCamelCase keys, int64 as string, bytes as
# base64, Timestamp as RFC3339, enums as string names
Invoke-TokulyRpc -Client $client `
  -Service 'tokuly.social.v1.FollowService' -Method 'UpdateFollowPrefs' -Body @{
    userId = 'user-1'; muted = $true; muteSeconds = '3600'
  }

# Server streaming yields one object per frame down the pipeline
# (frames are emitted incrementally, never fully buffered)
Invoke-TokulyGeoLocationWatchFriendLocations -Client $client | ForEach-Object {
  $_.location.userId
}

# Errors are thrown as TokulyConnectException and keep the HTTP status,
# Connect code/message/details, response headers, x-tokuly-error and the
# non-JSON raw body
try {
  Invoke-TokulyRpc -Client $client `
    -Service 'tokuly.identity.v1.AuthService' -Method 'CheckHandle' `
    -Body @{ handle = 'x' }
} catch {
  $err = $_.Exception  # match on the type name 'TokulyConnectException'
  "$($err.HttpStatusCode) $($err.ConnectCode) $($err.Reason) $($err.Message)"
}

# Token provider (a scriptblock may be used instead of a string)
$client2 = New-TokulyClient -BaseUrl $url -AccessToken { (Get-Secret TokulyToken -AsPlainText) }

# Catalog discovery
Get-TokulyService
Get-TokulyRpc -Service 'tokuly.geo.v1.LocationService'
```

`examples/Example.ps1` is a runnable example that works against the offline
mock server.

## Build / generation

The generated files are produced from the language-neutral catalog, which
itself is built from the protobuf `FileDescriptorSet`:

```powershell
pwsh -NoProfile -File sdk/powershell/tools/Generate.ps1
```

Source of truth chain:

1. `proto/**` — the protobuf definitions.
2. `sdk/ir/generate.py` (needs `buf`) builds `sdk/ir/descriptors.bin`,
   `sdk/ir/api.json` and `sdk/catalog/rpcs.json` from the compiled
   `FileDescriptorSet`. It never parses `.proto` source text.
3. `sdk/powershell/tools/Generate.ps1` reads only `sdk/catalog/rpcs.json`
   and writes:
   - `Generated/TokulyCatalog.ps1` — `$Script:TokulyCatalog` hashtable with
     all services/RPCs (123 services / 1156 RPCs,
     descriptor `42e2621c…f63f5d`);
   - `Generated/TokulyMethods.ps1` — one thin `Invoke-Tokuly*` wrapper per
     RPC (1156).

### Generated-output policy

The `Generated/` files are committed to the repository (about 775 KB total,
small next to the 4.2 MB the TypeScript SDK commits). They are never edited
by hand — every line is reproducible from `sdk/catalog/rpcs.json` with the
command above. CI regenerates them and fails on any diff (the
`sdk-powershell` job in `.github/workflows/ci.yml`), so committed output can
never drift from the catalog silently. If the catalog moves (new RPCs, new
descriptor hash), re-run the generator and commit the result together.

## Testing

Offline contract tests; no Pester, no credentials required:

```powershell
pwsh -NoProfile -File sdk/powershell/tests/Contract.Tests.ps1
```

This starts `tests/MockServer.ps1` (an `HttpListener` replay of the wire
behavior described in `sdk/contract/cases.json`: unary calls, Connect JSON
errors, non-JSON gateway errors, Connect envelope streaming including
end-frame errors), then checks unary + streaming transport, error
preservation, header/path handling, catalog coverage (123 services /
1156 RPCs / 4 server-streaming RPCs), generated wrappers, the service proxy,
unknown service/method rejection, scriptblock token providers, response-type
variants, and incremental streaming delivery. Exit code 0 means all green.

A runnable end-to-end example against the same mock:

```powershell
pwsh -NoProfile -File sdk/powershell/tests/MockServer.ps1 -Port 18523 &
pwsh -NoProfile -File sdk/powershell/examples/Example.ps1 -BaseUrl http://127.0.0.1:18523
```

## Limitations

- Tier 2, not Tier 1: payloads are protoJSON hashtables, so there are no
  static message types and field-level validation is server-side.
  Service/method existence and streaming kind are validated locally from the
  descriptor-derived catalog.
- Connect **JSON only**. Connect binary protobuf is not supported (there is
  no runtime to encode it).
- Client/bidi streaming: the IR currently defines none. If any are added,
  they need new transport work (documented as unsupported, not silently
  ignored).
- `TokulyConnectException` is thrown as a .NET exception from module scope;
  callers must match on `$_.Exception.GetType().Name` rather than a
  `catch [TokulyConnectException]` type literal (a PowerShell module
  type-visibility rule).

## Third-party code

This SDK vendors no third-party code and has no external module
dependencies. The only transport dependency is
`System.Net.Http.HttpClient`, which ships with the .NET runtime that ships
with PowerShell 7. The `Generated/` files are produced by the in-repo
generator described above. There is therefore no vendored third-party licence
to list.

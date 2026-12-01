#Requires -Version 7.0
<#
.SYNOPSIS
  Tokuly PowerShell SDK usage example.

.DESCRIPTION
  Run against the offline contract mock first (no credentials needed):
    pwsh -File tests/MockServer.ps1 -Port 18523 &
    pwsh -File examples/Example.ps1 -BaseUrl http://127.0.0.1:18523

  Against a real Tokuly deployment, point -BaseUrl at the API and pass a
  real bearer token via -AccessToken.
#>
[CmdletBinding()]
param(
  [string]$BaseUrl = 'http://127.0.0.1:18523',
  [string]$AccessToken = 'contract-token'
)

$ErrorActionPreference = 'Stop'
Import-Module (Join-Path $PSScriptRoot '../Tokuly.psd1') -Force

# 1. Create a client. AccessToken also accepts a scriptblock token provider:
#    New-TokulyClient -BaseUrl $url -AccessToken { (Get-Secret TokulyToken -AsPlainText) }
$client = New-TokulyClient -BaseUrl $BaseUrl -AccessToken $AccessToken `
  -ClientPlatform 'powershell/example'

# 2. Unary call via a generated per-RPC wrapper (tab-completable).
$caps = Invoke-TokulyIdentityAuthGetAuthCapabilities -Client $client
Write-Host ("Passkeys available: " + $caps.capabilities.passkeysAvailable)

# 3. The same call via the generic escape hatch (covers all 1156 RPCs).
$caps2 = Invoke-TokulyRpc -Client $client `
  -Service 'tokuly.identity.v1.AuthService' -Method 'GetAuthCapabilities'
Write-Host ("Via generic Invoke-TokulyRpc: " + ($caps2 | ConvertTo-Json -Compress))

# 4. protoJSON request body: keys are lowerCamelCase, int64 as string,
#    bytes as base64, Timestamp as RFC3339, enums as strings.
$session = Invoke-TokulyIdentityAuthSignIn -Client $client -Body @{
  identifier = 'alice'
  password   = 'secret'
  client     = @{ platform = 'PLATFORM_ANDROID'; deviceName = 'Pixel 10' }
}
Write-Host ("Signed in, session: " + $session.sessionId)

# 5. Service-scoped proxy: methods map 1:1 to the service RPCs.
$auth = New-TokulyServiceClient -Client $client -Service 'tokuly.identity.v1.AuthService'
$caps3 = $auth.GetAuthCapabilities()
Write-Host ("Via service proxy: " + ($caps3.capabilities.passkeysAvailable))

# 6. Errors surface as TokulyConnectException and keep HTTP status,
#    Connect code/message/details, headers, x-tokuly-error and raw body.
try {
  Invoke-TokulyRpc -Client $client `
    -Service 'tokuly.identity.v1.AuthService' -Method 'CheckHandle' `
    -Body @{ handle = 'rate-limited' } | Out-Null
} catch {
  $err = $_.Exception
  Write-Host ("Error: HTTP $($err.HttpStatusCode) code=$($err.ConnectCode) " +
    "reason=$($err.Reason) message=$($err.Message)")
}

# 7. Server streaming emits one object per frame, incrementally.
Write-Host 'Watching friend locations (stream):'
Invoke-TokulyGeoLocationWatchFriendLocations -Client $client | ForEach-Object {
  Write-Host ("  - " + $_.location.userId)
}

# 8. Discovery over the full generated catalog.
Write-Host ("Services: " + @(Get-TokulyService).Count +
  ", RPCs: " + @(Get-TokulyRpc).Count)
Get-TokulyRpc -Service 'tokuly.geo.v1.LocationService' | Format-Table Service, Method, Kind

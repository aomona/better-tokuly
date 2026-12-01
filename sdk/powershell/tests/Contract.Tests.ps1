#Requires -Version 7.0
<#
.SYNOPSIS
  Offline contract tests for the Tokuly PowerShell SDK (no Pester, no credentials).

.DESCRIPTION
  Spins up tests/MockServer.ps1 (an HttpListener replay of
  sdk/contract/cases.json wire behavior), exercises unary + streaming
  transport, error preservation, header/path handling, and catalog
  coverage, then shuts the mock down. Exit code 0 = all green.
#>
[CmdletBinding()]
param()

$ErrorActionPreference = 'Stop'

$Script:Pass = 0
$Script:Fail = 0
$Script:Failures = [System.Collections.Generic.List[string]]::new()

function Assert-True([bool]$Condition, [string]$Name) {
  if ($Condition) {
    $Script:Pass++
    Write-Host "  PASS $Name"
  } else {
    $Script:Fail++
    $Script:Failures.Add($Name)
    Write-Host "  FAIL $Name" -ForegroundColor Red
  }
}

function Assert-Equal($Actual, $Expected, [string]$Name) {
  if ("$Actual" -eq "$Expected") {
    $Script:Pass++
    Write-Host "  PASS $Name"
  } else {
    $Script:Fail++
    $Script:Failures.Add("$Name (expected <$Expected>, got <$Actual>)")
    Write-Host "  FAIL $Name (expected <$Expected>, got <$Actual>)" -ForegroundColor Red
  }
}

function Get-FreePort {
  $tcp = [System.Net.Sockets.TcpListener]::new([System.Net.IPAddress]::Loopback, 0)
  $tcp.Start()
  try {
    return ($tcp.LocalEndpoint -as [System.Net.IPEndPoint]).Port
  } finally {
    $tcp.Stop()
  }
}

# ---- start mock server ----
$mockPath = Join-Path $PSScriptRoot 'MockServer.ps1'
$port = Get-FreePort
$baseUrl = "http://127.0.0.1:$port"
Write-Host "Starting mock server on $baseUrl ..."
$mock = Start-Process -FilePath 'pwsh' `
  -ArgumentList @('-NoProfile', '-File', $mockPath, '-Port', "$port") -PassThru

try {
  $ready = $false
  for ($i = 0; $i -lt 150 -and -not $ready; $i++) {
    try {
      $probe = Invoke-WebRequest -Uri "$baseUrl/__contract/requests" -TimeoutSec 2 -UseBasicParsing
      if ($probe.StatusCode -eq 200) { $ready = $true }
    } catch {
      Start-Sleep -Milliseconds 100
    }
  }
  if (-not $ready) { throw 'Mock server did not become ready.' }
  Write-Host 'Mock server ready.'

  Import-Module (Join-Path $PSScriptRoot '../Tokuly.psd1') -Force

  function Reset-Mock {
    Invoke-WebRequest -Uri "$baseUrl/__contract/reset" -Method Post -UseBasicParsing | Out-Null
  }

  function Get-RecordedRequests {
    return (Invoke-RestMethod -Uri "$baseUrl/__contract/requests" -TimeoutSec 5)
  }

  $client = New-TokulyClient -BaseUrl $baseUrl -AccessToken 'contract-token' `
    -ClientPlatform 'powershell/test'

  # ---- T1: empty unary request, path + decoded response ----
  Write-Host 'T1 unary path + empty body'
  Reset-Mock
  $res = Invoke-TokulyRpc -Client $client `
    -Service 'tokuly.identity.v1.AuthService' -Method 'GetAuthCapabilities' -Body @{}
  Assert-Equal $res.capabilities.passkeysAvailable 'True' 'T1 response body decoded'
  $reqs = Get-RecordedRequests
  $last = $reqs[-1]
  Assert-Equal $last.path '/tokuly.identity.v1.AuthService/GetAuthCapabilities' 'T1 request path'
  Assert-Equal $last.method 'POST' 'T1 request method'

  # ---- T2: Connect headers + bearer token ----
  Write-Host 'T2 headers'
  Assert-True ($last.headers.'content-type' -like 'application/json*') 'T2 content-type application/json'
  Assert-Equal $last.headers.'connect-protocol-version' '1' 'T2 connect-protocol-version'
  Assert-Equal $last.headers.'authorization' 'Bearer contract-token' 'T2 bearer token'

  # ---- T3: nested message, lowerCamelCase, enum ----
  Write-Host 'T3 nested scalars'
  Reset-Mock
  $signIn = Invoke-TokulyRpc -Client $client `
    -Service 'tokuly.identity.v1.AuthService' -Method 'SignIn' -Body @{
      identifier = 'alice'
      password   = 'secret'
      client     = @{
        platform   = 'PLATFORM_ANDROID'
        deviceName = 'Pixel 10'
        appVersion = '1.0.0'
        deviceId   = 'device-1'
        locale     = 'ja-JP'
        timeZone   = 'Asia/Tokyo'
      }
      addAccount = $false
    }
  Assert-Equal $signIn.accessToken 'access-token' 'T3 access token'
  Assert-Equal $signIn.sessionId 'session-1' 'T3 session id'
  $reqs = Get-RecordedRequests
  Assert-Equal $reqs[-1].body.client.platform 'PLATFORM_ANDROID' 'T3 nested enum preserved'
  Assert-Equal $reqs[-1].body.client.deviceName 'Pixel 10' 'T3 lowerCamelCase preserved'

  # ---- T4: Timestamp + repeated + enum ----
  Write-Host 'T4 well-known types'
  Reset-Mock
  Invoke-TokulyRpc -Client $client `
    -Service 'tokuly.spaces.v1.SpaceService' -Method 'UpdateSpace' -Body @{
      spaceId     = 'space-1'
      title       = '勉強会'
      tags        = @('study', 'friends')
      setTags     = $true
      audience    = 'SPACE_AUDIENCE_FRIENDS'
      scheduledAt = '2026-12-01T10:00:00Z'
    } | Out-Null
  $reqs = Get-RecordedRequests
  Assert-Equal ($reqs[-1].body.tags -join ',') 'study,friends' 'T4 repeated preserved'
  # NOTE: ConvertFrom-Json coerces RFC3339 strings to DateTime, so verbatim
  # wire fidelity is asserted against the raw request body instead.
  Assert-True ($reqs[-1].rawBody -like '*"scheduledAt":"2026-12-01T10:00:00Z"*') 'T4 timestamp preserved'
  Assert-Equal $reqs[-1].body.title '勉強会' 'T4 unicode preserved'

  # ---- T5: int64 as string ----
  Write-Host 'T5 int64'
  Reset-Mock
  Invoke-TokulyRpc -Client $client `
    -Service 'tokuly.social.v1.FollowService' -Method 'UpdateFollowPrefs' -Body @{
      userId      = 'user-1'
      muted       = $true
      muteSeconds = '3600'
      notifyLevel = 'FOLLOW_NOTIFY_LEVEL_ALL'
    } | Out-Null
  $reqs = Get-RecordedRequests
  Assert-Equal $reqs[-1].body.muteSeconds '3600' 'T5 int64 string preserved'

  # ---- T6: bytes as base64 ----
  Write-Host 'T6 bytes'
  Reset-Mock
  Invoke-TokulyRpc -Client $client `
    -Service 'tokuly.stamp.v1.StampLibraryService' -Method 'CutOutSubject' -Body @{
      image = 'AQID'
    } | Out-Null
  $reqs = Get-RecordedRequests
  Assert-Equal $reqs[-1].body.image 'AQID' 'T6 bytes base64 preserved'

  # ---- T7: oneof member ----
  Write-Host 'T7 oneof'
  Reset-Mock
  Invoke-TokulyRpc -Client $client `
    -Service 'tokuly.ask.v1.QuestionBoxService' -Method 'BlockSender' -Body @{
      questionId = 'question-1'
    } | Out-Null
  $reqs = Get-RecordedRequests
  Assert-Equal $reqs[-1].body.questionId 'question-1' 'T7 oneof member sent'

  # ---- T8: Connect error preservation ----
  Write-Host 'T8 connect error'
  $caught = $null
  try {
    Invoke-TokulyRpc -Client $client `
      -Service 'tokuly.identity.v1.AuthService' -Method 'CheckHandle' -Body @{
        handle = 'rate-limited'
      } | Out-Null
  } catch {
    $caught = $_.Exception
  }
  Assert-True ($null -ne $caught) 'T8 error thrown'
  if ($null -ne $caught) {
    Assert-Equal $caught.GetType().Name 'TokulyConnectException' 'T8 exception type'
    Assert-Equal $caught.HttpStatusCode 429 'T8 HTTP status'
    Assert-Equal $caught.ConnectCode 'resource_exhausted' 'T8 Connect code'
    Assert-Equal $caught.Message 'too many handle checks' 'T8 message'
    Assert-Equal $caught.Reason 'RATE_LIMITED' 'T8 x-tokuly-error reason'
    Assert-True ($caught.Details.Count -ge 1) 'T8 details present'
    if ($caught.Details.Count -ge 1) {
      Assert-Equal $caught.Details[0].value 'RATE_LIMITED' 'T8 detail value'
    }
  }

  # ---- T9: non-JSON gateway error ----
  Write-Host 'T9 non-JSON error'
  $caught = $null
  try {
    Invoke-TokulyRpc -Client $client `
      -Service 'tokuly.identity.v1.AuthService' -Method 'VerifyEmail' -Body @{
        token = 'gateway-error'
      } | Out-Null
  } catch {
    $caught = $_.Exception
  }
  Assert-True ($null -ne $caught) 'T9 error thrown'
  if ($null -ne $caught) {
    Assert-Equal $caught.HttpStatusCode 502 'T9 HTTP status'
    Assert-Equal $caught.RawBody 'bad gateway' 'T9 raw body'
  }

  # ---- T10: server streaming, incremental ----
  Write-Host 'T10 streaming'
  Reset-Mock
  $times = [System.Collections.Generic.List[datetime]]::new()
  $msgs = @(Invoke-TokulyRpc -Client $client `
      -Service 'tokuly.geo.v1.LocationService' -Method 'WatchFriendLocations' -Body @{} |
      ForEach-Object { $times.Add([datetime]::UtcNow); $_ })
  Assert-Equal $msgs.Count 2 'T10 message count'
  if ($msgs.Count -eq 2) {
    Assert-Equal $msgs[0].location.userId 'user-1' 'T10 first message'
    Assert-Equal $msgs[1].location.userId 'user-2' 'T10 second message'
  }
  if ($times.Count -eq 2) {
    $gapMs = ($times[1] - $times[0]).TotalMilliseconds
    Write-Host "  (inter-message gap: $([int]$gapMs)ms)"
    Assert-True ($gapMs -ge 400) 'T10 incremental delivery (no full buffering)'
  } else {
    Assert-True $false 'T10 arrival timestamps recorded'
  }
  $reqs = Get-RecordedRequests
  Assert-True ($reqs[-1].headers.'content-type' -like 'application/connect+json*') 'T10 streaming content-type'

  # ---- T11: streaming end-frame error ----
  Write-Host 'T11 streaming error'
  $caught = $null
  try {
    Invoke-TokulyRpc -Client $client `
      -Service 'tokuly.geo.v1.LocationService' -Method 'WatchLiveShare' -Body @{
        token = 'expired-token'
      } | Out-Null
  } catch {
    $caught = $_.Exception
  }
  Assert-True ($null -ne $caught) 'T11 stream error thrown'
  if ($null -ne $caught) {
    Assert-Equal $caught.ConnectCode 'permission_denied' 'T11 stream error code'
    Assert-Equal $caught.Message 'location sharing is disabled' 'T11 stream error message'
  }

  # ---- T12: catalog coverage ----
  Write-Host 'T12 coverage'
  Assert-Equal (Get-TokulyService | Measure-Object).Count 123 'T12 123 services'
  Assert-Equal (Get-TokulyRpc | Measure-Object).Count 1156 'T12 1156 RPCs'
  Assert-Equal (Get-TokulyRpc | Where-Object Kind -eq 'server_streaming' | Measure-Object).Count 4 'T12 4 server-streaming RPCs'

  # ---- T13: generated per-RPC wrapper ----
  Write-Host 'T13 generated wrapper'
  $cmd = Get-Command 'Invoke-TokulyIdentityAuthSignIn' -ErrorAction SilentlyContinue
  Assert-True ($null -ne $cmd) 'T13 wrapper exists'
  Reset-Mock
  $w = Invoke-TokulyIdentityAuthSignIn -Client $client -Body @{
    identifier = 'alice'; password = 'secret'
  }
  Assert-Equal $w.accessToken 'access-token' 'T13 wrapper call works'
  $cmd2 = Get-Command 'Invoke-TokulyNotesClipCreateClip' -ErrorAction SilentlyContinue
  $cmd3 = Get-Command 'Invoke-TokulyLiveClipCreateClip' -ErrorAction SilentlyContinue
  Assert-True (($null -ne $cmd2) -and ($null -ne $cmd3)) 'T13 name-collision services disambiguated'

  # ---- T14: service proxy object ----
  Write-Host 'T14 service proxy'
  $auth = New-TokulyServiceClient -Client $client -Service 'tokuly.identity.v1.AuthService'
  $s = $auth.SignIn(@{ identifier = 'alice'; password = 'secret' })
  Assert-Equal $s.accessToken 'access-token' 'T14 proxy method works'

  # ---- T15: unknown service/method validation ----
  Write-Host 'T15 validation'
  $bad = $false
  try { Invoke-TokulyRpc -Client $client -Service 'nope.v1.Nope' -Method 'Nope' | Out-Null } catch { $bad = $true }
  Assert-True $bad 'T15 unknown service rejected'
  $bad = $false
  try { Invoke-TokulyRpc -Client $client -Service 'tokuly.identity.v1.AuthService' -Method 'Nope' | Out-Null } catch { $bad = $true }
  Assert-True $bad 'T15 unknown method rejected'

  # ---- T16: token provider scriptblock ----
  Write-Host 'T16 token provider'
  Reset-Mock
  $dynClient = New-TokulyClient -BaseUrl $baseUrl -AccessToken { 'contract-token' }
  Invoke-TokulyRpc -Client $dynClient `
    -Service 'tokuly.identity.v1.AuthService' -Method 'GetAuthCapabilities' | Out-Null
  $reqs = Get-RecordedRequests
  Assert-Equal $reqs[-1].headers.'authorization' 'Bearer contract-token' 'T16 scriptblock token'

  # ---- T17: ResponseType variants ----
  Write-Host 'T17 response types'
  $obj = Invoke-TokulyRpc -Client $client `
    -Service 'tokuly.identity.v1.AuthService' -Method 'GetAuthCapabilities' `
    -ResponseType 'PSObject'
  Assert-Equal $obj.capabilities.passkeysAvailable 'True' 'T17 PSObject'
  $raw = Invoke-TokulyRpc -Client $client `
    -Service 'tokuly.identity.v1.AuthService' -Method 'GetAuthCapabilities' `
    -ResponseType 'Json'
  Assert-True ($raw -like '*passkeysAvailable*') 'T17 raw Json'

  Write-Host ''
  Write-Host "Passed: $($Script:Pass), Failed: $($Script:Fail)"
  if ($Script:Fail -gt 0) {
    Write-Host 'Failures:' -ForegroundColor Red
    $Script:Failures | ForEach-Object { Write-Host "  - $_" -ForegroundColor Red }
    exit 1
  }
  Write-Host 'All contract tests passed.'
} finally {
  try { Invoke-WebRequest -Uri "$baseUrl/__contract/stop" -Method Post -TimeoutSec 3 -UseBasicParsing | Out-Null } catch { }
  if (-not $mock.HasExited) {
    Start-Sleep -Milliseconds 300
    if (-not $mock.HasExited) { Stop-Process -Id $mock.Id -Force -ErrorAction SilentlyContinue }
  }
  $mock.Dispose()
}

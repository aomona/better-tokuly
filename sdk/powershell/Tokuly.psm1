# Tokuly PowerShell SDK - core module.
# Connect JSON transport (unary + server streaming), descriptor-derived catalog
# validation, and Connect error preservation.
# Requires PowerShell 7+.

$Script:TokulyVersion = '0.1.0'
$Script:TokulyUserAgent = "tokuly-powershell/$Script:TokulyVersion"

class TokulyConnectException : System.Exception {
  [int] $HttpStatusCode
  [string] $ConnectCode
  [object[]] $Details
  [string] $Reason
  [hashtable] $ResponseHeaders
  [string] $RawBody

  TokulyConnectException(
    [string]$message,
    [int]$httpStatus,
    [string]$code,
    [object[]]$details,
    [string]$reason,
    [hashtable]$headers,
    [string]$rawBody
  ) : base($message) {
    $this.HttpStatusCode = $httpStatus
    $this.ConnectCode = $code
    $this.Details = $details
    $this.Reason = $reason
    $this.ResponseHeaders = $headers
    $this.RawBody = $rawBody
  }

  [string] ToString() {
    return "TokulyConnectException: HTTP $($this.HttpStatusCode) code='$($this.ConnectCode)' reason='$($this.Reason)' message='$($this.Message)'"
  }
}

function Resolve-TokulyToken {
  [CmdletBinding()]
  param([Parameter()]$AccessToken)
  if ($null -eq $AccessToken) { return $null }
  if ($AccessToken -is [scriptblock]) {
    $value = & $AccessToken
    if ([string]::IsNullOrEmpty($value)) { return $null }
    return [string]$value
  }
  if ([string]::IsNullOrEmpty([string]$AccessToken)) { return $null }
  return [string]$AccessToken
}

function ConvertTo-TokulyJson {
  [CmdletBinding()]
  param([Parameter()]$Body)
  if ($null -eq $Body) { return '{}' }
  if ($Body -is [string]) {
    if ([string]::IsNullOrWhiteSpace($Body)) { return '{}' }
    return $Body
  }
  if ($Body -is [hashtable]) {
    if ($Body.Count -eq 0) { return '{}' }
  }
  # Pass through as-is: keys must already be protoJSON lowerCamelCase.
  return (ConvertTo-Json -InputObject $Body -Depth 30 -Compress)
}

function ConvertFrom-TokulyJson {
  [CmdletBinding()]
  param(
    [Parameter()][string]$Json,
    [Parameter()][ValidateSet('Hashtable', 'PSObject')][string]$ResponseType = 'Hashtable'
  )
  if ([string]::IsNullOrWhiteSpace($Json)) { return @{} }
  if ($ResponseType -eq 'Json') { return $Json }
  if ($ResponseType -eq 'PSObject') {
    return ($Json | ConvertFrom-Json -Depth 30)
  }
  return ($Json | ConvertFrom-Json -Depth 30 -AsHashtable)
}

function Get-TokulyHeadersTable {
  [CmdletBinding()]
  param([Parameter()]$Headers)
  $table = @{}
  if ($null -eq $Headers) { return $table }
  foreach ($pair in $Headers) {
    $key = [string]$pair.Key
    $value = ($pair.Value -join ', ')
    $table[$key] = $value
    $table[$key.ToLowerInvariant()] = $value
  }
  return $table
}

function New-TokulyHttpClient {
  [CmdletBinding()]
  param([Parameter()][int]$TimeoutSec = 100)
  $handler = [System.Net.Http.HttpClientHandler]::new()
  $client = [System.Net.Http.HttpClient]::new($handler)
  $client.Timeout = [System.Threading.Timeout]::InfiniteTimeSpan
  $client.DefaultRequestHeaders.UserAgent.ParseAdd($Script:TokulyUserAgent)
  return $client
}

function Invoke-TokulyUnaryInternal {
  [CmdletBinding()]
  param(
    [Parameter(Mandatory)][string]$Url,
    [Parameter(Mandatory)][string]$BodyJson,
    [Parameter(Mandatory)][hashtable]$Headers,
    [Parameter()][int]$TimeoutSec = 30,
    [Parameter()][ValidateSet('Hashtable', 'PSObject', 'Json')][string]$ResponseType = 'Hashtable'
  )
  $client = New-TokulyHttpClient
  try {
    $request = [System.Net.Http.HttpRequestMessage]::new(
      [System.Net.Http.HttpMethod]::Post, $Url)
    $request.Content = [System.Net.Http.StringContent]::new(
      $BodyJson, [System.Text.Encoding]::UTF8, 'application/json')
    foreach ($entry in $Headers.GetEnumerator()) {
      if ($entry.Key -ieq 'Content-Type') { continue }
      [void]$request.Headers.TryAddWithoutValidation($entry.Key, $entry.Value)
    }
    $cts = [System.Threading.CancellationTokenSource]::new()
    $cts.CancelAfter([System.TimeSpan]::FromSeconds($TimeoutSec))
    try {
      $response = $client.SendAsync(
        $request,
        [System.Net.Http.HttpCompletionOption]::ResponseContentRead,
        $cts.Token).GetAwaiter().GetResult()
    } catch [System.Threading.Tasks.TaskCanceledException] {
      throw [System.TimeoutException]::new(
        "Tokuly request timed out after ${TimeoutSec}s: POST $Url")
    } catch [System.OperationCanceledException] {
      throw [System.TimeoutException]::new(
        "Tokuly request timed out after ${TimeoutSec}s: POST $Url")
    }
    try {
      $status = [int]$response.StatusCode
      $headerTable = Get-TokulyHeadersTable $response.Headers
      foreach ($pair in $response.Content.Headers) {
        $headerTable[[string]$pair.Key] = ($pair.Value -join ', ')
        $headerTable[([string]$pair.Key).ToLowerInvariant()] = ($pair.Value -join ', ')
      }
      $text = $response.Content.ReadAsStringAsync().GetAwaiter().GetResult()
      if ($status -ge 200 -and $status -lt 300) {
        if ($ResponseType -eq 'Json') { return $text }
        return (ConvertFrom-TokulyJson -Json $text -ResponseType $ResponseType)
      }
      # Non-2xx: Connect JSON error or non-JSON gateway error.
      $reason = $null
      if ($headerTable.ContainsKey('x-tokuly-error')) {
        $reason = [string]$headerTable['x-tokuly-error']
      }
      $code = ''
      $message = ''
      $details = @()
      $parsed = $false
      if (-not [string]::IsNullOrWhiteSpace($text)) {
        try {
          $errObj = $text | ConvertFrom-Json -AsHashtable -ErrorAction Stop
          if ($errObj -is [hashtable]) {
            $parsed = $true
            if ($errObj.ContainsKey('code')) { $code = [string]$errObj['code'] }
            if ($errObj.ContainsKey('message')) { $message = [string]$errObj['message'] }
            if ($errObj.ContainsKey('details')) { $details = @($errObj['details']) }
          }
        } catch {
          $parsed = $false
        }
      }
      if (-not $parsed) {
        $message = $text
        $text2 = $text
      } else {
        $text2 = $null
      }
      throw [TokulyConnectException]::new(
        $message, $status, $code, $details, $reason, $headerTable, $text2)
    } finally {
      $response.Dispose()
    }
  } finally {
    $client.Dispose()
    if ($null -ne $request) { $request.Dispose() }
    if ($null -ne $cts) { $cts.Dispose() }
  }
}

function Read-StreamExact {
  param(
    [Parameter(Mandatory)][System.IO.Stream]$Stream,
    [Parameter(Mandatory)][byte[]]$Buffer,
    [Parameter()][int]$Offset = 0,
    [Parameter(Mandatory)][int]$Count
  )
  $total = 0
  while ($total -lt $Count) {
    $n = $Stream.Read($Buffer, $Offset + $total, $Count - $total)
    if ($n -le 0) { break }
    $total += $n
  }
  return $total
}

function Invoke-TokulyStreamInternal {
  [CmdletBinding()]
  param(
    [Parameter(Mandatory)][string]$Url,
    [Parameter(Mandatory)][string]$BodyJson,
    [Parameter(Mandatory)][hashtable]$Headers,
    [Parameter()][int]$TimeoutSec = 120,
    [Parameter()][ValidateSet('Hashtable', 'PSObject', 'Json')][string]$ResponseType = 'Hashtable'
  )
  $client = New-TokulyHttpClient
  $request = [System.Net.Http.HttpRequestMessage]::new(
    [System.Net.Http.HttpMethod]::Post, $Url)
  $request.Content = [System.Net.Http.StringContent]::new(
    $BodyJson, [System.Text.Encoding]::UTF8, 'application/connect+json')
  foreach ($entry in $Headers.GetEnumerator()) {
    if ($entry.Key -ieq 'Content-Type') { continue }
    [void]$request.Headers.TryAddWithoutValidation($entry.Key, $entry.Value)
  }
  $cts = [System.Threading.CancellationTokenSource]::new()
  $cts.CancelAfter([System.TimeSpan]::FromSeconds($TimeoutSec))
  try {
    try {
      $response = $client.SendAsync(
        $request,
        [System.Net.Http.HttpCompletionOption]::ResponseHeadersRead,
        $cts.Token).GetAwaiter().GetResult()
    } catch [System.Threading.Tasks.TaskCanceledException] {
      throw [System.TimeoutException]::new(
        "Tokuly stream timed out after ${TimeoutSec}s: POST $Url")
    } catch [System.OperationCanceledException] {
      throw [System.TimeoutException]::new(
        "Tokuly stream timed out after ${TimeoutSec}s: POST $Url")
    }
    try {
      $status = [int]$response.StatusCode
      $headerTable = Get-TokulyHeadersTable $response.Headers
      foreach ($pair in $response.Content.Headers) {
        $headerTable[[string]$pair.Key] = ($pair.Value -join ', ')
        $headerTable[([string]$pair.Key).ToLowerInvariant()] = ($pair.Value -join ', ')
      }
      if ($status -lt 200 -or $status -ge 300) {
        $text = $response.Content.ReadAsStringAsync().GetAwaiter().GetResult()
        $reason = $null
        if ($headerTable.ContainsKey('x-tokuly-error')) {
          $reason = [string]$headerTable['x-tokuly-error']
        }
        $code = ''
        $message = ''
        $details = @()
        $raw = $null
        if (-not [string]::IsNullOrWhiteSpace($text)) {
          try {
            $errObj = $text | ConvertFrom-Json -AsHashtable -ErrorAction Stop
            if ($errObj -is [hashtable]) {
              if ($errObj.ContainsKey('code')) { $code = [string]$errObj['code'] }
              if ($errObj.ContainsKey('message')) { $message = [string]$errObj['message'] }
              if ($errObj.ContainsKey('details')) { $details = @($errObj['details']) }
            } else { $raw = $text; $message = $text }
          } catch {
            $raw = $text; $message = $text
          }
        }
        throw [TokulyConnectException]::new(
          $message, $status, $code, $details, $reason, $headerTable, $raw)
      }
      # Incremental Connect envelope decode: 1 flag byte + 4-byte BE length.
      $stream = $response.Content.ReadAsStreamAsync().GetAwaiter().GetResult()
      try {
        $prefix = [byte[]]::new(5)
        while ($true) {
          $got = Read-StreamExact -Stream $stream -Buffer $prefix -Count 5
          if ($got -eq 0) { break }  # clean EOF
          if ($got -lt 5) {
            throw [System.IO.InvalidDataException]::new(
              'Truncated Connect stream envelope header')
          }
          $flags = $prefix[0]
          $length = ([int]$prefix[1] -shl 24) -bor ([int]$prefix[2] -shl 16) -bor `
            ([int]$prefix[3] -shl 8) -bor [int]$prefix[4]
          if ($length -lt 0) {
            throw [System.IO.InvalidDataException]::new('Negative Connect frame length')
          }
          $payload = [byte[]]::new($length)
          if ($length -gt 0) {
            $read = Read-StreamExact -Stream $stream -Buffer $payload -Count $length
            if ($read -lt $length) {
              throw [System.IO.InvalidDataException]::new('Truncated Connect stream payload')
            }
          }
          $json = [System.Text.Encoding]::UTF8.GetString($payload)
          if (($flags -band 0x02) -ne 0) {
            # End-stream frame. May carry { error: { code, message } }.
            if (-not [string]::IsNullOrWhiteSpace($json)) {
              try {
                $end = $json | ConvertFrom-Json -AsHashtable -ErrorAction Stop
              } catch {
                $end = $null
              }
              if ($end -is [hashtable] -and $end.ContainsKey('error') -and $null -ne $end['error']) {
                $errInfo = $end['error']
                $errCode = ''
                $errMsg = ''
                if ($errInfo -is [hashtable]) {
                  if ($errInfo.ContainsKey('code')) { $errCode = [string]$errInfo['code'] }
                  if ($errInfo.ContainsKey('message')) { $errMsg = [string]$errInfo['message'] }
                }
                throw [TokulyConnectException]::new(
                  $errMsg, $status, $errCode, @(), $null, $headerTable, $null)
              }
            }
            break
          }
          if ([string]::IsNullOrWhiteSpace($json)) { continue }
          if ($ResponseType -eq 'Json') {
            Write-Output $json
          } else {
            Write-Output (ConvertFrom-TokulyJson -Json $json -ResponseType $ResponseType)
          }
        }
      } finally {
        $stream.Dispose()
      }
    } finally {
      $response.Dispose()
    }
  } finally {
    $client.Dispose()
    $request.Dispose()
    $cts.Dispose()
  }
}

function Get-TokulyRpcEntry {
  [CmdletBinding()]
  param(
    [Parameter(Mandatory)][string]$Service,
    [Parameter(Mandatory)][string]$Method
  )
  if (-not $Script:TokulyCatalog.Services.ContainsKey($Service)) {
    throw [System.ArgumentException]::new(
      "Unknown Tokuly service '$Service'. Use Get-TokulyService to list 123 known services.")
  }
  $methods = $Script:TokulyCatalog.Services[$Service].Methods
  if (-not $methods.ContainsKey($Method)) {
    throw [System.ArgumentException]::new(
      "Unknown method '$Method' for service '$Service'.")
  }
  return $methods[$Method]
}

function New-TokulyClient {
  <#
  .SYNOPSIS
    Creates a Tokuly API client configuration object.
  .PARAMETER BaseUrl
    API base URL, e.g. https://api.tokuly.example
  .PARAMETER AccessToken
    Bearer token string or a scriptblock returning the token (token provider).
  .PARAMETER TimeoutSec
    Default per-request timeout in seconds.
  .PARAMETER ClientPlatform
    Sent as x-tokuly-client, e.g. 'powershell/windows'.
  .PARAMETER Headers
    Extra headers sent on every request.
  #>
  [CmdletBinding()]
  param(
    [Parameter(Mandatory)][string]$BaseUrl,
    [Parameter()]$AccessToken,
    [Parameter()][int]$TimeoutSec = 30,
    [Parameter()][string]$ClientPlatform,
    [Parameter()][hashtable]$Headers = @{}
  )
  $trimmed = $BaseUrl.TrimEnd('/')
  if ([string]::IsNullOrWhiteSpace($trimmed)) {
    throw [System.ArgumentException]::new('BaseUrl is required.')
  }
  return [PSCustomObject]@{
    PSTypeName     = 'Tokuly.Client'
    BaseUrl        = $trimmed
    AccessToken    = $AccessToken
    TimeoutSec     = $TimeoutSec
    ClientPlatform = $ClientPlatform
    Headers        = $Headers
  }
}

function Invoke-TokulyRpc {
  <#
  .SYNOPSIS
    Calls any Tokuly RPC by fully-qualified service and method name.
  .DESCRIPTION
    Low-level escape hatch covering all 1156 RPCs. Unary RPCs return the
    decoded protoJSON response; server-streaming RPCs emit one object per
    message incrementally as frames arrive.
  #>
  [CmdletBinding()]
  param(
    [Parameter(Mandatory)]$Client,
    [Parameter(Mandatory)][string]$Service,
    [Parameter(Mandatory)][string]$Method,
    [Parameter()]$Body = @{},
    [Parameter()][int]$TimeoutSec = 0,
    [Parameter()][ValidateSet('Hashtable', 'PSObject', 'Json')][string]$ResponseType = 'Hashtable'
  )
  $entry = Get-TokulyRpcEntry -Service $Service -Method $Method
  $url = "$($Client.BaseUrl)$($entry.Path)"
  $bodyJson = ConvertTo-TokulyJson -Body $Body
  $headers = @{
    'Connect-Protocol-Version' = '1'
    'Accept'                   = 'application/json'
  }
  if ($entry.Kind -eq 'server_streaming') {
    $headers['Accept'] = 'application/connect+json'
  }
  $token = Resolve-TokulyToken -AccessToken $Client.AccessToken
  if ($null -ne $token) { $headers['Authorization'] = "Bearer $token" }
  if (-not [string]::IsNullOrEmpty($Client.ClientPlatform)) {
    $headers['X-Tokuly-Client'] = $Client.ClientPlatform
  }
  if ($null -ne $Client.Headers) {
    foreach ($entry2 in $Client.Headers.GetEnumerator()) {
      $headers[[string]$entry2.Key] = [string]$entry2.Value
    }
  }
  $effectiveTimeout = $TimeoutSec
  if ($effectiveTimeout -le 0) {
    $effectiveTimeout = [int]$Client.TimeoutSec
    if ($effectiveTimeout -le 0) { $effectiveTimeout = 30 }
  }
  if ($entry.Kind -eq 'server_streaming') {
    Invoke-TokulyStreamInternal -Url $url -BodyJson $bodyJson `
      -Headers $headers -TimeoutSec $effectiveTimeout -ResponseType $ResponseType
  } else {
    Invoke-TokulyUnaryInternal -Url $url -BodyJson $bodyJson `
      -Headers $headers -TimeoutSec $effectiveTimeout -ResponseType $ResponseType
  }
}

function New-TokulyServiceClient {
  <#
  .SYNOPSIS
    Returns a service-scoped proxy whose methods map 1:1 to the service RPCs.
  .EXAMPLE
    $auth = New-TokulyServiceClient -Client $client -Service 'tokuly.identity.v1.AuthService'
    $auth.SignIn(@{ identifier = 'alice'; password = 'secret' })
  #>
  [CmdletBinding()]
  param(
    [Parameter(Mandatory)]$Client,
    [Parameter(Mandatory)][string]$Service
  )
  if (-not $Script:TokulyCatalog.Services.ContainsKey($Service)) {
    throw [System.ArgumentException]::new("Unknown Tokuly service '$Service'.")
  }
  $proxy = [PSCustomObject]@{ PSTypeName = 'Tokuly.ServiceClient' }
  $proxy | Add-Member -NotePropertyName Service -NotePropertyValue $Service
  $proxy | Add-Member -NotePropertyName Client -NotePropertyValue $Client
  foreach ($methodName in $Script:TokulyCatalog.Services[$Service].Methods.Keys) {
    # NOTE: names are embedded as literals (not GetNewClosure()) so the block
    # stays bound to this module's session state and sees module functions.
    $code = 'param($Body = @{}, $TimeoutSec = 0, $ResponseType = ''Hashtable'') ' +
      'Invoke-TokulyRpc -Client $this.Client -Service ''' + $Service +
      ''' -Method ''' + $methodName + ''' -Body $Body -TimeoutSec $TimeoutSec -ResponseType $ResponseType'
    $proxy | Add-Member -MemberType ScriptMethod -Name $methodName -Value ([scriptblock]::Create($code))
  }
  return $proxy
}

function Get-TokulyService {
  <#
  .SYNOPSIS
    Lists all known Tokuly services from the generated catalog.
  #>
  [CmdletBinding()]
  param([Parameter()][string]$Name = '*')
  $Script:TokulyCatalog.Services.Keys | Where-Object { $_ -like $Name } | Sort-Object | ForEach-Object {
    $svc = $Script:TokulyCatalog.Services[$_]
    [PSCustomObject]@{
      PSTypeName  = 'Tokuly.Service'
      Name        = $_
      Domain      = $svc.Domain
      Version     = $svc.Version
      MethodCount = $svc.Methods.Count
    }
  }
}

function Get-TokulyRpc {
  <#
  .SYNOPSIS
    Lists RPCs of a service (or all RPCs) from the generated catalog.
  #>
  [CmdletBinding()]
  param(
    [Parameter()][string]$Service = '*',
    [Parameter()][string]$Name = '*'
  )
  foreach ($svcName in ($Script:TokulyCatalog.Services.Keys | Where-Object { $_ -like $Service } | Sort-Object)) {    $methods = $Script:TokulyCatalog.Services[$svcName].Methods
    foreach ($mName in ($methods.Keys | Where-Object { $_ -like $Name } | Sort-Object)) {
      $entry = $methods[$mName]
      [PSCustomObject]@{
        PSTypeName   = 'Tokuly.Rpc'
        Service      = $svcName
        Method       = $mName
        Path         = $entry.Path
        Kind         = $entry.Kind
        RequestType  = $entry.RequestType
        ResponseType = $entry.ResponseType
      }
    }
  }
}

# Load the descriptor-derived catalog and generated per-RPC wrappers.
. (Join-Path $PSScriptRoot 'Generated/TokulyCatalog.ps1')
. (Join-Path $PSScriptRoot 'Generated/TokulyMethods.ps1')

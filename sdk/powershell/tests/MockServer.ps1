#Requires -Version 7.0
<#
.SYNOPSIS
  Minimal in-process Tokuly contract mock server for offline SDK tests.

.DESCRIPTION
  Replays the wire behavior of sdk/contract/cases.json over HttpListener:
  unary success, Connect JSON errors, non-JSON gateway errors, and
  Connect length-prefix streaming (data frames + end frames, incl. errors).
  Records every request; GET /__contract/requests returns the log,
  POST /__contract/reset clears it. No Tokuly credentials needed.
#>
[CmdletBinding()]
param(
  [int]$Port = 18523
)

$ErrorActionPreference = 'Stop'

function Write-JsonResponse($Context, [int]$Status, [string]$Body, [hashtable]$ExtraHeaders = @{}) {
  $resp = $Context.Response
  $resp.StatusCode = $Status
  $resp.ContentType = 'application/json'
  foreach ($kv in $ExtraHeaders.GetEnumerator()) { $resp.Headers.Add($kv.Key, $kv.Value) }
  $bytes = [System.Text.Encoding]::UTF8.GetBytes($Body)
  $resp.ContentLength64 = $bytes.Length
  $resp.OutputStream.Write($bytes, 0, $bytes.Length)
  $resp.OutputStream.Close()
}

function Write-TextResponse($Context, [int]$Status, [string]$ContentType, [string]$Body) {
  $resp = $Context.Response
  $resp.StatusCode = $Status
  $resp.ContentType = $ContentType
  $bytes = [System.Text.Encoding]::UTF8.GetBytes($Body)
  $resp.ContentLength64 = $bytes.Length
  $resp.OutputStream.Write($bytes, 0, $bytes.Length)
  $resp.OutputStream.Close()
}

function Write-EnvelopeFrame([System.IO.Stream]$Stream, [byte]$Flags, [byte[]]$Payload) {
  $len = $Payload.Length
  $header = [byte[]]@(
    $Flags,
    [byte](($len -shr 24) -band 0xFF),
    [byte](($len -shr 16) -band 0xFF),
    [byte](($len -shr 8) -band 0xFF),
    [byte]($len -band 0xFF)
  )
  $Stream.Write($header, 0, $header.Length)
  if ($len -gt 0) { $Stream.Write($Payload, 0, $len) }
  $Stream.Flush()
}

function Utf8([string]$Text) {
  return [System.Text.Encoding]::UTF8.GetBytes($Text)
}

$listener = [System.Net.HttpListener]::new()
$listener.Prefixes.Add("http://127.0.0.1:$Port/")
$listener.Start()
Write-Host "Tokuly PowerShell contract mock listening at http://127.0.0.1:$Port/"

$requests = [System.Collections.Generic.List[hashtable]]::new()

try {
  while ($listener.IsListening) {
    $ctx = $listener.GetContext()
    $req = $ctx.Request
    $path = $req.Url.AbsolutePath
    $reader = [System.IO.StreamReader]::new($req.InputStream, [System.Text.Encoding]::UTF8)
    $rawBody = $reader.ReadToEnd()
    $reader.Close()

    $record = @{
      method  = $req.HttpMethod
      path    = $path
      headers = @{}
      body    = $null
      rawBody = $rawBody
    }
    foreach ($name in $req.Headers.AllKeys) {
      $record.headers[$name] = $req.Headers[$name]
      $record.headers[$name.ToLowerInvariant()] = $req.Headers[$name]
    }
    if (-not [string]::IsNullOrWhiteSpace($rawBody)) {
      try { $record.body = $rawBody | ConvertFrom-Json -AsHashtable } catch { $record.body = $rawBody }
    } else {
      $record.body = @{}
    }

    if ($path -eq '/__contract/requests' -and $req.HttpMethod -eq 'GET') {
      $json = ConvertTo-Json -InputObject @($requests.ToArray()) -Depth 20
      Write-JsonResponse $ctx 200 $json
      continue
    }
    if ($path -eq '/__contract/reset' -and $req.HttpMethod -eq 'POST') {
      $requests.Clear()
      Write-JsonResponse $ctx 200 '{}'
      continue
    }
    if ($path -eq '/__contract/stop' -and $req.HttpMethod -eq 'POST') {
      Write-JsonResponse $ctx 200 '{}'
      break
    }

    $requests.Add($record)

    switch ($path) {
      '/tokuly.identity.v1.AuthService/GetAuthCapabilities' {
        Write-JsonResponse $ctx 200 '{"capabilities":{"passkeysAvailable":true}}'
      }
      '/tokuly.identity.v1.AuthService/SignIn' {
        Write-JsonResponse $ctx 200 '{"accessToken":"access-token","refreshToken":"refresh-token","mfaRequired":false,"sessionId":"session-1"}'
      }
      '/tokuly.spaces.v1.SpaceService/UpdateSpace' {
        Write-JsonResponse $ctx 200 '{}'
      }
      '/tokuly.social.v1.FollowService/UpdateFollowPrefs' {
        Write-JsonResponse $ctx 200 '{}'
      }
      '/tokuly.stamp.v1.StampLibraryService/CutOutSubject' {
        Write-JsonResponse $ctx 200 '{}'
      }
      '/tokuly.ask.v1.QuestionBoxService/BlockSender' {
        Write-JsonResponse $ctx 200 '{}'
      }
      '/tokuly.identity.v1.AuthService/CheckHandle' {
        Write-JsonResponse $ctx 429 `
          '{"code":"resource_exhausted","message":"too many handle checks","details":[{"type":"google.protobuf.StringValue","value":"RATE_LIMITED"}]}' `
          @{ 'x-tokuly-error' = 'RATE_LIMITED' }
      }
      '/tokuly.identity.v1.AuthService/VerifyEmail' {
        Write-TextResponse $ctx 502 'text/plain' 'bad gateway'
      }
      '/tokuly.geo.v1.LocationService/WatchFriendLocations' {
        $resp = $ctx.Response
        $resp.StatusCode = 200
        $resp.ContentType = 'application/connect+json'
        $resp.SendChunked = $true
        $out = $resp.OutputStream
        Write-EnvelopeFrame $out 0x00 (Utf8 '{"location":{"userId":"user-1"}}')
        Start-Sleep -Milliseconds 800
        Write-EnvelopeFrame $out 0x00 (Utf8 '{"location":{"userId":"user-2"}}')
        Write-EnvelopeFrame $out 0x02 (Utf8 '{"metadata":{}}')
        $out.Close()
      }
      '/tokuly.geo.v1.LocationService/WatchLiveShare' {
        $resp = $ctx.Response
        $resp.StatusCode = 200
        $resp.ContentType = 'application/connect+json'
        $resp.SendChunked = $true
        $out = $resp.OutputStream
        Write-EnvelopeFrame $out 0x02 (Utf8 '{"error":{"code":"permission_denied","message":"location sharing is disabled"}}')
        $out.Close()
      }
      default {
        Write-JsonResponse $ctx 404 '{"code":"not_found","message":"no contract case"}'
      }
    }
  }
} finally {
  $listener.Stop()
  $listener.Close()
}

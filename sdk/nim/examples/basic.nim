## Minimal Tokuly SDK example (no credentials needed to compile).
##
## Build it with `nim c examples/basic.nim` (or `nimble example`).
## Point `baseUrl` at a real Tokuly endpoint to run it; the request/response
## bodies are protoJSON (`JsonNode`) with lowerCamelCase field names.

import std/[asyncdispatch, json]
import ../src/tokuly

proc main() =
  # Static bearer token (or pass `tokenProvider = proc(): string = ...`).
  let client = newTokulyClient(
    "https://api.tokuly.example",
    accessToken = "token-123",
    clientPlatform = "nim-example/0.1.0",
  )

  # Unary RPC through a generated service client.
  let auth = client.authService()
  try:
    let caps = auth.getAuthCapabilities()
    echo "passkeys available: ",
      caps.getOrDefault("capabilities").getOrDefault("passkeysAvailable")
  except TokulyValidationError as e:
    echo "request failed validation: ", e.msg
  except TokulyError as e:
    echo "RPC failed: code=", e.code, " http=", e.httpStatus,
      " reason=", e.reason, " msg=", e.msg

  # protoJSON request body: lowerCamelCase, int64 as string, bytes as base64.
  let signInResp = auth.signIn(%* {
    "identifier": "alice",
    "password": "secret",
    "client": {
      "platform": "PLATFORM_ANDROID",
      "deviceName": "Pixel 10",
      "appVersion": "1.0.0",
    },
    "addAccount": false,
  })
  echo "signed in, session: ", signInResp.getOrDefault("sessionId")

  # Server streaming: collect, or handle each message as it arrives.
  let locations = client.locationService().watchFriendLocations(%* {})
  echo "streamed locations: ", locations.len
  client.locationService().watchFriendLocationsStream(%* {},
    proc(msg: JsonNode) {.closure.} =
      echo "friend: ", msg.getOrDefault("location").getOrDefault("userId"))

  # Async variant.
  let capsAsync = waitFor auth.getAuthCapabilitiesAsync()
  echo "async ok: ", capsAsync.hasKey("capabilities")

when isMainModule:
  main()

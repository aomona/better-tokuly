## Tokuly SDK for Nim (Tier 2 generated dynamic client).
##
## ```nim
## import tokuly
##
## let client = newTokulyClient("https://api.tokuly.example",
##     accessToken = "token-123")
## let auth = client.authService()
## echo auth.getAuthCapabilities()
## ```
##
## Request and response bodies are protoJSON `JsonNode` values (lowerCamelCase
## field names, int64 as string, bytes as base64). All 123 services / 1155 RPCs
## from `sdk/catalog/rpcs.json` have generated wrappers in `tokuly/services`.

import ./tokuly/client
import ./tokuly/connect
import ./tokuly/errors
import ./tokuly/schema
import ./tokuly/services

export client
export connect
export errors
export schema
export services

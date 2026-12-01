import kotlinx.coroutines.flow.take
import kotlinx.coroutines.runBlocking
import tokuly.geo.v1.Geo
import tokuly.identity.v1.Identity
import tokuly.sdk.TokulyClient
import tokuly.sdk.TokulyConfig
import tokuly.sdk.TokulyException
import tokuly.sdk.auth
import tokuly.sdk.location

/**
 * Minimal Tokuly Kotlin SDK example.
 *
 * Runs without credentials against any Connect mock (for example the SDK's own
 * contract mock or `scripts/run-contract-node.sh`): set TOKULY_BASE_URL to the
 * mock URL. Without TOKULY_BASE_URL it only builds the client and prints the
 * covered API surface.
 *
 *   TOKULY_BASE_URL=http://127.0.0.1:8080 java -cp <sdk jars> QuickstartKt
 */
fun main() {
  val baseUrl = System.getenv("TOKULY_BASE_URL")
  val client = TokulyClient(
    TokulyConfig(
      baseUrl = baseUrl ?: "https://tokuly.example",
      accessToken = System.getenv("TOKULY_ACCESS_TOKEN"),
      clientPlatform = "kotlin-quickstart",
    ),
  )
  println("services: ${tokuly.sdk.ServiceCatalog.SERVICE_COUNT}")
  println("rpcs: ${tokuly.sdk.ServiceCatalog.METHOD_COUNT}")

  if (baseUrl == null) {
    println("Set TOKULY_BASE_URL to call a real (or mock) server.")
    println("Example client ready: auth=${client.auth}, location=${client.location}")
    return
  }

  runBlocking {
    try {
      // Unary RPC with a generated protobuf type.
      val caps = client.auth.getAuthCapabilities(
        Identity.GetAuthCapabilitiesRequest.getDefaultInstance(),
      )
      println("passkeysAvailable=${caps.capabilities.passkeysAvailable}")

      // Server-streaming RPC as a Kotlin Flow (incremental, cancellable).
      client.location
        .watchFriendLocations(Geo.WatchFriendLocationsRequest.getDefaultInstance())
        .take(5)
        .collect { println("friend location: userId=${it.location.userId}") }
    } catch (e: TokulyException) {
      println("RPC failed: code=${e.code.wireName} http=${e.httpStatus} reason=${e.reason}")
      println("message=${e.message}")
    }
  }
}

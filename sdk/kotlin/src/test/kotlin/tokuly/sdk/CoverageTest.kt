package tokuly.sdk

import com.google.gson.JsonParser
import java.nio.file.Files
import java.nio.file.Paths
import org.junit.jupiter.api.Assertions.assertEquals
import org.junit.jupiter.api.Assertions.assertTrue
import org.junit.jupiter.api.Test

/**
 * Verifies the generated API surface covers every service/RPC in
 * `sdk/catalog/rpcs.json` — no hand-picked subset.
 */
public class CoverageTest {
  private fun catalogRoot(): String =
    System.getenv("TOKULY_REPO_ROOT") ?: "../.."

  @Test
  public fun `catalog covers every service and rpc`() {
    val rpcs = JsonParser.parseString(
      Files.readString(Paths.get(catalogRoot(), "sdk/catalog/rpcs.json")),
    ).asJsonObject
    assertEquals(rpcs.get("serviceCount").asInt, ServiceCatalog.SERVICE_COUNT)
    assertEquals(rpcs.get("methodCount").asInt, ServiceCatalog.METHOD_COUNT)
    assertEquals(rpcs.get("descriptorSha256").asString, ServiceCatalog.DESCRIPTOR_SHA256)

    val generated = ServiceCatalog.services.associateBy { it.name }
    var methods = 0
    for (service in rpcs.getAsJsonArray("services")) {
      val entry = service.asJsonObject
      val name = entry.get("name").asString
      val info = generated[name] ?: throw AssertionError("missing service $name")
      val generatedMethods = info.methods.associateBy { it.name }
      for (method in entry.getAsJsonArray("methods")) {
        val rpc = method.asJsonObject
        val rpcInfo = generatedMethods[rpc.get("name").asString]
          ?: throw AssertionError("missing method $name/${rpc.get("name").asString}")
        assertEquals(rpc.get("path").asString, rpcInfo.path)
        assertEquals(rpc.get("kind").asString, rpcInfo.kind)
        assertEquals(rpc.get("requestType").asString, rpcInfo.requestType)
        assertEquals(rpc.get("responseType").asString, rpcInfo.responseType)
        methods++
      }
    }
    assertEquals(rpcs.get("methodCount").asInt, methods)
  }

  @Test
  public fun `every rpc resolves to a generated method`() {
    // The generated clients expose exactly one Kotlin function per RPC with
    // the Connect path embedded; spot-check the lookup helper used by callers.
    val unary = ServiceCatalog.findByPath("/tokuly.identity.v1.AuthService/SignIn")
    assertEquals("SignIn", unary!!.name)
    assertEquals("unary", unary.kind)
    val streaming = ServiceCatalog.findByPath(
      "/tokuly.geo.v1.LocationService/WatchFriendLocations",
    )
    assertEquals("server_streaming", streaming!!.kind)
    assertTrue(ServiceCatalog.services.flatMap { it.methods }.size == ServiceCatalog.METHOD_COUNT)
  }
}

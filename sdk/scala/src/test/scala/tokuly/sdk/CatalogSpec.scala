package tokuly.sdk

import com.google.gson.{JsonObject, JsonParser}
import munit.FunSuite
import tokuly.sdk.generated.ServiceCatalog

import java.nio.file.{Files, Path, Paths}
import scala.jdk.CollectionConverters._

/** Guards the generated API surface: the SDK must expose every service and
  * every RPC from the compiler-validated catalog, with descriptors that
  * resolve for all request/response types.
  *
  * Expected counts and the descriptor SHA are derived dynamically from
  * `sdk/catalog/rpcs.json` in the checkout — never hard-coded — so the test
  * stays green across `proto/tokuly` changes as long as the generated output
  * is regenerated (`python3 sdk/scala/tools/generate.py`).
  */
class CatalogSpec extends FunSuite {

  private lazy val catalog: JsonObject = {
    val path = CatalogSpec.locateCatalog()
    val raw = new String(Files.readAllBytes(path), "UTF-8")
    JsonParser.parseString(raw).getAsJsonObject
  }

  private lazy val expectedServiceCount: Int = catalog.get("serviceCount").getAsInt
  private lazy val expectedMethodCount: Int = catalog.get("methodCount").getAsInt
  private lazy val expectedSha: String = catalog.get("descriptorSha256").getAsString

  private lazy val catalogServices = catalog.getAsJsonArray("services").asList().asScala.toVector

  private lazy val expectedStreamingPaths: Set[String] = catalogServices
    .flatMap(svc => svc.getAsJsonObject.getAsJsonArray("methods").asList().asScala)
    .filter { m =>
      val o = m.getAsJsonObject
      val kind = o.get("kind").getAsString
      val serverStreaming = o.has("serverStreaming") && o.get("serverStreaming").getAsBoolean
      kind != "unary" || serverStreaming
    }
    .map(_.getAsJsonObject.get("path").getAsString)
    .toSet

  test("catalog covers the full API surface from sdk/catalog/rpcs.json") {
    assertEquals(ServiceCatalog.serviceCount, expectedServiceCount)
    assertEquals(ServiceCatalog.methodCount, expectedMethodCount)
    assertEquals(ServiceCatalog.services.size, expectedServiceCount)
    assertEquals(ServiceCatalog.services.values.map(_.methods.size).sum, expectedMethodCount)
    assertEquals(ServiceCatalog.streamingMethods.size, expectedStreamingPaths.size)
  }

  test("generated catalog matches the committed descriptor revision") {
    assertEquals(ServiceCatalog.descriptorSha256, expectedSha)
    assertEquals(TokulyDescriptors.descriptorSha256, ServiceCatalog.descriptorSha256)
  }

  test("every RPC carries unary/streaming kind, path and message types") {
    ServiceCatalog.services.foreach {
      case (name, info) =>
        assertEquals(info.fullName, name)
        info.methods.foreach { m =>
          assertEquals(m.service, name)
          assertEquals(m.path, s"/$name/${m.method}")
          assert(m.requestType.nonEmpty && m.responseType.nonEmpty, m.path)
        }
    }
    val streamingPaths = ServiceCatalog.streamingMethods.map(_.path).toSet
    assertEquals(streamingPaths, expectedStreamingPaths)
  }

  test("generated catalog matches every entry in sdk/catalog/rpcs.json") {
    val catalogByName: Map[String, JsonObject] = catalogServices.map { el =>
      val o = el.getAsJsonObject
      o.get("name").getAsString -> o
    }.toMap
    assertEquals(ServiceCatalog.services.keySet, catalogByName.keySet)
    catalogByName.foreach {
      case (serviceName, svc) =>
        val info = ServiceCatalog.services(serviceName)
        val methods = svc.getAsJsonArray("methods").asList().asScala.map(_.getAsJsonObject)
        assertEquals(info.methods.size, methods.size, serviceName)
        val byName = methods.map(m => m.get("name").getAsString -> m).toMap
        info.methods.foreach { m =>
          val entry = byName.getOrElse(m.method, fail(s"$serviceName/${m.method} missing from catalog").asInstanceOf[Nothing])
          assertEquals(m.path, entry.get("path").getAsString)
          assertEquals(m.requestType, entry.get("requestType").getAsString)
          assertEquals(m.responseType, entry.get("responseType").getAsString)
        }
    }
  }

  test("all service and message descriptors resolve from the embedded set") {
    var checked = 0
    ServiceCatalog.services.foreach {
      case (name, info) =>
        assert(TokulyDescriptors.services.contains(name), name)
        info.methods.foreach { m =>
          TokulyDescriptors.message(m.requestType)
          TokulyDescriptors.message(m.responseType)
          checked += 1
        }
    }
    assertEquals(checked, expectedMethodCount)
  }

  test("every service has a generated client accessor on TokulyClient") {
    val clientMethods = classOf[TokulyClient].getMethods.toVector.filter { m =>
      m.getParameterCount == 0 &&
        m.getReturnType.getName.startsWith("tokuly.sdk.generated.") &&
        m.getReturnType.getName.endsWith("Client")
    }
    assertEquals(clientMethods.size, expectedServiceCount)
    val names = clientMethods.map(_.getReturnType.getSimpleName).toSet
    assert(names.contains("AuthServiceClient"), "AuthServiceClient exists")
    // The two ClipServices are disambiguated instead of colliding.
    assert(names.contains("LiveClipServiceClient"), "LiveClipServiceClient exists")
    assert(names.contains("NotesClipServiceClient"), "NotesClipServiceClient exists")
  }
}

object CatalogSpec {

  /** Locate `sdk/catalog/rpcs.json` from the checkout.
    *
    * `sbt test` runs with the module directory (`sdk/scala`) as the working
    * directory; walk up until the catalog is found so the test also works
    * from the repository root or an IDE with a different cwd. When the file
    * is absent (for example the module is used standalone without the
    * surrounding checkout), fall back to the test-resource copy.
    */
  def locateCatalog(): Path = {
    val candidates = Vector(
      Paths.get(sys.props.getOrElse("user.dir", ".")).resolve("../catalog/rpcs.json").normalize(),
      Paths.get(sys.props.getOrElse("user.dir", ".")).resolve("sdk/catalog/rpcs.json").normalize(),
      Paths.get("sdk/catalog/rpcs.json").toAbsolutePath.normalize(),
      Paths.get("../catalog/rpcs.json").toAbsolutePath.normalize()
    )
    candidates.find(p => Files.isRegularFile(p)).getOrElse {
      var dir = Paths.get(sys.props.getOrElse("user.dir", ".")).toAbsolutePath.normalize()
      var found: Option[Path] = None
      while (found.isEmpty && dir != null) {
        val candidate = dir.resolve("sdk/catalog/rpcs.json")
        if (Files.isRegularFile(candidate)) found = Some(candidate)
        dir = dir.getParent
      }
      found.getOrElse(throw new IllegalStateException(
        "sdk/catalog/rpcs.json not found; run sbt test from the repository checkout"
      ))
    }
  }
}

package tokuly.sdk

import com.google.gson.JsonParser
import com.google.protobuf.Descriptors
import munit.FunSuite
import tokuly.sdk.generated.ServiceCatalog

import scala.concurrent.ExecutionContext

/** Wire-behavior contract tests, driven by the language-neutral vectors in
  * `contract/cases.json` (i.e. the same vectors as every other Tokuly SDK).
  *
  * Covers: request path, Connect headers, bearer token, protoJSON
  * lowerCamelCase, nested messages, enums, repeated fields, int64-as-string,
  * bytes-as-base64, Timestamp, oneof, Connect errors (code/message/details/
  * `x-tokuly-error`), non-JSON gateway errors, and server-streaming
  * data/end/error frames.
  */
class ContractSpec extends FunSuite {
  implicit private val ec: ExecutionContext = ExecutionContext.global

  private var mock: ContractMock = _
  private var baseUrl: String = _

  override def beforeAll(): Unit = {
    mock = new ContractMock()
    baseUrl = mock.start()
  }

  override def afterAll(): Unit = mock.stop()

  private def jsonClient(): TokulyClient =
    TokulyClient(
      TokulyConfig(
        baseUrl = baseUrl,
        token = "contract-token",
        useBinaryFormat = false
      )
    )

  private def treesEqual(actual: String, expected: String): Boolean =
    JsonParser.parseString(actual) == JsonParser.parseString(expected)

  private def descriptorFor(c: ContractCase, request: Boolean): Descriptors.Descriptor = {
    val info = ServiceCatalog.method(c.service, c.method).get
    TokulyDescriptors.message(if (request) info.requestType else info.responseType)
  }

  /** Compares two protoJSON documents after normalizing both through the
    * message schema, so explicit default values (`false`, `""`, `0`) compare
    * equal to their omitted form, exactly as protoJSON semantics require. */
  private def normalizedEqual(actual: String, expected: String, descriptor: Descriptors.Descriptor): Boolean =
    ProtoJson.print(ProtoJson.parse(actual, descriptor)) ==
      ProtoJson.print(ProtoJson.parse(expected, descriptor))

  private def checkRequiredHeaders(c: ContractCase): Unit =
    c.requiredRequestHeaders.foreach {
      case (name, value) =>
        val got = mock.requestsFor(c.path).headOption.flatMap(_.header(name))
        assertEquals(got, Some(value), s"${c.id}: request header $name")
    }

  test("auth-capabilities-success: empty unary, bearer token, lowerCamelCase") {
    val c = mock.cases.find(_.id == "auth-capabilities-success").get
    val client = jsonClient()
    val response = client.callJson(c.service, c.method, c.requestBody)
    assert(treesEqual(response, c.responseBody.get), s"response body for ${c.id}")
    val recorded = mock.requestsFor(c.path).head
    assertEquals(recorded.method, "POST")
    assertEquals(recorded.path, c.path)
    checkRequiredHeaders(c)
    // The request really is protoJSON with lowerCamelCase names.
    assert(treesEqual(recorded.bodyUtf8, c.requestBody), s"request body for ${c.id}")
  }

  test("sign-in-nested-scalars: nested message, enums, booleans") {
    val c = mock.cases.find(_.id == "sign-in-nested-scalars").get
    val client = jsonClient()
    val response = client.callJson(c.service, c.method, c.requestBody)
    assert(
      normalizedEqual(response, c.responseBody.get, descriptorFor(c, request = false)),
      s"response body for ${c.id}"
    )
    val recorded = mock.requestsFor(c.path).last
    assert(
      normalizedEqual(recorded.bodyUtf8, c.requestBody, descriptorFor(c, request = true)),
      s"request body for ${c.id}"
    )
    // Field names on the wire are protoJSON lowerCamelCase, never snake_case.
    assert(recorded.bodyUtf8.contains("deviceName"), recorded.bodyUtf8)
    assert(!recorded.bodyUtf8.contains("device_name"), recorded.bodyUtf8)
    assert(recorded.bodyUtf8.contains("appVersion"), recorded.bodyUtf8)
  }

  test("update-space-well-known-types: timestamp, repeated, enum") {
    val c = mock.cases.find(_.id == "update-space-well-known-types").get
    val client = jsonClient()
    val response = client.callJson(c.service, c.method, c.requestBody)
    assert(treesEqual(response, c.responseBody.get), s"response body for ${c.id}")
    val recorded = mock.requestsFor(c.path).last
    assert(
      normalizedEqual(recorded.bodyUtf8, c.requestBody, descriptorFor(c, request = true)),
      s"request body for ${c.id}"
    )
    assert(recorded.bodyUtf8.contains("scheduledAt"), recorded.bodyUtf8)
  }

  test("follow-prefs-int64: int64 stays a protoJSON string") {
    val c = mock.cases.find(_.id == "follow-prefs-int64").get
    val client = jsonClient()
    val response = client.callJson(c.service, c.method, c.requestBody)
    assert(treesEqual(response, c.responseBody.get), s"response body for ${c.id}")
    val recorded = mock.requestsFor(c.path).last
    assert(
      normalizedEqual(recorded.bodyUtf8, c.requestBody, descriptorFor(c, request = true)),
      s"request body for ${c.id}"
    )
    assert(recordedHasMuteSeconds(), "int64 serialized as string")
  }

  private def recordedHasMuteSeconds(): Boolean = {
    val c = mock.cases.find(_.id == "follow-prefs-int64").get
    val body = JsonParser.parseString(mock.requestsFor(c.path).last.bodyUtf8).getAsJsonObject
    body.has("muteSeconds") && body.get("muteSeconds").isJsonPrimitive &&
      body.get("muteSeconds").getAsJsonPrimitive.isString
  }

  test("cut-out-subject-bytes: bytes stay base64") {
    val c = mock.cases.find(_.id == "cut-out-subject-bytes").get
    val client = jsonClient()
    val response = client.callJson(c.service, c.method, c.requestBody)
    assert(treesEqual(response, c.responseBody.get), s"response body for ${c.id}")
    val recorded = mock.requestsFor(c.path).last
    assert(
      normalizedEqual(recorded.bodyUtf8, c.requestBody, descriptorFor(c, request = true)),
      s"request body for ${c.id}: bytes stay base64 through the schema"
    )
  }

  test("block-sender-oneof: oneof member serializes as one protoJSON field") {
    val c = mock.cases.find(_.id == "block-sender-oneof").get
    val client = jsonClient()
    val response = client.callJson(c.service, c.method, c.requestBody)
    assert(treesEqual(response, c.responseBody.get), s"response body for ${c.id}")
  }

  test("connect-error: status/code/message/details/reason survive") {
    val c = mock.cases.find(_.id == "connect-error").get
    val client = jsonClient()
    val failure = intercept[TokulyApiException](client.callJson(c.service, c.method, c.requestBody))
    assertEquals(failure.httpStatus, 429)
    assertEquals(failure.code, "resource_exhausted")
    assert(failure.getMessage.contains("too many handle checks"), failure.getMessage)
    assertEquals(failure.reason, Some("RATE_LIMITED"))
    assertEquals(failure.tokulyReason, Some("RATE_LIMITED"))
    assert(failure.details.nonEmpty, "error details preserved")
    assertEquals(failure.details.head.typeUrl, "google.protobuf.StringValue")
    assert(failure.details.head.valueJson.contains("RATE_LIMITED"), failure.details.head.valueJson)
  }

  test("non-json-error: gateway failure keeps status and raw body") {
    val c = mock.cases.find(_.id == "non-json-error").get
    val client = jsonClient()
    val failure = intercept[TokulyApiException](client.callJson(c.service, c.method, c.requestBody))
    assertEquals(failure.httpStatus, 502)
    assertEquals(failure.rawBody, Some("bad gateway"))
    assert(failure.getMessage.contains("bad gateway"), failure.getMessage)
  }

  test("watch-friend-locations-stream: data frames then end frame") {
    val c = mock.cases.find(_.id == "watch-friend-locations-stream").get
    val client = jsonClient()
    val info = ServiceCatalog.method(c.service, c.method).get
    val descriptor = TokulyDescriptors.message(info.responseType)
    val stream = client.streamMessage(c.service, c.method, ProtoJson.parse(c.requestBody, TokulyDescriptors.message(info.requestType)))
    val messages = stream.toList
    assertEquals(messages.size, 2)
    assert(treesEqual(ProtoJson.print(messages(0)), """{"location":{"userId":"user-1"}}"""))
    assert(treesEqual(ProtoJson.print(messages(1)), """{"location":{"userId":"user-2"}}"""))
    assertEquals(descriptor.getFullName, info.responseType)
    val recorded = mock.requestsFor(c.path).last
    assertEquals(recorded.header("content-type"), Some("application/connect+json"))
  }

  test("watch-friend-locations-stream-error: end frame error becomes exception") {
    val c = mock.cases.find(_.id == "watch-friend-locations-stream-error").get
    val client = jsonClient()
    val info = ServiceCatalog.method(c.service, c.method).get
    val stream = client.streamMessage(c.service, c.method, ProtoJson.parse(c.requestBody, TokulyDescriptors.message(info.requestType)))
    val failure = intercept[TokulyApiException](stream.toList)
    assertEquals(failure.httpStatus, 200)
    assertEquals(failure.code, "permission_denied")
    assert(failure.getMessage.contains("location sharing is disabled"), failure.getMessage)
  }

  test("binary protobuf round trip for unary RPCs") {
    val client = TokulyClient(TokulyConfig(baseUrl = baseUrl, token = "contract-token"))
    val response = client.auth.getAuthCapabilitiesJson("{}")
    assert(treesEqual(response, """{"capabilities":{"passkeysAvailable":true}}"""))
    val recorded = mock.requestsFor("/tokuly.identity.v1.AuthService/GetAuthCapabilities").last
    assertEquals(recorded.header("content-type"), Some("application/proto"))
    assertEquals(recorded.header("connect-protocol-version"), Some("1"))
    assertEquals(recorded.header("authorization"), Some("Bearer contract-token"))
  }

  test("binary protobuf server-streaming round trip") {
    val client = TokulyClient(TokulyConfig(baseUrl = baseUrl, token = "contract-token"))
    val info = ServiceCatalog.method("tokuly.geo.v1.LocationService", "WatchFriendLocations").get
    val stream = client.streamMessage(
      info.service,
      "WatchFriendLocations",
      ProtoJson.parse("{}", TokulyDescriptors.message(info.requestType))
    )
    val messages = stream.toList
    assertEquals(messages.size, 2)
    assert(treesEqual(ProtoJson.print(messages(0)), """{"location":{"userId":"user-1"}}"""))
    assert(treesEqual(ProtoJson.print(messages(1)), """{"location":{"userId":"user-2"}}"""))
    val recorded = mock.requestsFor(info.path).last
    assertEquals(recorded.header("content-type"), Some("application/connect+proto"))
  }

  test("async unary variants resolve the same payloads") {
    val client = jsonClient()
    val future = client.auth.getAuthCapabilitiesJsonAsync("{}")
    val response = scala.concurrent.Await.result(future, scala.concurrent.duration.Duration(15, "seconds"))
    assert(treesEqual(response, """{"capabilities":{"passkeysAvailable":true}}"""))
  }

  test("invalid protoJSON is rejected client-side") {
    val client = jsonClient()
    intercept[TokulyTransportException] {
      client.callJson(
        "tokuly.identity.v1.AuthService",
        "GetAuthCapabilities",
        """{"noSuchField": true}"""
      )
    }
  }

  test("unknown service/method fail fast without network use") {
    val client = jsonClient()
    intercept[TokulyTransportException](client.callJson("tokuly.nope.v1.Nope", "Nope", "{}"))
    intercept[TokulyTransportException](
      client.callJson("tokuly.identity.v1.AuthService", "Nope", "{}")
    )
    intercept[TokulyTransportException] {
      client.streamMessage(
        "tokuly.identity.v1.AuthService",
        "CheckHandle",
        ProtoJson.parse("""{"handle":"x"}""", TokulyDescriptors.message("tokuly.identity.v1.CheckHandleRequest"))
      )
    }
  }
}

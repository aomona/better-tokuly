package tokuly.sdk

import com.google.gson.JsonParser
import com.google.protobuf.ByteString
import com.google.protobuf.StringValue
import com.google.protobuf.Timestamp
import java.net.URI
import java.net.http.HttpClient
import java.net.http.HttpRequest
import java.net.http.HttpResponse
import java.nio.file.Paths
import kotlinx.coroutines.flow.toList
import kotlinx.coroutines.runBlocking
import org.junit.jupiter.api.AfterAll
import org.junit.jupiter.api.Assertions.assertEquals
import org.junit.jupiter.api.Assertions.assertTrue
import org.junit.jupiter.api.Assertions.fail
import org.junit.jupiter.api.Test
import tokuly.ask.v1.Ask
import tokuly.common.v1.Common
import tokuly.geo.v1.Geo
import tokuly.identity.v1.Identity
import tokuly.sdk.ask.v1.QuestionBoxServiceClient
import tokuly.sdk.geo.v1.LocationServiceClient
import tokuly.sdk.identity.v1.AuthServiceClient
import tokuly.sdk.social.v1.FollowServiceClient
import tokuly.sdk.spaces.v1.SpaceServiceClient
import tokuly.sdk.stamp.v1.StampLibraryServiceClient
import tokuly.social.v1.Social
import tokuly.spaces.v1.Spaces
import tokuly.stamp.v1.StampOuterClass as Stamp

/**
 * Contract tests driven by `sdk/contract/cases.json`.
 *
 * By default an in-process [ContractMockServer] is used. Set
 * `TOKULY_CONTRACT_URL` to run the same assertions against an external
 * server (e.g. the reference node mock from `scripts/run-contract-node.sh`),
 * which additionally validates our Connect framing byte-for-byte.
 */
public class ContractTest {
  public companion object {
    private const val TOKEN = "contract-token"

    private val repoRoot: String? = System.getenv("TOKULY_REPO_ROOT")
    private fun defaultCases() =
      (repoRoot?.let { "$it/sdk/contract/cases.json" } ?: "../contract/cases.json")
    private fun defaultDescriptors() =
      (repoRoot?.let { "$it/sdk/ir/descriptors.bin" } ?: "../ir/descriptors.bin")

    private val externalUrl: String? = System.getenv("TOKULY_CONTRACT_URL")?.ifBlank { null }
    private val mock: ContractMockServer? =
      if (externalUrl == null) {
        ContractMockServer(
          Paths.get(System.getenv("TOKULY_CONTRACT_CASES") ?: defaultCases()),
          Paths.get(System.getenv("TOKULY_CONTRACT_DESCRIPTORS") ?: defaultDescriptors()),
        )
      } else {
        null
      }

    private val baseUrl: String = externalUrl ?: mock!!.start()

    @JvmStatic
    @AfterAll
    public fun shutdown() {
      mock?.stop()
    }
  }

  private fun client(binary: Boolean): TokulyClient = TokulyClient(
    TokulyConfig(baseUrl = baseUrl, accessToken = TOKEN, useBinaryFormat = binary),
  )

  private fun bothModes(block: (TokulyClient, Boolean) -> Unit) {
    // TOKULY_CONTRACT_MODES=json|binary|both (default both). The reference node
    // mock only serves the binary suite partially (see gateway test below).
    when (System.getenv("TOKULY_CONTRACT_MODES") ?: "both") {
      "json" -> block(client(binary = false), false)
      "binary" -> block(client(binary = true), true)
      else -> {
        block(client(binary = false), false)
        block(client(binary = true), true)
      }
    }
  }

  private fun expectedContentType(streaming: Boolean, binary: Boolean): String = when {
    streaming && binary -> "application/connect+proto"
    streaming -> "application/connect+json"
    binary -> "application/proto"
    else -> "application/json"
  }

  private fun recorded(path: String): ContractMockServer.RecordedRequest =
    if (mock != null) mock.lastRequest(path) else fetchRecorded(path)

  private fun fetchRecorded(path: String): ContractMockServer.RecordedRequest {
    val http = HttpClient.newHttpClient()
    val response = http.send(
      HttpRequest.newBuilder(URI.create("$baseUrl/__contract/requests")).GET().build(),
      HttpResponse.BodyHandlers.ofString(),
    )
    val root = JsonParser.parseString(response.body()).asJsonObject
    val entries = root.getAsJsonArray("requests")
    var found: ContractMockServer.RecordedRequest? = null
    for (entry in entries) {
      val obj = entry.asJsonObject
      if (obj.get("path").asString == path) {
        val headers = mutableMapOf<String, List<String>>()
        for ((name, values) in obj.getAsJsonObject("headers").entrySet()) {
          headers[name.lowercase()] =
            if (values.isJsonArray) values.asJsonArray.map { it.asString } else listOf(values.asString)
        }
        found = ContractMockServer.RecordedRequest(
          obj.get("method").asString, path, headers, obj.get("body").toString(),
        )
      }
    }
    return found ?: throw AssertionError("no recorded request for $path")
  }

  private fun assertCommonHeaders(path: String, streaming: Boolean, binary: Boolean) {
    // Header assertions only work with a mock that records requests.
    val seen = recorded(path)
    assertEquals("1", seen.headers["connect-protocol-version"]?.firstOrNull())
    assertEquals("Bearer $TOKEN", seen.headers["authorization"]?.firstOrNull())
    assertEquals(expectedContentType(streaming, binary), seen.headers["content-type"]?.firstOrNull())
  }

  // ------------------------------------------------------------ cases --

  @Test
  public fun `auth capabilities empty request`() {
    bothModes { api, binary ->
      val response = runBlocking {
        api.auth.getAuthCapabilities(Identity.GetAuthCapabilitiesRequest.getDefaultInstance())
      }
      assertTrue(response.capabilities.passkeysAvailable)
      assertCommonHeaders("/tokuly.identity.v1.AuthService/GetAuthCapabilities", streaming = false, binary = binary)
    }
  }

  @Test
  public fun `sign in nested scalars protoJSON`() {
    bothModes { api, binary ->
      val request = Identity.SignInRequest.newBuilder()
        .setIdentifier("alice")
        .setPassword("secret")
        .setClient(
          Identity.ClientInfo.newBuilder()
            .setPlatform(Common.Platform.PLATFORM_ANDROID)
            .setDeviceName("Pixel 10")
            .setAppVersion("1.0.0")
            .setDeviceId("device-1")
            .setLocale("ja-JP")
            .setTimeZone("Asia/Tokyo"),
        )
        .setAddAccount(false)
        .build()
      val response = runBlocking { api.auth.signIn(request) }
      assertEquals("access-token", response.accessToken)
      assertEquals("refresh-token", response.refreshToken)
      assertEquals("session-1", response.sessionId)
      val seen = recorded("/tokuly.identity.v1.AuthService/SignIn")
      val body = JsonParser.parseString(seen.bodyJson).asJsonObject
      assertEquals("alice", body.get("identifier").asString)
      assertEquals("Pixel 10", body.getAsJsonObject("client").get("deviceName").asString)
      assertEquals("PLATFORM_ANDROID", body.getAsJsonObject("client").get("platform").asString)
      assertCommonHeaders("/tokuly.identity.v1.AuthService/SignIn", streaming = false, binary = binary)
    }
  }

  @Test
  public fun `update space well known types`() {
    bothModes { api, binary ->
      val request = Spaces.UpdateSpaceRequest.newBuilder()
        .setSpaceId("space-1")
        .setTitle("勉強会")
        .addTags("study")
        .addTags("friends")
        .setSetTags(true)
        .setAudience(Spaces.SpaceAudience.SPACE_AUDIENCE_FRIENDS)
        .setScheduledAt(Timestamp.newBuilder().setSeconds(1_796_119_200).build())
        .build()
      runBlocking { api.space.updateSpace(request) }
      val seen = recorded("/tokuly.spaces.v1.SpaceService/UpdateSpace")
      val body = JsonParser.parseString(seen.bodyJson).asJsonObject
      assertEquals("2026-12-01T10:00:00Z", body.get("scheduledAt").asString)
      assertEquals(2, body.getAsJsonArray("tags").size())
      assertEquals("SPACE_AUDIENCE_FRIENDS", body.get("audience").asString)
      assertCommonHeaders("/tokuly.spaces.v1.SpaceService/UpdateSpace", streaming = false, binary = binary)
    }
  }

  @Test
  public fun `follow prefs int64 as string`() {
    bothModes { api, binary ->
      val request = Social.UpdateFollowPrefsRequest.newBuilder()
        .setUserId("user-1")
        .setMuted(true)
        .setMuteSeconds(3600)
        .setNotifyLevel(Social.FollowNotifyLevel.FOLLOW_NOTIFY_LEVEL_ALL)
        .build()
      runBlocking { api.follow.updateFollowPrefs(request) }
      val seen = recorded("/tokuly.social.v1.FollowService/UpdateFollowPrefs")
      val body = JsonParser.parseString(seen.bodyJson).asJsonObject
      assertEquals("3600", body.get("muteSeconds").asString)
      assertCommonHeaders("/tokuly.social.v1.FollowService/UpdateFollowPrefs", streaming = false, binary = binary)
    }
  }

  @Test
  public fun `cut out subject bytes as base64`() {
    bothModes { api, binary ->
      val request = Stamp.CutOutSubjectRequest.newBuilder()
        .setImage(ByteString.copyFrom(byteArrayOf(1, 2, 3)))
        .build()
      runBlocking { api.stampLibrary.cutOutSubject(request) }
      val seen = recorded("/tokuly.stamp.v1.StampLibraryService/CutOutSubject")
      val body = JsonParser.parseString(seen.bodyJson).asJsonObject
      assertEquals("AQID", body.get("image").asString)
      assertCommonHeaders("/tokuly.stamp.v1.StampLibraryService/CutOutSubject", streaming = false, binary = binary)
    }
  }

  @Test
  public fun `block sender oneof single member`() {
    bothModes { api, binary ->
      val request = Ask.BlockSenderRequest.newBuilder()
        .setQuestionId("question-1")
        .build()
      runBlocking { api.questionBox.blockSender(request) }
      val seen = recorded("/tokuly.ask.v1.QuestionBoxService/BlockSender")
      val body = JsonParser.parseString(seen.bodyJson).asJsonObject
      assertEquals(setOf("questionId"), body.keySet())
      assertCommonHeaders("/tokuly.ask.v1.QuestionBoxService/BlockSender", streaming = false, binary = binary)
    }
  }

  @Test
  public fun `connect error keeps code message details reason`() {
    bothModes { api, binary ->
      val error = try {
        runBlocking {
          api.auth.checkHandle(Identity.CheckHandleRequest.newBuilder().setHandle("rate-limited").build())
        }
        fail("expected TokulyException")
      } catch (e: TokulyException) {
        e
      }
      assertEquals(ConnectCode.RESOURCE_EXHAUSTED, error.code)
      assertEquals("too many handle checks", error.message)
      assertEquals(429, error.httpStatus)
      assertEquals("RATE_LIMITED", error.reason)
      assertEquals(1, error.details.size)
      assertEquals("google.protobuf.StringValue", error.details[0].typeUrl)
      assertEquals("RATE_LIMITED", (error.details[0].message as StringValue).value)
    }
  }

  @Test
  public fun `non json gateway error keeps status and raw body`() {
    bothModes { api, binary ->
      // The reference node mock parses request bodies as JSON before serving
      // the non-JSON gateway case, so it cannot serve this case over binary
      // (it crashes instead of responding). The in-process mock implements the
      // same case faithfully in both modes, so binary stays covered there.
      if (binary && externalUrl != null) return@bothModes
      val error = try {
        runBlocking {
          api.auth.verifyEmail(Identity.VerifyEmailRequest.newBuilder().setToken("gateway-error").build())
        }
        fail("expected TokulyException")
      } catch (e: TokulyException) {
        e
      }
      assertEquals(502, error.httpStatus)
      assertEquals("bad gateway", error.rawBody)
      assertEquals(ConnectCode.UNAVAILABLE, error.code)
    }
  }

  @Test
  public fun `server streaming success frames`() {
    bothModes { api, binary ->
      val frames = runBlocking {
        api.location.watchFriendLocations(Geo.WatchFriendLocationsRequest.getDefaultInstance()).toList()
      }
      assertEquals(2, frames.size)
      assertEquals("user-1", frames[0].location.userId)
      assertEquals("user-2", frames[1].location.userId)
      assertCommonHeaders("/tokuly.geo.v1.LocationService/WatchFriendLocations", streaming = true, binary = binary)
    }
  }

  @Test
  public fun `server streaming end error`() {
    bothModes { api, binary ->
      val error = try {
        runBlocking {
          api.location.watchLiveShare(Geo.WatchLiveShareRequest.newBuilder().setToken("expired-token").build()).toList()
        }
        fail("expected TokulyException")
      } catch (e: TokulyException) {
        e
      }
      assertEquals(ConnectCode.PERMISSION_DENIED, error.code)
      assertEquals("location sharing is disabled", error.message)
    }
  }

  // ------------------------------------------------- service accessors --

  @Test
  public fun `generated accessors expose typed clients`() {
    val api = client(binary = true)
    val auth: AuthServiceClient = api.auth
    val space: SpaceServiceClient = api.space
    val follow: FollowServiceClient = api.follow
    val stamps: StampLibraryServiceClient = api.stampLibrary
    val box: QuestionBoxServiceClient = api.questionBox
    val location: LocationServiceClient = api.location
    assertEquals("tokuly.identity.v1.AuthService", AuthServiceClient.SERVICE_NAME)
    assertEquals("tokuly.spaces.v1.SpaceService", SpaceServiceClient.SERVICE_NAME)
    assertEquals("tokuly.social.v1.FollowService", FollowServiceClient.SERVICE_NAME)
    assertEquals("tokuly.stamp.v1.StampLibraryService", StampLibraryServiceClient.SERVICE_NAME)
    assertEquals("tokuly.ask.v1.QuestionBoxService", QuestionBoxServiceClient.SERVICE_NAME)
    assertEquals("tokuly.geo.v1.LocationService", LocationServiceClient.SERVICE_NAME)
  }
}

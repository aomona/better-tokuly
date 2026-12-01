package tokuly.sdk

import com.google.protobuf.ByteString
import com.google.protobuf.StringValue
import com.google.protobuf.Timestamp
import java.io.DataInputStream
import org.junit.jupiter.api.Assertions.assertEquals
import org.junit.jupiter.api.Assertions.assertNull
import org.junit.jupiter.api.Assertions.assertTrue
import org.junit.jupiter.api.Assertions.fail
import org.junit.jupiter.api.Test
import tokuly.ask.v1.Ask
import tokuly.social.v1.Social
import tokuly.spaces.v1.Spaces
import tokuly.stamp.v1.StampOuterClass as Stamp

/** Server-independent unit tests: error mapping, protoJSON, framing, config. */
public class WireTest {
  @Test
  public fun `connect code mappings`() {
    assertEquals(ConnectCode.RESOURCE_EXHAUSTED, ConnectCode.fromWireName("resource_exhausted"))
    assertEquals(ConnectCode.PERMISSION_DENIED, ConnectCode.fromWireName("PERMISSION_DENIED"))
    assertEquals(ConnectCode.UNKNOWN, ConnectCode.fromWireName("nope"))
    assertEquals(ConnectCode.NOT_FOUND, ConnectCode.fromNumber(5))
    assertEquals(ConnectCode.UNAUTHENTICATED, ConnectCode.fromHttpStatus(401))
    assertEquals(ConnectCode.RESOURCE_EXHAUSTED, ConnectCode.fromHttpStatus(429))
    assertEquals(ConnectCode.UNAVAILABLE, ConnectCode.fromHttpStatus(502))
    assertEquals(ConnectCode.UNAVAILABLE, ConnectCode.fromHttpStatus(503))
  }

  @Test
  public fun `config validation`() {
    try {
      TokulyConfig(baseUrl = "tokuly.example")
      fail("expected require() to throw")
    } catch (e: IllegalArgumentException) {
      assertTrue(e.message!!.contains("http"))
    }
    assertEquals("https://tokuly.example", TokulyConfig("https://tokuly.example/").normalizedBaseUrl())
  }

  @Test
  public fun `protoJSON timestamp round trip`() {
    val stamp = Timestamp.newBuilder().setSeconds(1_796_119_200).build()
    val request = Spaces.UpdateSpaceRequest.newBuilder()
      .setSpaceId("space-1")
      .setScheduledAt(stamp)
      .build()
    val json = ProtoJson.toJson(request)
    assertTrue(json.contains("\"scheduledAt\":\"2026-12-01T10:00:00Z\""), json)
    val parsed = ProtoJson.parse(json, Spaces.UpdateSpaceRequest.getDefaultInstance())
    assertEquals(request, parsed)
  }

  @Test
  public fun `protoJSON int64 bytes enum repeated`() {
    val request = Social.UpdateFollowPrefsRequest.newBuilder()
      .setUserId("user-1")
      .setMuted(true)
      .setMuteSeconds(9_007_199_254_740_993L)
      .setNotifyLevel(Social.FollowNotifyLevel.FOLLOW_NOTIFY_LEVEL_ALL)
      .build()
    val json = ProtoJson.toJson(request)
    assertTrue(json.contains("\"muteSeconds\":\"9007199254740993\""), json)
    assertTrue(json.contains("\"notifyLevel\":\"FOLLOW_NOTIFY_LEVEL_ALL\""), json)
    assertEquals(request, ProtoJson.parse(json, Social.UpdateFollowPrefsRequest.getDefaultInstance()))

    val image = Stamp.CutOutSubjectRequest.newBuilder()
      .setImage(ByteString.copyFrom(byteArrayOf(1, 2, 3)))
      .build()
    assertEquals("{\"image\":\"AQID\"}", ProtoJson.toJson(image))
  }

  @Test
  public fun `protoJSON oneof emits single member`() {
    val request = Ask.BlockSenderRequest.newBuilder().setQuestionId("question-1").build()
    assertEquals("{\"questionId\":\"question-1\"}", ProtoJson.toJson(request))
    val parsed = ProtoJson.parse(
      "{\"questionId\":\"question-1\"}",
      Ask.BlockSenderRequest.getDefaultInstance(),
    )
    assertEquals(request, parsed)
  }

  @Test
  public fun `framing data and end round trip`() {
    val payload = byteArrayOf(9, 8, 7, 6)
    val frame = ConnectFraming.encodeData(payload)
    val decoded = ConnectFraming.readFrame(DataInputStream(frame.inputStream()))
    assertTrue(decoded is ConnectFraming.Frame.Data)
    assertEquals(payload.toList(), (decoded as ConnectFraming.Frame.Data).payload.toList())

    val detail = com.google.protobuf.Any.pack(StringValue.of("RATE_LIMITED"))
    val endBytes = ConnectFraming.buildEndPayload(
      mapOf("x-tokuly-error" to listOf("RATE_LIMITED")),
      ConnectCode.RESOURCE_EXHAUSTED.number,
      "too many handle checks",
      listOf(detail),
    )
    val endFrame = ConnectFraming.encodeEnd(endBytes)
    val endDecoded = ConnectFraming.readFrame(DataInputStream(endFrame.inputStream()))
    assertTrue(endDecoded is ConnectFraming.Frame.End)
    val parsed = ConnectFraming.parseEndPayload((endDecoded as ConnectFraming.Frame.End).payload)
    assertEquals(ConnectCode.RESOURCE_EXHAUSTED.number, parsed.codeNumber)
    assertEquals("too many handle checks", parsed.message)
    assertEquals(listOf("RATE_LIMITED"), parsed.metadata["x-tokuly-error"])
    assertEquals(1, parsed.details.size)
    assertEquals("RATE_LIMITED", parsed.details[0].unpack(StringValue::class.java).value)

    val cleanEnd = ConnectFraming.parseEndPayload(
      ConnectFraming.buildEndPayload(emptyMap(), null, null, emptyList()),
    )
    assertNull(cleanEnd.codeNumber)
  }

  @Test
  public fun `tokuly exception keeps everything`() {
    val error = TokulyException(
      message = "boom",
      code = ConnectCode.NOT_FOUND,
      httpStatus = 404,
      details = listOf(ErrorDetail("google.protobuf.StringValue", StringValue.of("x"))),
      metadata = mapOf("x-tokuly-error" to listOf("NOT_HERE")),
      reason = "NOT_HERE",
      rawBody = null,
    )
    assertEquals("NOT_HERE", error.reason)
    assertEquals(404, error.httpStatus)
    assertEquals(1, error.details.size)
  }
}

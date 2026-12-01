package tokuly.sdk

import com.google.protobuf.Message

/**
 * One entry of a Connect error `details` list.
 *
 * @param typeUrl the protobuf type URL (JSON mode: the `type` member, e.g.
 *   `google.protobuf.StringValue`).
 * @param message the unpacked message when its type is known to the SDK
 *   (currently well-known wrapper/string-ish types resolved through the
 *   generated descriptor registry); null otherwise.
 * @param jsonPayload the raw protoJSON of the detail value in JSON mode, if any.
 * @param binaryPayload the raw serialized bytes of the detail in binary mode, if any.
 */
public data class ErrorDetail(
  val typeUrl: String,
  val message: Message? = null,
  val jsonPayload: String? = null,
  val binaryPayload: ByteArray? = null,
) {
  override fun equals(other: Any?): Boolean {
    if (this === other) return true
    if (other !is ErrorDetail) return false
    return typeUrl == other.typeUrl &&
      message == other.message &&
      jsonPayload == other.jsonPayload &&
      (binaryPayload == null && other.binaryPayload == null ||
        binaryPayload != null && other.binaryPayload != null && binaryPayload.contentEquals(other.binaryPayload))
  }

  override fun hashCode(): Int {
    var result = typeUrl.hashCode()
    result = 31 * result + (message?.hashCode() ?: 0)
    result = 31 * result + (jsonPayload?.hashCode() ?: 0)
    result = 31 * result + (binaryPayload?.contentHashCode() ?: 0)
    return result
  }

  override fun toString(): String =
    "ErrorDetail(typeUrl='$typeUrl', message=$message, jsonPayload=$jsonPayload)"
}

/**
 * End-of-stream metadata delivered when a server-streaming RPC completes
 * successfully. Error ends surface as [TokulyException] instead.
 */
public data class StreamEnd(val metadata: Map<String, List<String>> = emptyMap())

/**
 * The SDK's error type for every failed RPC.
 *
 * Connect errors are never returned as values: a failed RPC always throws.
 * Nothing the server sent is dropped:
 *
 * - [code] / [message]: Connect error code and message.
 * - [httpStatus]: the HTTP status of the response.
 * - [details]: structured Connect error details (unpacked when the type is known).
 * - [metadata]: response headers/trailers (lowercased names).
 * - [reason]: the machine-readable `x-tokuly-error` header, when present.
 * - [rawBody]: the raw body for non-Connect (e.g. gateway) error payloads.
 */
public class TokulyException(
  message: String,
  public val code: ConnectCode,
  public val httpStatus: Int,
  public val details: List<ErrorDetail> = emptyList(),
  public val metadata: Map<String, List<String>> = emptyMap(),
  public val reason: String? = null,
  public val rawBody: String? = null,
) : RuntimeException(message) {
  override fun toString(): String =
    "TokulyException(code=${code.wireName}, httpStatus=$httpStatus, reason=$reason, message=$message)"
}

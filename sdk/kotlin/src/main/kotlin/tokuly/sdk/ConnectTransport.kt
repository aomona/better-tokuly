package tokuly.sdk

import com.google.protobuf.Any as ProtoAny
import com.google.protobuf.DynamicMessage
import com.google.protobuf.Message
import com.google.protobuf.StringValue
import com.google.gson.JsonObject
import com.google.gson.JsonParser
import java.io.DataInputStream
import java.io.EOFException
import java.io.InputStream
import java.net.URI
import java.net.http.HttpClient
import java.net.http.HttpRequest
import java.net.http.HttpResponse
import java.time.Duration
import java.util.concurrent.CompletableFuture
import kotlin.coroutines.resume
import kotlin.coroutines.resumeWithException
import kotlinx.coroutines.CancellationException
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.channels.awaitClose
import kotlinx.coroutines.flow.Flow
import kotlinx.coroutines.flow.callbackFlow
import kotlinx.coroutines.launch
import kotlinx.coroutines.suspendCancellableCoroutine

/** Suspends until [CompletableFuture] completes; cancels the future if the coroutine is cancelled. */
private suspend fun <T> CompletableFuture<T>.await(): T =
  suspendCancellableCoroutine { cont ->
    whenComplete { value, error ->
      if (error != null) cont.resumeWithException(error.unwrapCompletion())
      else cont.resume(value)
    }
    cont.invokeOnCancellation { cancel(true) }
  }

private fun Throwable.unwrapCompletion(): Throwable {
  var current: Throwable = this
  while (current is java.util.concurrent.CompletionException && current.cause != null) {
    current = current.cause!!
  }
  return current
}

/** Metadata passed to the end of a successful server-streaming call. */
private data class EndFrame(
  val metadata: Map<String, List<String>>,
  val code: ConnectCode?,
  val message: String?,
  val details: List<ErrorDetail>,
)

/**
 * Connect-protocol transport over `java.net.http.HttpClient`.
 *
 * - Unary RPCs use `POST {baseUrl}/{service}/{method}` with `application/proto`
 *   (default) or `application/json` (protoJSON) bodies.
 * - Server-streaming RPCs use the Connect streaming envelopes
 *   (`application/connect+proto` / `application/connect+json`) decoded
 *   incrementally: messages are emitted as they arrive, never buffered whole.
 *
 * Every request carries `Connect-Protocol-Version: 1` and, when a token is
 * configured, `Authorization: Bearer <token>`.
 */
public class ConnectTransport internal constructor(
  private val baseUrl: String,
  private val tokenProvider: TokenProvider?,
  private val fixedToken: String?,
  private val timeoutMs: Long?,
  private val binary: Boolean,
  private val clientPlatform: String?,
  private val extraHeaders: Map<String, String>,
  private val http: HttpClient,
) {
  public companion object {
    public const val CONNECT_PROTOCOL_VERSION: String = "1"
    public const val HEADER_PROTOCOL_VERSION: String = "Connect-Protocol-Version"
    public const val HEADER_TOKULY_CLIENT: String = "X-Tokuly-Client"
    public const val HEADER_TOKULY_ERROR: String = "X-Tokuly-Error"

    internal const val UNARY_PROTO: String = "application/proto"
    internal const val UNARY_JSON: String = "application/json"
    internal const val STREAM_PROTO: String = "application/connect+proto"
    internal const val STREAM_JSON: String = "application/connect+json"

    private const val FLAG_COMPRESSED: Int = 0x01
    private const val FLAG_END_STREAM: Int = 0x02

    /** Maximum accepted Connect frame payload (64 MiB); larger frames fail fast instead of OOMing. */
    public const val MAX_FRAME_BYTES: Int = 64 * 1024 * 1024

    @JvmStatic
    public fun create(config: TokulyConfig): ConnectTransport {
      val http = HttpClient.newBuilder()
        .connectTimeout(Duration.ofMillis(config.connectTimeoutMs))
        .followRedirects(HttpClient.Redirect.NEVER)
        .build()
      return ConnectTransport(
        baseUrl = config.normalizedBaseUrl(),
        tokenProvider = config.tokenProvider,
        fixedToken = config.accessToken,
        timeoutMs = config.timeoutMs,
        binary = config.useBinaryFormat,
        clientPlatform = config.clientPlatform,
        extraHeaders = config.extraHeaders.toMap(),
        http = http,
      )
    }
  }

  private suspend fun bearerToken(): String? =
    tokenProvider?.provide() ?: fixedToken?.ifBlank { null }

  private fun baseRequest(path: String, contentType: String, accept: String): HttpRequest.Builder {
    val builder = HttpRequest.newBuilder(URI.create(baseUrl + path))
      .header("Content-Type", contentType)
      .header("Accept", accept)
      .header(HEADER_PROTOCOL_VERSION, CONNECT_PROTOCOL_VERSION)
    if (clientPlatform != null) builder.header(HEADER_TOKULY_CLIENT, clientPlatform)
    for ((name, value) in extraHeaders) {
      try {
        builder.header(name, value)
      } catch (_: IllegalArgumentException) {
        // Skip restricted headers; they cannot be set on HttpClient requests.
      }
    }
    if (timeoutMs != null) builder.timeout(Duration.ofMillis(timeoutMs))
    return builder
  }

  private fun requestBodyBytes(request: Message): Pair<ByteArray, String> =
    if (binary) {
      request.toByteArray() to UNARY_PROTO
    } else {
      ProtoJson.toJson(request).toByteArray(Charsets.UTF_8) to UNARY_JSON
    }

  private fun streamRequestBody(request: Message): ByteArray {
    val (body, _) = requestBodyBytes(request)
    // Server-streaming requests carry the single message as one envelope.
    return ConnectFraming.encodeData(body)
  }

  // ---------------------------------------------------------------- unary --

  /**
   * Performs a unary RPC and returns the typed response.
   *
   * @param onHeaders invoked with the lowercased response headers on success.
   * @throws TokulyException when the server answers with a Connect error or a
   *   non-Connect error payload.
   */
  public suspend fun <Req : Message, Resp : Message> unary(
    path: String,
    request: Req,
    responseDefault: Resp,
    onHeaders: ((Map<String, List<String>>) -> Unit)? = null,
  ): Resp {
    val raw = unaryRaw(path, request)
    return parseUnaryResponse(raw.body, raw.headers, responseDefault, raw.contentType, onHeaders)
  }

  /** Low-level unary call returning raw bytes; throws [TokulyException] on error. */
  public suspend fun unaryRaw(path: String, request: Message): RawResponse {
    val (body, contentType) = requestBodyBytes(request)
    return unaryRawBytes(path, body, contentType, if (binary) UNARY_PROTO else UNARY_JSON)
  }

  /** Low-level unary call with an explicit body; throws [TokulyException] on error. */
  public suspend fun unaryRawBytes(
    path: String,
    body: ByteArray,
    contentType: String,
    accept: String,
  ): RawResponse {
    val builder = baseRequest(path, contentType, accept)
      .POST(HttpRequest.BodyPublishers.ofByteArray(body))
    bearerToken()?.let { builder.header("Authorization", "Bearer $it") }
    val response = http.sendAsync(
      builder.build(),
      HttpResponse.BodyHandlers.ofByteArray(),
    ).await()
    val headers = lowercasedHeaders(response.headers().map())
    val responseBody = response.body()
    if (response.statusCode() != 200) {
      throw errorFromUnaryResponse(response.statusCode(), headers, responseBody, response.headers())
    }
    return RawResponse(responseBody, headers, response.headers().firstValue("Content-Type").orElse(""))
  }

  private fun <Resp : Message> parseUnaryResponse(
    body: ByteArray,
    headers: Map<String, List<String>>,
    responseDefault: Resp,
    responseContentType: String,
    onHeaders: ((Map<String, List<String>>) -> Unit)?,
  ): Resp {
    onHeaders?.invoke(headers)
    return if (binary || looksBinary(responseContentType)) {
      @Suppress("UNCHECKED_CAST")
      responseDefault.parserForType.parseFrom(body) as Resp
    } else {
      ProtoJson.parse(body.toString(Charsets.UTF_8), responseDefault)
    }
  }

  // --------------------------------------------------------------- stream --

  /**
   * Calls a server-streaming RPC, emitting each message as it arrives.
   *
   * Frames are decoded incrementally from the response stream; the SDK never
   * buffers the whole stream before emitting. [onEnd] receives the end-stream
   * metadata on clean completion. A failed end frame throws [TokulyException].
   */
  public fun <Req : Message, Resp : Message> serverStream(
    path: String,
    request: Req,
    responseDefault: Resp,
    onEnd: ((StreamEnd) -> Unit)? = null,
  ): Flow<Resp> = callbackFlow {
    val binaryMode = binary
    val body = streamRequestBody(request)
    val contentType = if (binaryMode) STREAM_PROTO else STREAM_JSON
    val builder = baseRequest(path, contentType, contentType)
      .POST(HttpRequest.BodyPublishers.ofByteArray(body))
    bearerToken()?.let { builder.header("Authorization", "Bearer $it") }

    val responseFuture = http.sendAsync(builder.build(), HttpResponse.BodyHandlers.ofInputStream())
    val response: HttpResponse<InputStream>
    try {
      response = responseFuture.await()
    } catch (e: CancellationException) {
      responseFuture.cancel(true)
      throw e
    } catch (e: Exception) {
      close(e)
      return@callbackFlow
    }
    val headers = lowercasedHeaders(response.headers().map())
    val stream = response.body()

    if (response.statusCode() != 200) {
      val raw = try {
        stream.readBytes()
      } catch (_: Exception) {
        ByteArray(0)
      } finally {
        closeQuietly(stream)
      }
      close(errorFromUnaryResponse(response.statusCode(), headers, raw, response.headers()))
      return@callbackFlow
    }

    val reader = launch(Dispatchers.IO) {
      try {
        val input = DataInputStream(stream)
        while (true) {
          val header = ByteArray(5)
          try {
            input.readFully(header)
          } catch (_: EOFException) {
            break
          }
          val flags = header[0].toInt() and 0xFF
          val length = ((header[1].toInt() and 0xFF) shl 24) or
            ((header[2].toInt() and 0xFF) shl 16) or
            ((header[3].toInt() and 0xFF) shl 8) or
            (header[4].toInt() and 0xFF)
          require(length >= 0) { "negative Connect frame length: $length" }
          if (length > MAX_FRAME_BYTES) {
            close(
              TokulyException(
                "Connect frame too large: $length bytes",
                ConnectCode.RESOURCE_EXHAUSTED, response.statusCode(),
              ),
            )
            return@launch
          }
          val payload = ByteArray(length)
          input.readFully(payload)
          when {
            flags and FLAG_END_STREAM != 0 -> {
              val end = parseEndFrame(payload, binaryMode)
              if (end.code != null) {
                close(
                  TokulyException(
                    message = end.message ?: end.code.wireName,
                    code = end.code,
                    httpStatus = response.statusCode(),
                    details = end.details,
                    metadata = mergeHeaders(headers, end.metadata),
                    reason = firstHeader(mergeHeaders(headers, end.metadata), HEADER_TOKULY_ERROR),
                  ),
                )
              } else {
                onEnd?.invoke(StreamEnd(mergeHeaders(headers, end.metadata)))
                close()
              }
              return@launch
            }
            flags and FLAG_COMPRESSED != 0 ->
              throw TokulyException(
                "compressed Connect frames are not supported",
                ConnectCode.UNIMPLEMENTED, response.statusCode(),
              )
            else -> {
              val message = parseDataFrame(payload, binaryMode, responseDefault)
              trySend(message)
            }
          }
        }
        // The server closed the stream without an explicit end frame.
        onEnd?.invoke(StreamEnd(headers))
        close()
      } catch (e: CancellationException) {
        throw e
      } catch (e: Exception) {
        close(e)
      } finally {
        closeQuietly(stream)
      }
    }
    awaitClose {
      reader.cancel()
      responseFuture.cancel(true)
      closeQuietly(stream)
    }
  }

  /** Low-level server-streaming call returning raw data-frame payloads. */
  public fun streamRaw(
    path: String,
    body: ByteArray,
    contentType: String,
    accept: String,
  ): Flow<ByteArray> = callbackFlow {
    // Server-streaming requests carry the single message as one envelope.
    val framed = ConnectFraming.encodeData(body)
    val builder = baseRequest(path, contentType, accept)
      .POST(HttpRequest.BodyPublishers.ofByteArray(framed))
    // callbackFlow's block is suspend, so the token provider can be called directly.
    bearerToken()?.let { builder.header("Authorization", "Bearer $it") }
    val responseFuture = http.sendAsync(builder.build(), HttpResponse.BodyHandlers.ofInputStream())
    val response: HttpResponse<InputStream>
    try {
      response = responseFuture.await()
    } catch (e: Exception) {
      close(e)
      return@callbackFlow
    }
    val stream = response.body()
    if (response.statusCode() != 200) {
      val raw = try {
        stream.readBytes()
      } catch (_: Exception) {
        ByteArray(0)
      } finally {
        closeQuietly(stream)
      }
      close(
        errorFromUnaryResponse(
          response.statusCode(),
          lowercasedHeaders(response.headers().map()),
          raw, response.headers(),
        ),
      )
      return@callbackFlow
    }
    val binaryMode = accept.contains("proto", ignoreCase = true)
    val reader = launch(Dispatchers.IO) {
      try {
        val input = DataInputStream(stream)
        while (true) {
          val header = ByteArray(5)
          try {
            input.readFully(header)
          } catch (_: EOFException) {
            break
          }
          val flags = header[0].toInt() and 0xFF
          val length = ((header[1].toInt() and 0xFF) shl 24) or
            ((header[2].toInt() and 0xFF) shl 16) or
            ((header[3].toInt() and 0xFF) shl 8) or
            (header[4].toInt() and 0xFF)
          require(length >= 0) { "negative Connect frame length: $length" }
          if (length > MAX_FRAME_BYTES) {
            close(
              TokulyException(
                "Connect frame too large: $length bytes",
                ConnectCode.RESOURCE_EXHAUSTED, response.statusCode(),
              ),
            )
            return@launch
          }
          val payload = ByteArray(length)
          input.readFully(payload)
          if (flags and FLAG_END_STREAM != 0) {
            val end = parseEndFrame(payload, binaryMode)
            if (end.code != null) {
              close(TokulyException(end.message ?: end.code.wireName, end.code, response.statusCode()))
            } else {
              close()
            }
            return@launch
          }
          trySend(payload)
        }
        close()
      } catch (e: CancellationException) {
        throw e
      } catch (e: Exception) {
        close(e)
      } finally {
        closeQuietly(stream)
      }
    }
    awaitClose {
      reader.cancel()
      responseFuture.cancel(true)
      closeQuietly(stream)
    }
  }

  /** Releases the underlying HTTP client resources (no-op on JDK 17; kept for API stability). */
  public fun close() {
    // java.net.http.HttpClient uses daemon threads and needs no shutdown before JDK 21.
  }

  // ----------------------------------------------------------------- wire --

  private fun <Resp : Message> parseDataFrame(
    payload: ByteArray,
    binaryMode: Boolean,
    responseDefault: Resp,
  ): Resp {
    return if (binaryMode) {
      @Suppress("UNCHECKED_CAST")
      responseDefault.parserForType.parseFrom(payload) as Resp
    } else {
      ProtoJson.parse(payload.toString(Charsets.UTF_8), responseDefault)
    }
  }

  /** Raw successful unary response. */
  public data class RawResponse(
    val body: ByteArray,
    val headers: Map<String, List<String>>,
    val contentType: String,
  )

  private fun looksBinary(contentType: String): Boolean =
    contentType.contains("proto", ignoreCase = true) &&
      !contentType.contains("json", ignoreCase = true)

  private fun lowercasedHeaders(map: Map<String, List<String>>): Map<String, List<String>> {
    val out = LinkedHashMap<String, List<String>>(map.size)
    for ((name, values) in map) out[name.lowercase()] = values.toList()
    return out
  }

  private fun mergeHeaders(
    first: Map<String, List<String>>,
    second: Map<String, List<String>>,
  ): Map<String, List<String>> {
    if (second.isEmpty()) return first
    val out = LinkedHashMap<String, List<String>>(first)
    for ((name, values) in second) {
      out[name.lowercase()] = (out[name.lowercase()] ?: emptyList()) + values
    }
    return out
  }

  private fun firstHeader(headers: Map<String, List<String>>, name: String): String? =
    headers[name.lowercase()]?.firstOrNull()

  private fun errorFromUnaryResponse(
    status: Int,
    headers: Map<String, List<String>>,
    body: ByteArray,
    rawHeaders: java.net.http.HttpHeaders,
  ): TokulyException {
    val contentType = rawHeaders.firstValue("Content-Type").orElse("")
    val reason = firstHeader(headers, HEADER_TOKULY_ERROR)
    if (contentType.contains("json", ignoreCase = true) && body.isNotEmpty()) {
      val parsed = parseJsonError(body.toString(Charsets.UTF_8))
      if (parsed != null) {
        return TokulyException(
          message = parsed.message.ifBlank { parsed.code.wireName },
          code = parsed.code,
          httpStatus = status,
          details = parsed.details,
          metadata = headers,
          reason = reason,
        )
      }
    }
    val rawBody = body.toString(Charsets.UTF_8).ifBlank { null }
    return TokulyException(
      message = rawBody ?: "HTTP $status",
      code = ConnectCode.fromHttpStatus(status),
      httpStatus = status,
      metadata = headers,
      reason = reason,
      rawBody = rawBody,
    )
  }

  private data class ParsedJsonError(
    val code: ConnectCode,
    val message: String,
    val details: List<ErrorDetail>,
  )

  private fun parseJsonError(json: String): ParsedJsonError? {
    val root = try {
      JsonParser.parseString(json)
    } catch (_: Exception) {
      return null
    }
    if (!root.isJsonObject) return null
    val obj = root.asJsonObject
    if (!obj.has("code") || !obj.has("message")) return null
    val code = ConnectCode.fromWireName(obj.get("code")?.asString)
    val message = obj.get("message")?.asString ?: code.wireName
    val details = mutableListOf<ErrorDetail>()
    val detailsJson = obj.get("details")
    if (detailsJson != null && detailsJson.isJsonArray) {
      for (entry in detailsJson.asJsonArray) {
        if (!entry.isJsonObject) continue
        details += jsonDetailToErrorDetail(entry.asJsonObject)
      }
    }
    return ParsedJsonError(code, message, details)
  }

  /**
   * Parses one Connect JSON `Any` detail.
   *
   * Canonical Connect JSON encodes the value as base64 binary with an optional
   * protoJSON `debug` member; older/shorthand payloads may carry the protoJSON
   * value inline (e.g. a bare string for wrapper types).
   */
  private fun jsonDetailToErrorDetail(detail: JsonObject): ErrorDetail {
    val type = detail.get("type")?.asString ?: return ErrorDetail("")
    val shortName = type.substringAfterLast("/")
    val value = detail.get("value")
    val debug = detail.get("debug")?.toString()
    if (value != null && value.isJsonPrimitive && value.asJsonPrimitive.isString) {
      val text = value.asString
      val bytes = tryBase64(text)
      if (bytes != null) {
        val message = tryUnpackAny(shortName, bytes)
        if (message != null) {
          return ErrorDetail(shortName, message, jsonPayload = debug, binaryPayload = bytes)
        }
        if (shortName == "google.protobuf.StringValue") {
          // Not binary: an inline protoJSON string.
          return ErrorDetail(shortName, StringValue.of(text), jsonPayload = detail.toString())
        }
        return ErrorDetail(shortName, jsonPayload = debug, binaryPayload = bytes)
      }
      if (shortName == "google.protobuf.StringValue") {
        return ErrorDetail(shortName, StringValue.of(text), jsonPayload = detail.toString())
      }
      return ErrorDetail(shortName, jsonPayload = detail.toString())
    }
    return ErrorDetail(shortName, jsonPayload = detail.toString())
  }

  private fun tryBase64(text: String): ByteArray? {
    // Reference servers may omit base64 padding; only length % 4 == 1 is undecodable.
    if (text.isEmpty() || text.length % 4 == 1) return null
    return try {
      java.util.Base64.getDecoder().decode(text)
    } catch (_: IllegalArgumentException) {
      null
    }
  }

  private fun tryUnpackAny(typeShort: String, bytes: ByteArray): Message? {
    val url = if (typeShort.contains("/")) typeShort else "type.googleapis.com/$typeShort"
    val descriptor = try {
      ProtoJson.typeRegistry().getDescriptorForTypeUrl(url)
    } catch (_: Exception) {
      null
    } ?: return null
    return try {
      if (descriptor.fullName == "google.protobuf.StringValue") StringValue.parseFrom(bytes)
      else DynamicMessage.parseFrom(descriptor, bytes)
    } catch (_: Exception) {
      null
    }
  }

  private fun parseEndFrame(payload: ByteArray, binaryMode: Boolean): EndFrame {
    if (payload.isEmpty()) return EndFrame(emptyMap(), null, null, emptyList())
    return if (binaryMode) parseBinaryEndFrame(payload) else parseJsonEndFrame(payload)
  }

  private fun parseJsonEndFrame(payload: ByteArray): EndFrame {
    val root = try {
      JsonParser.parseString(payload.toString(Charsets.UTF_8))
    } catch (e: Exception) {
      throw TokulyException(
        "malformed Connect end-stream frame: ${e.message}",
        ConnectCode.UNKNOWN, 200,
      )
    }
    if (!root.isJsonObject) return EndFrame(emptyMap(), null, null, emptyList())
    val obj = root.asJsonObject
    val metadata = mutableMapOf<String, MutableList<String>>()
    val metadataJson = obj.get("metadata")
    if (metadataJson != null && metadataJson.isJsonObject) {
      for ((name, values) in metadataJson.asJsonObject.entrySet()) {
        val list = metadata.getOrPut(name.lowercase()) { mutableListOf() }
        if (values.isJsonArray) {
          for (v in values.asJsonArray) list += if (v.isJsonPrimitive) v.asString else v.toString()
        } else if (values.isJsonPrimitive) {
          list += values.asString
        } else {
          list += values.toString()
        }
      }
    }
    val errorJson = obj.get("error")
    if (errorJson == null || errorJson.isJsonNull) {
      return EndFrame(metadata, null, null, emptyList())
    }
    if (!errorJson.isJsonObject) {
      return EndFrame(metadata, ConnectCode.UNKNOWN, errorJson.toString(), emptyList())
    }
    val errorObj = errorJson.asJsonObject
    val code = ConnectCode.fromWireName(errorObj.get("code")?.asString)
    val message = errorObj.get("message")?.asString ?: code.wireName
    val details = mutableListOf<ErrorDetail>()
    val detailsJson = errorObj.get("details")
    if (detailsJson != null && detailsJson.isJsonArray) {
      for (entry in detailsJson.asJsonArray) {
        if (!entry.isJsonObject) continue
        details += jsonDetailToErrorDetail(entry.asJsonObject)
      }
    }
    return EndFrame(metadata, code, message, details)
  }

  // --------------------------------------------- binary end-stream frame --

  private fun parseBinaryEndFrame(payload: ByteArray): EndFrame {
    // The Connect reference implementation always JSON-encodes the end-stream
    // frame, even on binary (`application/connect+proto`) streams. Accept that
    // shape first; keep binary EndStreamResponse parsing as a fallback for
    // servers that serialize it as protobuf.
    if (payload.isEmpty()) return EndFrame(emptyMap(), null, null, emptyList())
    val text = payload.toString(Charsets.UTF_8)
    if (text.trimStart().startsWith("{")) {
      return parseJsonEndFrame(payload)
    }
    val parsed = try {
      ConnectFraming.parseEndPayload(payload)
    } catch (e: Exception) {
      throw TokulyException(
        "malformed Connect binary end-stream frame: ${e.message}",
        ConnectCode.UNKNOWN, 200,
      )
    }
    val codeNumber = parsed.codeNumber ?: return EndFrame(parsed.metadata, null, null, emptyList())
    val code = ConnectCode.fromNumber(codeNumber)
    val details = parsed.details.map { anyToErrorDetail(it) }
    return EndFrame(parsed.metadata, code, parsed.message, details)
  }

  private fun anyToErrorDetail(any: ProtoAny): ErrorDetail {
    val typeUrl = if (any.typeUrl.contains("/")) any.typeUrl else "type.googleapis.com/${any.typeUrl}"
    val shortName = typeUrl.substringAfterLast("/")
    return try {
      val descriptor = ProtoJson.typeRegistry().getDescriptorForTypeUrl(typeUrl)
      if (descriptor != null && shortName == "google.protobuf.StringValue") {
        ErrorDetail(typeUrl = shortName, message = any.unpack(StringValue::class.java))
      } else if (descriptor != null) {
        val unpacked = DynamicMessage.parseFrom(descriptor, any.value)
        ErrorDetail(typeUrl = shortName, message = unpacked, binaryPayload = any.value.toByteArray())
      } else {
        ErrorDetail(typeUrl = shortName, binaryPayload = any.value.toByteArray())
      }
    } catch (_: Exception) {
      ErrorDetail(typeUrl = shortName, binaryPayload = any.value.toByteArray())
    }
  }

  private fun closeQuietly(stream: InputStream) {
    try {
      stream.close()
    } catch (_: Exception) {
    }
  }
}

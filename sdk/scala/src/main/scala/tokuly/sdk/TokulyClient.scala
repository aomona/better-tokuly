package tokuly.sdk

import com.google.protobuf.DynamicMessage
import tokuly.sdk.generated.TokulyServiceAccessors

import java.io.InputStream
import java.net.http.HttpResponse
import scala.concurrent.{ExecutionContext, Future}

/** Idiomatic entry point for the Tokuly API.
  *
  * {{{
  * val client = TokulyClient(TokulyConfig(baseUrl = "https://api.tokuly.example", token = sys.env("TOKULY_ACCESS_TOKEN")))
  *
  * // Generated per-service client (the full generated API surface):
  * val caps = client.auth.getAuthCapabilitiesJson("{}")
  *
  * // Generic low-level client for any service by name:
  * val raw = client.service("tokuly.identity.v1.AuthService").call("CheckHandle", """{"handle":"alice"}""")
  *
  * // Dynamic protobuf messages (schema-validated against the embedded descriptors):
  * val res: DynamicMessage = client.auth.checkHandleJson("""{"handle":"alice"}""")
  * }}}
  *
  * Unary RPCs offer blocking and `Future`-based variants; server-streaming
  * RPCs return [[TokulyStream]], which decodes Connect frames incrementally.
  * Failures surface as [[TokulyApiException]] (server/connect errors, with
  * status, code, message, details, metadata and `x-tokuly-error` preserved) or
  * [[TokulyTransportException]] (local I/O, protocol, or validation errors).
  */
final class TokulyClient(val config: TokulyConfig) extends TokulyServiceAccessors {
  private[sdk] val transport = new ConnectTransport(config)
  private implicit val ec: ExecutionContext = ExecutionContext.global

  override protected def peer: TokulyClient = this

  /** Generic client for any service by fully-qualified name. */
  def service(serviceName: String): ServiceClient = new ServiceClient(this, serviceName)

  // ------------------------------------------------------------------
  // Unary, protoJSON (String) API
  // ------------------------------------------------------------------

  /** Calls a unary RPC with a protoJSON request document; returns protoJSON. */
  def callJson(serviceName: String, method: String, requestJson: String): String =
    service(serviceName).call(method, requestJson)

  /** Async variant of [[callJson]]. */
  def callJsonAsync(serviceName: String, method: String, requestJson: String): Future[String] =
    service(serviceName).callAsync(method, requestJson)

  // ------------------------------------------------------------------
  // Unary, DynamicMessage API
  // ------------------------------------------------------------------

  /** Calls a unary RPC with a validated [[DynamicMessage]]; returns the response message. */
  def callMessage(serviceName: String, method: String, request: DynamicMessage): DynamicMessage =
    service(serviceName).callMessage(method, request)

  /** Async variant of [[callMessage]]. */
  def callMessageAsync(
      serviceName: String,
      method: String,
      request: DynamicMessage
  ): Future[DynamicMessage] =
    service(serviceName).callMessageAsync(method, request)

  // ------------------------------------------------------------------
  // Server streaming API
  // ------------------------------------------------------------------

  /** Calls a server-streaming RPC; messages decode incrementally. */
  def streamMessage(
      serviceName: String,
      method: String,
      request: DynamicMessage
  ): TokulyStream[DynamicMessage] =
    service(serviceName).streamMessage(method, request)

  /** protoJSON variant of [[streamMessage]]; each element is one JSON document. */
  def streamJson(serviceName: String, method: String, requestJson: String): TokulyStream[String] =
    service(serviceName).stream(method, requestJson)

  /** Async variant of [[streamMessage]] (completes with response headers). */
  def streamMessageAsync(
      serviceName: String,
      method: String,
      request: DynamicMessage
  ): Future[TokulyStream[DynamicMessage]] =
    service(serviceName).streamMessageAsync(method, request)
}

object TokulyClient {
  def apply(config: TokulyConfig): TokulyClient = new TokulyClient(config)
}

/** Untyped-but-schema-validated client for one service.
  *
  * The generated per-service clients (see `tokuly.sdk.generated`) delegate to
  * this class, so every RPC is reachable both through the generated API and
  * through this low-level escape hatch without hand-written method-name
  * strings in user code.
  */
final class ServiceClient(val client: TokulyClient, val serviceName: String) {
  import client.config

  private def lookup(method: String) = MethodRef.resolve(serviceName, method)

  /** Calls a unary RPC; request and response are protoJSON documents. */
  def call(method: String, requestJson: String): String = {
    val ref = lookup(method).requireUnary()
    val request = ProtoJson.parse(requestJson, ref.requestDescriptor)
    ProtoJson.print(doCallMessage(ref, request, binary = config.useBinaryFormat))
  }

  /** Async variant of [[call]]. */
  def callAsync(method: String, requestJson: String)(implicit ec: ExecutionContext): Future[String] = {
    val ref = lookup(method).requireUnary()
    val request = ProtoJson.parse(requestJson, ref.requestDescriptor)
    doCallMessageAsync(ref, request, binary = config.useBinaryFormat).map(ProtoJson.print)
  }

  /** Calls a unary RPC with dynamic protobuf messages. */
  def callMessage(method: String, request: DynamicMessage): DynamicMessage = {
    val ref = lookup(method).requireUnary()
    ref.checkRequest(request)
    doCallMessage(ref, request, binary = config.useBinaryFormat)
  }

  /** Async variant of [[callMessage]]. */
  def callMessageAsync(method: String, request: DynamicMessage)(implicit
      ec: ExecutionContext
  ): Future[DynamicMessage] = {
    val ref = lookup(method).requireUnary()
    ref.checkRequest(request)
    doCallMessageAsync(ref, request, binary = config.useBinaryFormat)
  }

  /** Calls a server-streaming RPC; each element is one protoJSON document. */
  def stream(method: String, requestJson: String): TokulyStream[String] = {
    val ref = lookup(method).requireStreaming()
    val request = ProtoJson.parse(requestJson, ref.requestDescriptor)
    val response = openStream(ref, request, binary = config.useBinaryFormat)
    TokulyStream.jsonFromHttpResponse(response, client.transport, ref.responseDescriptor)
  }

  /** Calls a server-streaming RPC with dynamic protobuf messages. */
  def streamMessage(method: String, request: DynamicMessage): TokulyStream[DynamicMessage] = {
    val ref = lookup(method).requireStreaming()
    ref.checkRequest(request)
    TokulyStream.fromHttpResponse(
      openStream(ref, request, binary = config.useBinaryFormat),
      client.transport,
      ref.responseDescriptor
    )
  }

  /** Async variant of [[streamMessage]] (completes with response headers). */
  def streamMessageAsync(method: String, request: DynamicMessage)(implicit
      ec: ExecutionContext
  ): Future[TokulyStream[DynamicMessage]] = {
    val ref = lookup(method).requireStreaming()
    ref.checkRequest(request)
    openStreamAsync(ref, request, binary = config.useBinaryFormat).map { response =>
      TokulyStream.fromHttpResponse(response, client.transport, ref.responseDescriptor)
    }
  }

  // -- internals -----------------------------------------------------

  private def encode(request: DynamicMessage, binary: Boolean): (Array[Byte], String) =
    if (binary) (ProtoJson.toBytes(request), "application/proto")
    else (ConnectFrames.utf8Bytes(ProtoJson.print(request)), "application/json")

  private def decode(raw: RawResponse, ref: MethodRef, binary: Boolean): DynamicMessage = {
    val transport = client.transport
    if (raw.status >= 400)
      throw ConnectErrors.fromUnaryFailure(
        raw.status,
        raw.headers,
        raw.body,
        transport.contentTypeIs(raw.headers, "json")
      )
    if (binary) ProtoJson.fromBytes(raw.body, ref.responseDescriptor)
    else ProtoJson.parse(ConnectFrames.utf8(raw.body), ref.responseDescriptor)
  }

  private def doCallMessage(ref: MethodRef, request: DynamicMessage, binary: Boolean): DynamicMessage = {
    val (bytes, contentType) = encode(request, binary)
    decode(client.transport.post(ref.path, bytes, contentType), ref, binary)
  }

  private def doCallMessageAsync(
      ref: MethodRef,
      request: DynamicMessage,
      binary: Boolean
  )(implicit ec: ExecutionContext): Future[DynamicMessage] = {
    val (bytes, contentType) = encode(request, binary)
    client.transport.postAsync(ref.path, bytes, contentType).map(raw => decode(raw, ref, binary))
  }

  private def streamEnvelope(request: DynamicMessage, binary: Boolean): (Array[Byte], String) = {
    val (bytes, inner) = encode(request, binary)
    val out = new java.io.ByteArrayOutputStream()
    out.write(ConnectFrames.dataFrame(bytes))
    out.write(ConnectFrames.endFrame(if (binary) Array.emptyByteArray else ConnectFrames.utf8Bytes("{}")))
    if (binary) (out.toByteArray, "application/connect+proto")
    else (out.toByteArray, "application/connect+json")
  }

  private def openStream(
      ref: MethodRef,
      request: DynamicMessage,
      binary: Boolean
  ): HttpResponse[InputStream] = {
    val (bytes, contentType) = streamEnvelope(request, binary)
    client.transport.postStream(ref.path, bytes, contentType)
  }

  private def openStreamAsync(
      ref: MethodRef,
      request: DynamicMessage,
      binary: Boolean
  ): Future[HttpResponse[InputStream]] = {
    val (bytes, contentType) = streamEnvelope(request, binary)
    client.transport.postStreamAsync(ref.path, bytes, contentType)
  }
}

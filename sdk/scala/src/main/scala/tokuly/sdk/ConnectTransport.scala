package tokuly.sdk

import java.io.InputStream
import java.net.URI
import java.net.http.{HttpClient, HttpRequest, HttpResponse}
import java.time.Duration
import java.util.concurrent.CompletableFuture
import scala.concurrent.{ExecutionContext, Future}
import scala.jdk.CollectionConverters._
import scala.jdk.FutureConverters._

/** Raw HTTP response: status, headers (lower-cased names), and body bytes. */
final case class RawResponse(
    status: Int,
    headers: Map[String, List[String]],
    body: Array[Byte]
)

/** Connect RPC transport over `java.net.http.HttpClient`.
  *
  * Implements the Connect unary protocol (`POST {baseUrl}/{service}/{method}`)
  * and the Connect streaming protocol (enveloped request/response streams).
  * Server-streaming responses are decoded incrementally: frames are read from
  * the socket as the caller advances the iterator, never buffered wholesale.
  */
final class ConnectTransport(val config: TokulyConfig) {
  private val http: HttpClient = HttpClient
    .newBuilder()
    .connectTimeout(Duration.ofSeconds(10))
    .followRedirects(HttpClient.Redirect.NEVER)
    .build()

  private implicit val ec: ExecutionContext = ExecutionContext.global

  /** Sends a unary request and blocks until the full response arrives. */
  def post(path: String, body: Array[Byte], contentType: String): RawResponse = {
    val request = newRequest(path, body, contentType, contentType)
    val response =
      try http.send(request, HttpResponse.BodyHandlers.ofByteArray())
      catch {
        case e: java.io.IOException =>
          throw new TokulyTransportException(s"request to $path failed: ${e.getMessage}", e)
        case e: InterruptedException =>
          Thread.currentThread().interrupt()
          throw new TokulyTransportException(s"request to $path was interrupted", e)
      }
    toRaw(response)
  }

  /** Sends a unary request asynchronously. */
  def postAsync(path: String, body: Array[Byte], contentType: String): Future[RawResponse] = {
    val request = newRequest(path, body, contentType, contentType)
    requestToFuture(http.sendAsync(request, HttpResponse.BodyHandlers.ofByteArray()), path).map(toRaw)
  }

  /** Sends a streaming request; blocks only until response headers arrive. */
  def postStream(path: String, body: Array[Byte], contentType: String): HttpResponse[InputStream] = {
    val request = newRequest(path, body, contentType, contentType)
    try http.send(request, HttpResponse.BodyHandlers.ofInputStream())
    catch {
      case e: java.io.IOException =>
        throw new TokulyTransportException(s"stream request to $path failed: ${e.getMessage}", e)
      case e: InterruptedException =>
        Thread.currentThread().interrupt()
        throw new TokulyTransportException(s"stream request to $path was interrupted", e)
    }
  }

  /** Sends a streaming request asynchronously; completes with response headers. */
  def postStreamAsync(
      path: String,
      body: Array[Byte],
      contentType: String
  ): Future[HttpResponse[InputStream]] = {
    val request = newRequest(path, body, contentType, contentType)
    requestToFuture(http.sendAsync(request, HttpResponse.BodyHandlers.ofInputStream()), path)
  }

  private def newRequest(
      path: String,
      body: Array[Byte],
      contentType: String,
      accept: String
  ): HttpRequest = {
    val builder = HttpRequest
      .newBuilder(URI.create(config.normalizedBaseUrl + path))
      .timeout(config.timeout)
      .header("Content-Type", contentType)
      .header("Accept", accept)
      .header("Connect-Protocol-Version", "1")
    config.token.token().foreach(t => builder.header("Authorization", s"Bearer $t"))
    config.clientPlatform.foreach(p => builder.header("X-Tokuly-Client", p))
    config.extraHeaders.foreach { case (name, value) => builder.header(name, value) }
    builder.POST(HttpRequest.BodyPublishers.ofByteArray(body)).build()
  }

  private def requestToFuture[T](
      future: CompletableFuture[HttpResponse[T]],
      path: String
  ): Future[HttpResponse[T]] =
    future.asScala.recoverWith {
      case e: java.io.IOException =>
        Future.failed(new TokulyTransportException(s"request to $path failed: ${e.getMessage}", e))
      case e: InterruptedException =>
        Thread.currentThread().interrupt()
        Future.failed(new TokulyTransportException(s"request to $path was interrupted", e))
    }

  private def toRaw(response: HttpResponse[Array[Byte]]): RawResponse =
    RawResponse(response.statusCode(), lowerHeaders(response), response.body())

  /** Header map with lower-cased names and the status pseudo-entry removed. */
  def lowerHeaders[T](response: HttpResponse[T]): Map[String, List[String]] =
    response
      .headers()
      .map()
      .asScala
      .collect { case (name, values) if name != null && !name.startsWith(":") => name.toLowerCase -> values.asScala.toList }
      .toMap

  /** Header value of the first match (case-insensitive name). */
  def headerValue(headers: Map[String, List[String]], name: String): Option[String] =
    headers.get(name.toLowerCase).flatMap(_.headOption)

  /** True when the response `Content-Type` carries the given marker. */
  def contentTypeIs(headers: Map[String, List[String]], marker: String): Boolean =
    headerValue(headers, "content-type").exists(_.toLowerCase.contains(marker.toLowerCase))
}

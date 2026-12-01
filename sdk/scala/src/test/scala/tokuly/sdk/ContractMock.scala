package tokuly.sdk

import com.google.gson.{JsonObject, JsonParser}
import com.sun.net.httpserver.{HttpExchange, HttpServer}
import tokuly.sdk.generated.ServiceCatalog

import java.net.InetSocketAddress
import java.util.concurrent.Executors
import scala.collection.mutable.ListBuffer
import scala.io.Source
import scala.jdk.CollectionConverters._

/** One HTTP request captured by [[ContractMock]], with lower-cased header names. */
final case class RecordedRequest(
    path: String,
    method: String,
    headers: Map[String, List[String]],
    body: Array[Byte]
) {
  def header(name: String): Option[String] =
    headers.get(name.toLowerCase).flatMap(_.headOption)
  def bodyUtf8: String = new String(body, java.nio.charset.StandardCharsets.UTF_8)
}

/** In-process mock speaking real Connect framing for the contract vectors.
  *
  * Each entry of `contract/cases.json` becomes a `POST {path}` handler. The
  * mock records every request (method, path, headers, raw body) and answers
  * with the cased status/headers/body — bilingual: when the request arrives
  * as protobuf (`application/proto` / `application/connect+proto`) the
  * response is encoded as binary frames, otherwise as protoJSON.
  */
final class ContractMock(casesResource: String = "/contract/cases.json") {
  private val casesDoc: JsonObject = {
    val stream = getClass.getResourceAsStream(casesResource)
    require(stream != null, s"missing test resource $casesResource")
    val text = try Source.fromInputStream(stream, "UTF-8").mkString finally stream.close()
    JsonParser.parseString(text).getAsJsonObject
  }

  val cases: Vector[ContractCase] =
    casesDoc.getAsJsonArray("cases").asScala.toVector.map { el =>
      val c = el.getAsJsonObject
      val req = c.getAsJsonObject("request")
      val resp = c.getAsJsonObject("response")
      ContractCase(
        id = c.get("id").getAsString,
        path = req.get("path").getAsString,
        service = req.get("service").getAsString,
        method = req.get("method").getAsString,
        requestBody = compact(req.get("body")),
        requestContentType = optional(req.get("contentType"), ""),
        responseStatus = resp.get("status").getAsInt,
        responseHeaders = headersOf(resp.get("headers")),
        responseBody = if (resp.has("body")) Some(compact(resp.get("body"))) else None,
        responseBodyText = optional(resp.get("bodyText"), null),
        stream = if (resp.has("stream")) Some(resp.getAsJsonObject("stream")) else None,
        requiredRequestHeaders = headersOf(c.getAsJsonObject("expect").get("requiredRequestHeaders")),
        expectKind = c.getAsJsonObject("expect").get("kind").getAsString,
        expect = c.getAsJsonObject("expect")
      )
    }

  val recorded: ListBuffer[RecordedRequest] = ListBuffer.empty

  private var server: HttpServer = _

  def start(): String = {
    server = HttpServer.create(new InetSocketAddress("127.0.0.1", 0), 0)
    server.createContext("/", (exchange: HttpExchange) => handle(exchange))
    server.setExecutor(Executors.newCachedThreadPool())
    server.start()
    s"http://127.0.0.1:${server.getAddress.getPort}"
  }

  def stop(): Unit = if (server != null) server.stop(0)

  def requestsFor(path: String): Vector[RecordedRequest] =
    recorded.filter(_.path == path).toVector

  private def handle(exchange: HttpExchange): Unit = {
    try {
      val path = exchange.getRequestURI.getPath
      val body = readAll(exchange.getRequestBody)
      val headers = exchange.getRequestHeaders.asScala.toMap.map {
        case (k, v) => k.toLowerCase -> v.asScala.toList
      }
      recorded.synchronized(recorded += RecordedRequest(path, exchange.getRequestMethod, headers, body))
      cases.find(_.path == path) match {
        case None =>
          respond(exchange, 404, Map("content-type" -> "application/json"),
            ConnectFrames.utf8Bytes("""{"code":"unimplemented","message":"no such mock case"}"""))
        case Some(c) =>
          val info = ServiceCatalog.method(c.service, c.method).get
          val binary = headers.get("content-type").exists(_.exists(_.contains("proto")))
          c.stream match {
            case Some(stream) => respondStream(exchange, c, info, stream, binary)
            case None =>
              if (c.responseBodyText != null)
                respond(exchange, c.responseStatus, Map("content-type" -> "text/plain") ++ c.responseHeaders,
                  ConnectFrames.utf8Bytes(c.responseBodyText))
              else if (c.responseStatus >= 400) {
                // Connect error envelope: echoed literally, never parsed as the
                // success response message.
                val contentType =
                  c.responseHeaders.getOrElse("content-type", "application/json")
                respond(exchange, c.responseStatus, c.responseHeaders + ("content-type" -> contentType),
                  ConnectFrames.utf8Bytes(c.responseBody.getOrElse("{}")))
              } else if (binary) {
                val payload = ProtoJson.parse(c.responseBody.getOrElse("{}"),
                  TokulyDescriptors.message(info.responseType))
                respond(exchange, c.responseStatus,
                  c.responseHeaders + ("content-type" -> "application/proto"),
                  ProtoJson.toBytes(payload))
              } else {
                // Success JSON is echoed literally so explicit protoJSON defaults
                // in the vectors (e.g. `"mfaRequired": false`) survive verbatim.
                respond(exchange, c.responseStatus,
                  c.responseHeaders + ("content-type" -> "application/json"),
                  ConnectFrames.utf8Bytes(c.responseBody.getOrElse("{}")))
              }
          }
      }
    } catch {
      case e: Exception =>
        e.printStackTrace()
        try respond(exchange, 500, Map.empty, Array.emptyByteArray)
        catch { case _: Exception => () }
    } finally {
      exchange.close()
    }
  }

  private def respondStream(
      exchange: HttpExchange,
      c: ContractCase,
      info: ServiceCatalog.ServiceMethodInfo,
      stream: JsonObject,
      binary: Boolean
  ): Unit = {
    val descriptor = TokulyDescriptors.message(info.responseType)
    val out = new java.io.ByteArrayOutputStream()
    stream.getAsJsonArray("messages").asScala.foreach { el =>
      val bytes =
        if (binary) {
          val message = ProtoJson.parse(el.toString, descriptor)
          ProtoJson.toBytes(message)
        } else {
          // JSON frames carry the literal vector documents verbatim.
          ConnectFrames.utf8Bytes(el.toString)
        }
      out.write(ConnectFrames.dataFrame(bytes))
    }
    val end = stream.getAsJsonObject("end")
    if (end != null && end.has("error")) {
      // JSON end-frame error; proto streams use the same JSON shape here because
      // the contract vectors only exercise JSON error end-frames.
      out.write(ConnectFrames.endFrame(ConnectFrames.utf8Bytes(JsonObjectEndError(end).toString)))
    } else {
      out.write(if (binary) ConnectFrames.emptyEndFrame else ConnectFrames.endFrame(ConnectFrames.utf8Bytes("{}")))
    }
    val contentType =
      if (binary) "application/connect+proto" else "application/connect+json"
    // The negotiated framing wins over the vector's recorded content-type.
    respond(exchange, c.responseStatus, c.responseHeaders + ("content-type" -> contentType), out.toByteArray)
  }

  private def respond(
      exchange: HttpExchange,
      status: Int,
      headers: Map[String, String],
      body: Array[Byte]
  ): Unit = {
    headers.foreach { case (k, v) => exchange.getResponseHeaders.set(k, v) }
    exchange.sendResponseHeaders(status, body.length)
    val out = exchange.getResponseBody
    try out.write(body)
    finally out.close()
  }

  private def readAll(in: java.io.InputStream): Array[Byte] = {
    val out = new java.io.ByteArrayOutputStream()
    val buf = new Array[Byte](8192)
    var n = in.read(buf)
    while (n != -1) {
      out.write(buf, 0, n)
      n = in.read(buf)
    }
    out.toByteArray
  }

  private def compact(el: com.google.gson.JsonElement): String =
    if (el == null || el.isJsonNull) "{}" else el.toString

  private def optional(el: com.google.gson.JsonElement, fallback: String): String =
    if (el == null || el.isJsonNull) fallback else el.getAsString

  private def headersOf(el: com.google.gson.JsonElement): Map[String, String] =
    if (el == null || el.isJsonNull) Map.empty
    else
      el.getAsJsonObject
        .entrySet()
        .asScala
        .toSeq
        .map(entry => entry.getKey.toLowerCase -> entry.getValue.getAsString)
        .toMap
}

final case class ContractCase(
    id: String,
    path: String,
    service: String,
    method: String,
    requestBody: String,
    requestContentType: String,
    responseStatus: Int,
    responseHeaders: Map[String, String],
    responseBody: Option[String],
    responseBodyText: String,
    stream: Option[JsonObject],
    requiredRequestHeaders: Map[String, String],
    expectKind: String,
    expect: JsonObject
)

private object JsonObjectEndError {
  def apply(end: JsonObject): String = {
    val wrapper = new JsonObject()
    wrapper.add("error", end.get("error"))
    wrapper.toString
  }
}

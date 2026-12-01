package tokuly.examples

import com.sun.net.httpserver.{HttpExchange, HttpServer}
import tokuly.sdk.{TokulyApiException, TokulyClient, TokulyConfig}

import java.net.InetSocketAddress
import java.nio.charset.StandardCharsets
import java.util.concurrent.Executors
import scala.concurrent.{Await, ExecutionContext}
import scala.concurrent.duration._

/** Minimal end-to-end example. Runs fully offline against an in-process
  * mock that speaks the Connect protocol, so no Tokuly credentials are needed:
  *
  * {{{
  * sbt "examples/run"
  * }}}
  */
object Quickstart {
  implicit val ec: ExecutionContext = ExecutionContext.global

  def main(args: Array[String]): Unit = {
    val mock = startMock()
    try {
      val client = TokulyClient(
        TokulyConfig(
          baseUrl = mock,
          token = "example-token",
          clientPlatform = Some("scala-example"),
          useBinaryFormat = false // protoJSON: easy to read while learning
        )
      )

      // 1. Unary RPC with a protoJSON document.
      val caps = client.auth.getAuthCapabilitiesJson("{}")
      println(s"capabilities: $caps")

      // 2. Same RPC through the generic low-level client.
      val raw = client
        .service("tokuly.identity.v1.AuthService")
        .call("GetAuthCapabilities", "{}")
      println(s"generic client: $raw")

      // 3. Async variant returning a Future.
      val future = client.auth.checkHandleJsonAsync("""{"handle":"alice"}""")
      println(s"async checkHandle: ${Await.result(future, 10.seconds)}")

      // 4. Server streaming: frames decode incrementally.
      println("streaming friend locations:")
      client.location.watchFriendLocationsJson("{}").foreach { frame =>
        println(s"  frame: $frame")
      }

      // 5. Errors arrive as TokulyApiException with everything preserved.
      try {
        client.service("tokuly.identity.v1.AuthService").call("CheckHandle", """{"handle":"taken"}""")
        println("ERROR: expected a failure")
      } catch {
        case e: TokulyApiException =>
          println(s"expected error: http=${e.httpStatus} code=${e.code} reason=${e.reason.orNull}")
      }
    } finally mockServer.stop(0)
  }

  private var mockServer: HttpServer = _

  /** Tiny Connect mock: fixed answers for the paths used above. */
  private def startMock(): String = {
    mockServer = HttpServer.create(new InetSocketAddress("127.0.0.1", 0), 0)
    mockServer.createContext(
      "/",
      (exchange: HttpExchange) => {
        try {
          exchange.getRequestURI.getPath match {
            case "/tokuly.identity.v1.AuthService/GetAuthCapabilities" =>
              respondJson(exchange, 200, Map.empty, """{"capabilities":{"passkeysAvailable":true}}""")
            case "/tokuly.identity.v1.AuthService/CheckHandle" =>
              val body = new String(exchange.getRequestBody.readAllBytes(), StandardCharsets.UTF_8)
              if (body.contains("taken"))
                respondJson(exchange, 409, Map("x-tokuly-error" -> "HANDLE_TAKEN"),
                  """{"code":"already_exists","message":"handle taken"}""")
              else
                respondJson(exchange, 200, Map.empty, """{"available":true,"normalized":"alice"}""")
            case "/tokuly.geo.v1.LocationService/WatchFriendLocations" =>
              val frames = envelope("""{"location":{"userId":"user-1"}}""") ++
                envelope("""{"location":{"userId":"user-2"}}""") ++ endFrame("{}")
              exchange.getResponseHeaders.set("content-type", "application/connect+json")
              exchange.sendResponseHeaders(200, frames.length)
              val out = exchange.getResponseBody
              try out.write(frames)
              finally out.close()
            case _ =>
              respondJson(exchange, 404, Map.empty, """{"code":"unimplemented","message":"no such mock"}""")
          }
        } finally {
          try exchange.close()
          catch { case _: Exception => () }
        }
      }
    )
    mockServer.setExecutor(Executors.newCachedThreadPool())
    mockServer.start()
    s"http://127.0.0.1:${mockServer.getAddress.getPort}"
  }

  private def respondJson(
      exchange: HttpExchange,
      status: Int,
      extraHeaders: Map[String, String],
      json: String
  ): Unit = {
    val bytes = json.getBytes(StandardCharsets.UTF_8)
    exchange.getResponseHeaders.set("content-type", "application/json")
    extraHeaders.foreach { case (name, value) => exchange.getResponseHeaders.set(name, value) }
    exchange.sendResponseHeaders(status, bytes.length)
    val out = exchange.getResponseBody
    try out.write(bytes)
    finally out.close()
  }

  /** Connect data frame: 0x00 flag + big-endian length + payload. */
  private def envelope(json: String): Array[Byte] =
    frame(0.toByte, json.getBytes(StandardCharsets.UTF_8))

  /** Connect end-stream frame: 0x02 flag + payload (`{}` on success). */
  private def endFrame(json: String): Array[Byte] =
    frame(2.toByte, json.getBytes(StandardCharsets.UTF_8))

  private def frame(flag: Byte, payload: Array[Byte]): Array[Byte] = {
    val out = new java.io.ByteArrayOutputStream(5 + payload.length)
    out.write(flag & 0xff)
    out.write((payload.length >>> 24) & 0xff)
    out.write((payload.length >>> 16) & 0xff)
    out.write((payload.length >>> 8) & 0xff)
    out.write(payload.length & 0xff)
    out.write(payload)
    out.toByteArray
  }
}

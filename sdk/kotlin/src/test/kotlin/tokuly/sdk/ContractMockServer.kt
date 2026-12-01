package tokuly.sdk

import com.google.gson.Gson
import com.google.gson.JsonArray
import com.google.gson.JsonElement
import com.google.gson.JsonObject
import com.google.gson.JsonParser
import com.google.protobuf.DescriptorProtos
import com.google.protobuf.Descriptors
import com.google.protobuf.DynamicMessage
import com.sun.net.httpserver.HttpExchange
import com.sun.net.httpserver.HttpServer
import java.io.DataInputStream
import java.net.InetSocketAddress
import java.nio.charset.StandardCharsets
import java.nio.file.Files
import java.nio.file.Path
import java.util.concurrent.CopyOnWriteArrayList
import java.util.concurrent.ExecutorService
import java.util.concurrent.Executors

/**
 * In-process Connect mock implementing `sdk/contract/cases.json`.
 *
 * Semantics mirror the reference node mock (`sdk/contract/mock-server.mjs`):
 * cases are matched by protobuf-level request equality, unary JSON uses
 * protoJSON lowerCamelCase, errors keep Connect code/message/details plus
 * `x-tokuly-error`, and server-streaming uses Connect envelope framing in
 * both `application/connect+proto` and `application/connect+json`.
 *
 * Descriptors come from the compiler-validated `sdk/ir/descriptors.bin`.
 */
public class ContractMockServer(
  private val casesPath: Path,
  private val descriptorsPath: Path,
) {
  public data class RecordedRequest(
    val method: String,
    val path: String,
    val headers: Map<String, List<String>>,
    val bodyJson: String,
  )

  private val gson: Gson = Gson()
  private val requests: MutableList<RecordedRequest> = CopyOnWriteArrayList()
  private var server: HttpServer? = null
  private var executor: ExecutorService? = null

  private lateinit var files: Map<String, Descriptors.FileDescriptor>
  private lateinit var methodsByPath: Map<String, MethodDescriptors>

  private data class MethodDescriptors(
    val input: Descriptors.Descriptor,
    val output: Descriptors.Descriptor,
  )

  private data class Case(
    val id: String,
    val path: String,
    val requestBody: JsonObject,
    val requestContentType: String?,
    val response: JsonObject,
  )

  private lateinit var casesByPath: Map<String, List<Case>>

  /** Descriptor for a protobuf message type by fully-qualified name. */
  public fun typeDescriptor(fullName: String): Descriptors.Descriptor {
    for (file in files.values) {
      val found = file.findMessageTypeByName(stripPackage(file, fullName))
      if (found != null) return found
    }
    throw IllegalArgumentException("unknown message type $fullName")
  }

  private fun stripPackage(file: Descriptors.FileDescriptor, fullName: String): String {
    val prefix = file.`package` + "."
    require(fullName.startsWith(prefix)) { "$fullName not in ${file.`package`}" }
    return fullName.removePrefix(prefix)
  }

  /** Starts the server on 127.0.0.1 with an ephemeral port; returns the base URL. */
  public fun start(): String {
    loadDescriptors()
    loadCases()
    val http = HttpServer.create(InetSocketAddress("127.0.0.1", 0), 0)
    val pool = Executors.newCachedThreadPool { runnable ->
      Thread(runnable, "contract-mock").also { it.isDaemon = true }
    }
    executor = pool
    http.executor = pool
    http.createContext("/") { exchange -> handle(exchange) }
    http.start()
    server = http
    return "http://127.0.0.1:${http.address.port}"
  }

  public fun stop() {
    server?.stop(0)
    server = null
    executor?.shutdownNow()
    executor = null
  }

  public fun reset() {
    requests.clear()
  }

  public fun recordedRequests(): List<RecordedRequest> = requests.toList()

  public fun lastRequest(path: String): RecordedRequest =
    recordedRequests().lastOrNull { it.path == path }
      ?: throw AssertionError("no recorded request for $path")

  // ------------------------------------------------------------- loading --

  private fun loadDescriptors() {
    val set = DescriptorProtos.FileDescriptorSet.parseFrom(Files.readAllBytes(descriptorsPath))
    val protosByName = set.fileList.associateBy { it.name }
    val built = mutableMapOf<String, Descriptors.FileDescriptor>()
    var progress = true
    while (built.size < protosByName.size && progress) {
      progress = false
      for ((name, proto) in protosByName) {
        if (name in built) continue
        if (proto.dependencyList.all { it in built }) {
          val deps = proto.dependencyList.map { built.getValue(it) }.toTypedArray()
          built[name] = Descriptors.FileDescriptor.buildFrom(proto, deps)
          progress = true
        }
      }
    }
    require(built.size == protosByName.size) { "could not resolve descriptor dependencies" }
    files = built

    val byPath = mutableMapOf<String, MethodDescriptors>()
    for (file in built.values) {
      for (service in file.services) {
        for (method in service.methods) {
          byPath["/${service.fullName}/${method.name}"] =
            MethodDescriptors(method.inputType, method.outputType)
        }
      }
    }
    methodsByPath = byPath
  }

  private fun loadCases() {
    val document = JsonParser.parseString(Files.readString(casesPath)).asJsonObject
    val grouped = mutableMapOf<String, MutableList<Case>>()
    for (element in document.getAsJsonArray("cases")) {
      val item = element.asJsonObject
      val request = item.getAsJsonObject("request")
      val body = request.get("body")
      val response = item.getAsJsonObject("response")
      val case = Case(
        id = item.get("id").asString,
        path = request.get("path").asString,
        requestBody = if (body != null && body.isJsonObject) body.asJsonObject else JsonObject(),
        requestContentType = request.get("contentType")?.asString,
        response = response,
      )
      grouped.getOrPut(case.path) { mutableListOf() } += case
    }
    casesByPath = grouped
  }

  // ------------------------------------------------------------- serving --

  private fun handle(exchange: HttpExchange) {
    try {
      route(exchange)
    } catch (e: Exception) {
      val body = connectErrorJson("internal", "mock failure: ${e.message}")
      send(exchange, 500, mapOf("content-type" to "application/json"), body)
    } finally {
      exchange.close()
    }
  }

  private fun route(exchange: HttpExchange) {
    val path = exchange.requestURI.path
    if (path == "/__contract/requests" && exchange.requestMethod == "GET") {
      val payload = gson.toJson(
        requests.map {
          mapOf(
            "method" to it.method,
            "path" to it.path,
            "headers" to it.headers,
            "body" to JsonParser.parseString(it.bodyJson),
          )
        },
      )
      send(exchange, 200, mapOf("content-type" to "application/json"), payload)
      return
    }
    if (path == "/__contract/reset" && exchange.requestMethod == "POST") {
      requests.clear()
      send(exchange, 200, mapOf("content-type" to "application/json"), "{}")
      return
    }
    val candidates = casesByPath[path]
    if (candidates == null) {
      send(exchange, 404, mapOf("content-type" to "application/json"), connectErrorJson("not_found", "no contract case for $path"))
      return
    }
    val headers = lowercase(exchange.requestHeaders)
    val contentType = firstHeader(headers, "content-type") ?: ""
    val rawBody = exchange.requestBody.readBytes()

    if (candidates.any { it.response.has("bodyText") }) {
      val case = candidates.first { it.response.has("bodyText") }
      requests += RecordedRequest(
        exchange.requestMethod, path, headers,
        runCatching { JsonParser.parseString(rawBody.toString(StandardCharsets.UTF_8)).toString() }
          .getOrDefault(rawBody.toString(StandardCharsets.UTF_8)),
      )
      val response = case.response
      send(exchange, response.get("status").asInt, headerMap(response), response.get("bodyText").asString)
      return
    }

    val method = methodsByPath[path]
    if (method == null) {
      send(exchange, 404, mapOf("content-type" to "application/json"), connectErrorJson("not_found", "unknown path $path"))
      return
    }
    val received = try {
      parseRequestBody(rawBody, contentType, method.input)
    } catch (e: Exception) {
      send(exchange, 400, mapOf("content-type" to "application/json"), connectErrorJson("invalid_argument", "bad request: ${e.message}"))
      return
    }
    val canonicalBody = ProtoJson.toJson(received)
    requests += RecordedRequest(exchange.requestMethod, path, headers, canonicalBody)

    val selected = candidates.firstOrNull { expected ->
      val builder = DynamicMessage.newBuilder(method.input)
      ProtoJson.merge(expected.requestBody.toString(), builder)
      builder.build() == received
    }
    if (selected == null) {
      send(
        exchange, 404, mapOf("content-type" to "application/json"),
        connectErrorJson("not_found", "no contract case matches body for $path"),
      )
      return
    }

    val response = selected.response
    if (response.has("stream")) {
      serveStream(exchange, response, method, contentType)
      return
    }
    val body = response.get("body")
    if (body != null && body.isJsonObject && body.asJsonObject.has("code")) {
      val errorBody = canonicalConnectError(body.asJsonObject)
      send(exchange, response.get("status").asInt, headerMap(response) + ("content-type" to "application/json"), errorBody.toString())
      return
    }
    val output = DynamicMessage.newBuilder(method.output)
    val payload = if (body != null && body.isJsonObject) body.asJsonObject.toString() else "{}"
    ProtoJson.merge(payload, output)
    val message = output.build()
    if (isBinaryRequest(contentType)) {
      sendBytes(exchange, 200, headerMap(response) + ("content-type" to "application/proto"), message.toByteArray())
    } else {
      send(exchange, 200, headerMap(response) + ("content-type" to "application/json"), ProtoJson.toJson(message))
    }
  }

  private fun serveStream(
    exchange: HttpExchange,
    response: JsonObject,
    method: MethodDescriptors,
    requestContentType: String,
  ) {
    val stream = response.getAsJsonObject("stream")
    val binary = isBinaryRequest(requestContentType) || requestContentType.contains("+proto")
    val outContentType = if (binary) "application/connect+proto" else "application/connect+json"
    val chunks = mutableListOf<ByteArray>()
    for (element in stream.getAsJsonArray("messages")) {
      val builder = DynamicMessage.newBuilder(method.output)
      ProtoJson.merge(element.asJsonObject.toString(), builder)
      val message = builder.build()
      // Connect streaming always uses envelope framing ([flags][length][payload]);
      // only the payload encoding differs (protobuf vs JSON).
      val payload = if (binary) message.toByteArray()
      else ProtoJson.toJson(message).toByteArray(StandardCharsets.UTF_8)
      chunks += ConnectFraming.encodeData(payload)
    }
    val end = stream.getAsJsonObject("end")
    if (end != null && end.has("error")) {
      val error = end.getAsJsonObject("error")
      // Like the reference server, end frames are JSON even on binary streams.
      val canonicalError = error.deepCopy()
      canonicalError.add("details", canonicalErrorDetails(error))
      val endJson = JsonObject()
      endJson.add("error", canonicalError)
      chunks += ConnectFraming.encodeEnd(endJson.toString().toByteArray(StandardCharsets.UTF_8))
    } else {
      chunks += ConnectFraming.encodeEnd("{}".toByteArray(StandardCharsets.UTF_8))
    }
    val total = chunks.fold(0) { acc, chunk -> acc + chunk.size }
    val body = ByteArray(total)
    var offset = 0
    for (chunk in chunks) {
      chunk.copyInto(body, offset)
      offset += chunk.size
    }
    sendBytes(exchange, response.get("status").asInt, headerMap(response) + ("content-type" to outContentType), body)
  }

  private fun parseRequestBody(raw: ByteArray, contentType: String, descriptor: Descriptors.Descriptor): DynamicMessage {
    // Server-streaming requests arrive as a single envelope; unwrap it first.
    val payload = if (contentType.lowercase().contains("connect+")) {
      val frame = ConnectFraming.readFrame(DataInputStream(raw.inputStream()))
        ?: throw IllegalArgumentException("empty streaming request envelope")
      (frame as? ConnectFraming.Frame.Data)?.payload
        ?: throw IllegalArgumentException("streaming request must be a data envelope")
    } else {
      raw
    }
    if (isBinaryRequest(contentType)) {
      return DynamicMessage.parseFrom(descriptor, payload)
    }
    val text = if (payload.isEmpty()) "{}" else payload.toString(StandardCharsets.UTF_8)
    val builder = DynamicMessage.newBuilder(descriptor)
    ProtoJson.merge(text, builder)
    return builder.build()
  }

  private fun isBinaryRequest(contentType: String): Boolean {
    val type = contentType.lowercase()
    return type.contains("proto") && !type.contains("json")
  }

  private fun lowercase(headers: Map<String, List<String>>): Map<String, List<String>> {
    val out = LinkedHashMap<String, List<String>>()
    for ((name, values) in headers) out[name.lowercase()] = values.toList()
    return out
  }

  private fun firstHeader(headers: Map<String, List<String>>, name: String): String? =
    headers[name.lowercase()]?.firstOrNull()

  private fun headerMap(response: JsonObject): Map<String, String> {
    val out = LinkedHashMap<String, String>()
    val headers = response.get("headers")
    if (headers != null && headers.isJsonObject) {
      for ((name, value) in headers.asJsonObject.entrySet()) {
        if (name.equals("content-type", ignoreCase = true)) continue
        out[name.lowercase()] = value.asString
      }
    }
    return out
  }

  /**
   * Rewrites a shorthand contract error (`{"code","message","details":[{"type","value"}]}`)
   * into the canonical Connect JSON shape the reference server emits:
   * `details` entries carry base64 `value` plus protoJSON `debug`.
   */
  private fun canonicalConnectError(error: JsonObject): JsonObject {
    val out = error.deepCopy()
    out.add("details", canonicalErrorDetails(error))
    return out
  }

  private fun canonicalErrorDetails(error: JsonObject): JsonArray {
    val canonical = JsonArray()
    val details = error.get("details")
    if (details == null || !details.isJsonArray) return canonical
    for (entry in details.asJsonArray) {
      if (!entry.isJsonObject) {
        canonical.add(entry)
        continue
      }
      val obj = entry.asJsonObject
      val type = obj.get("type")?.asString
      val value = obj.get("value")
      if (type == null || value == null) {
        canonical.add(obj)
        continue
      }
      val descriptor = runCatching { typeDescriptor(type.substringAfterLast("/").let { short ->
        // typeDescriptor expects a full name; the fixture already uses full names.
        if (short.contains(".")) short else type
      }) }.getOrNull()
      if (descriptor == null) {
        canonical.add(obj)
        continue
      }
      val built = try {
        val builder = DynamicMessage.newBuilder(descriptor)
        ProtoJson.merge(value.toString(), builder)
        builder.build()
      } catch (_: Exception) {
        canonical.add(obj)
        continue
      }
      val canonicalEntry = JsonObject()
      canonicalEntry.addProperty("type", type)
      canonicalEntry.addProperty(
        "value",
        java.util.Base64.getEncoder().encodeToString(built.toByteArray()),
      )
      canonicalEntry.add("debug", value)
      canonical.add(canonicalEntry)
    }
    return canonical
  }

  private fun connectErrorJson(code: String, message: String): String {
    val obj = JsonObject()
    obj.addProperty("code", code)
    obj.addProperty("message", message)
    return obj.toString()
  }

  private fun send(exchange: HttpExchange, status: Int, headers: Map<String, String>, body: String) {
    sendBytes(exchange, status, headers, body.toByteArray(StandardCharsets.UTF_8))
  }

  private fun sendBytes(exchange: HttpExchange, status: Int, headers: Map<String, String>, body: ByteArray) {
    for ((name, value) in headers) exchange.responseHeaders.set(name, value)
    exchange.sendResponseHeaders(status, body.size.toLong())
    exchange.responseBody.use { it.write(body) }
  }
}

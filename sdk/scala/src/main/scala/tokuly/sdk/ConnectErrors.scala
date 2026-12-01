package tokuly.sdk

import com.google.gson.{JsonElement, JsonParser}

import java.nio.charset.StandardCharsets
import scala.jdk.CollectionConverters._

/** Parses Connect error payloads (unary failures and stream end-frames).
  *
  * Connect reports errors as `{"code": "<snake_case>", "message": "...",
  * "details": [{"type": "...", ...}]}`. Everything is preserved: code,
  * message, per-detail raw protoJSON, all response metadata, and the
  * `x-tokuly-error` reason header.
  */
object ConnectErrors {
  private val TokulyErrorHeader = "x-tokuly-error"

  /** Parses a unary error response into an exception. */
  def fromUnaryFailure(
      httpStatus: Int,
      headers: Map[String, List[String]],
      body: Array[Byte],
      isJson: Boolean
  ): TokulyApiException = {
    if (!isJson) {
      val raw = new String(body, StandardCharsets.UTF_8)
      return TokulyApiException.fromRawBody(httpStatus, raw, headers)
    }
    val text = new String(body, StandardCharsets.UTF_8)
    try {
      val root = JsonParser.parseString(text).getAsJsonObject
      fromErrorObject(httpStatus, headers, optional(root.get("code"), ConnectCodes.Unknown), optional(root.get("message"), ""), root.get("details"))
    } catch {
      case _: Exception =>
        TokulyApiException.fromRawBody(httpStatus, text, headers)
    }
  }

  /** Parses a stream end-frame payload. Returns `None` for success (`{}`). */
  def fromEndFrame(
      httpStatus: Int,
      headers: Map[String, List[String]],
      payload: Array[Byte]
  ): Option[TokulyApiException] = {
    if (payload == null || payload.isEmpty) return None
    val text = new String(payload, StandardCharsets.UTF_8).trim
    if (text.isEmpty || text == "{}") return None
    try {
      val root = JsonParser.parseString(text).getAsJsonObject
      if (!root.has("error") || root.get("error").isJsonNull) {
        val metadata = endMetadata(root.get("metadata"))
        if (metadata.nonEmpty) return None
        return None
      }
      val error = root.getAsJsonObject("error")
      Some(
        fromErrorObject(
          httpStatus,
          mergeMetadata(headers, endMetadata(root.get("metadata"))),
          optional(error.get("code"), ConnectCodes.Unknown),
          optional(error.get("message"), ""),
          error.get("details")
        )
      )
    } catch {
      case e: TokulyApiException => throw e
      case _: Exception =>
        throw new TokulyTransportException(s"malformed Connect end-stream frame: $text")
    }
  }

  private def fromErrorObject(
      httpStatus: Int,
      headers: Map[String, List[String]],
      code: String,
      message: String,
      details: JsonElement
  ): TokulyApiException = {
    val parsed = Option(details).filter(_.isJsonArray).map { array =>
      array.getAsJsonArray.asScala.toSeq.collect {
        case obj if obj.isJsonObject =>
          val o = obj.getAsJsonObject
          val typeUrl =
            if (o.has("type") && !o.get("type").isJsonNull) o.get("type").getAsString
            else if (o.has("@type") && !o.get("@type").isJsonNull) o.get("@type").getAsString
            else ""
          ErrorDetail(typeUrl, o.toString)
      }
    }.getOrElse(Seq.empty)
    val reason = headers.get(TokulyErrorHeader).flatMap(_.headOption)
    TokulyApiException.fromConnectError(httpStatus, code, message, parsed, headers, reason)
  }

  private def endMetadata(element: JsonElement): Map[String, List[String]] = {
    if (element == null || !element.isJsonObject) return Map.empty
    element.getAsJsonObject
      .entrySet()
      .asScala
      .toSeq
      .map { entry =>
        val value = entry.getValue
        val values =
          if (value != null && value.isJsonArray)
            value.getAsJsonArray.asScala.toSeq.map(stringify).toList
          else List(stringify(value))
        entry.getKey.toLowerCase -> values
      }
      .toMap
  }

  private def mergeMetadata(
      base: Map[String, List[String]],
      extra: Map[String, List[String]]
  ): Map[String, List[String]] =
    (base.keySet ++ extra.keySet).map(k => k -> (base.getOrElse(k, Nil) ++ extra.getOrElse(k, Nil))).toMap

  private def optional(element: JsonElement, fallback: String): String =
    if (element == null || element.isJsonNull) fallback
    else
      try element.getAsString
      catch { case _: Exception => fallback }

  private def stringify(element: JsonElement): String =
    if (element == null || element.isJsonNull) ""
    else if (element.isJsonPrimitive) element.getAsString
    else element.toString
}

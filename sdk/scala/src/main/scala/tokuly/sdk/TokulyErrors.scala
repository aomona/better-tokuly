package tokuly.sdk

/** One entry of a Connect error `details` list.
  *
  * @param typeUrl Protobuf type URL suffix, e.g. `google.protobuf.StringValue`.
  * @param valueJson The detail payload rendered as protoJSON.
  */
final case class ErrorDetail(typeUrl: String, valueJson: String)

/** Standard Connect error codes (snake_case, as they appear on the wire). */
object ConnectCodes {
  val Canceled = "canceled"
  val Unknown = "unknown"
  val InvalidArgument = "invalid_argument"
  val DeadlineExceeded = "deadline_exceeded"
  val NotFound = "not_found"
  val AlreadyExists = "already_exists"
  val PermissionDenied = "permission_denied"
  val ResourceExhausted = "resource_exhausted"
  val FailedPrecondition = "failed_precondition"
  val Aborted = "aborted"
  val OutOfRange = "out_of_range"
  val Unimplemented = "unimplemented"
  val Internal = "internal"
  val Unavailable = "unavailable"
  val DataLoss = "data_loss"
  val Unauthenticated = "unauthenticated"
}

/** Failure of a Tokuly API call.
  *
  * Nothing the server told us is dropped: the HTTP status, the Connect `code`
  * / `message` / `details`, every response header, the machine-readable
  * `x-tokuly-error` reason, and — for non-JSON gateway failures — the raw
  * response body are all preserved so callers can branch on them.
  */
final class TokulyApiException(
    val httpStatus: Int,
    val code: String,
    message: String,
    val details: Seq[ErrorDetail] = Seq.empty,
    val metadata: Map[String, List[String]] = Map.empty,
    val tokulyReason: Option[String] = None,
    val rawBody: Option[String] = None
) extends RuntimeException(message) {

  /** Alias of [[tokulyReason]]: the `x-tokuly-error` response header. */
  def reason: Option[String] = tokulyReason

  override def toString: String =
    s"TokulyApiException(httpStatus=$httpStatus, code=$code, message=${getMessage}, " +
      s"reason=${tokulyReason.orNull}, details=${details.size})"
}

object TokulyApiException {
  def fromConnectError(
      httpStatus: Int,
      code: String,
      message: String,
      details: Seq[ErrorDetail],
      metadata: Map[String, List[String]],
      tokulyReason: Option[String]
  ): TokulyApiException =
    new TokulyApiException(httpStatus, code, message, details, metadata, tokulyReason, None)

  def fromRawBody(
      httpStatus: Int,
      rawBody: String,
      metadata: Map[String, List[String]]
  ): TokulyApiException = {
    val reason = metadata.get("x-tokuly-error").flatMap(_.headOption)
    val message =
      if (rawBody == null || rawBody.isEmpty) s"request failed with HTTP status $httpStatus"
      else if (rawBody.length <= 500) s"request failed with HTTP status $httpStatus: $rawBody"
      else s"request failed with HTTP status $httpStatus: ${rawBody.take(500)}..."
    new TokulyApiException(httpStatus, ConnectCodes.Unknown, message, Seq.empty, metadata, reason, Some(rawBody))
  }
}

/** Local failure before (or independent of) any server error payload:
  * I/O errors, timeouts, malformed envelopes, or client-side misuse
  * (unknown service/method, wrong message type, invalid protoJSON).
  */
final class TokulyTransportException(message: String, cause: Throwable = null)
    extends RuntimeException(message, cause)

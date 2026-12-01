package tokuly.sdk

import com.google.protobuf.{Descriptors, DynamicMessage}

import java.io.InputStream
import java.net.http.HttpResponse

/** Incrementally decoded server-streaming response.
  *
  * Frames are pulled from the connection as the caller advances the iterator;
  * the SDK never buffers the whole stream. A Connect end-frame carrying an
  * `error` object surfaces as a [[TokulyApiException]] thrown from `hasNext`
  * (and therefore also from `toList`, `foreach`, ...). Call [[close]] to
  * abandon a stream early and release the connection.
  */
final class TokulyStream[T] private[sdk] (
    private val underlying: Iterator[T],
    private val onClose: () => Unit
) extends Iterator[T] {
  private var closed = false

  override def hasNext: Boolean = {
    if (closed) return false
    try underlying.hasNext
    catch {
      case e: TokulyApiException =>
        close()
        throw e
    }
  }

  override def next(): T = {
    if (closed) throw new NoSuchElementException("stream is closed")
    try underlying.next()
    catch {
      case e: TokulyApiException =>
        close()
        throw e
    }
  }

  /** Lazily transforms messages, keeping streaming semantics. */
  def mapStream[S](f: T => S): TokulyStream[S] =
    new TokulyStream[S](underlying.map(f), onClose)

  /** Releases the underlying connection. Idempotent. */
  def close(): Unit = this.synchronized {
    if (!closed) {
      closed = true
      try onClose()
      catch { case _: Exception => () }
    }
  }
}

object TokulyStream {
  /** Builds a message stream from a Connect streaming HTTP response. */
  private[sdk] def fromHttpResponse(
      response: HttpResponse[InputStream],
      transport: ConnectTransport,
      responseDescriptor: Descriptors.Descriptor
  ): TokulyStream[DynamicMessage] = {
    val headers = transport.lowerHeaders(response)
    val status = response.statusCode()
    val in = response.body()
    if (status >= 400) {
      val body = readAll(in)
      in.close()
      throw ConnectErrors.fromUnaryFailure(
        status,
        headers,
        body,
        transport.contentTypeIs(headers, "json")
      )
    }
    val isJson = transport.contentTypeIs(headers, "json")
    val iterator = new Iterator[DynamicMessage] {
      private var pending: Option[DynamicMessage] = None
      private var finished = false
      private var endError: Option[TokulyApiException] = None

      override def hasNext: Boolean = {
        if (endError.isDefined) throw endError.get
        if (finished) return false
        if (pending.isDefined) return true
        advance()
        if (endError.isDefined) throw endError.get
        pending.isDefined
      }

      override def next(): DynamicMessage =
        if (!hasNext) throw new NoSuchElementException("end of stream")
        else {
          val message = pending.get
          pending = None
          message
        }

      private def advance(): Unit = {
        try {
          var running = true
          while (running && !finished && pending.isEmpty) {
            ConnectFrames.readFrame(in) match {
              case None =>
                finished = true
                running = false
              case Some(frame) if frame.isData =>
                pending =
                  if (isJson) Some(ProtoJson.parse(ConnectFrames.utf8(frame.payload), responseDescriptor))
                  else Some(ProtoJson.fromBytes(frame.payload, responseDescriptor))
              case Some(frame) if frame.isEnd =>
                finished = true
                running = false
                ConnectErrors.fromEndFrame(status, headers, frame.payload).foreach(e => endError = Some(e))
              case Some(frame) =>
                finished = true
                running = false
                endError = Some(
                  new TokulyApiException(
                    status,
                    ConnectCodes.Unknown,
                    s"unsupported Connect frame flag 0x${(frame.flag & 0xff).toHexString}",
                    Seq.empty,
                    headers,
                    None,
                    None
                  )
                )
            }
          }
        } catch {
          case e: TokulyApiException =>
            finished = true
            endError = Some(e)
          case e: Exception =>
            finished = true
            endError = Some(new TokulyApiException(
              status,
              ConnectCodes.Unknown,
              s"failed while reading stream: ${e.getMessage}",
              Seq.empty,
              headers,
              None,
              None
            ))
        } finally {
          if (finished) closeQuietly(in)
        }
      }
    }
    wrap(iterator, () => closeQuietly(in))
  }

  private def wrap[T](it: Iterator[T], onClose: () => Unit): TokulyStream[T] =
    new TokulyStream[T](it, onClose)

  /** Builds a raw-JSON stream (each element is one protoJSON document). */
  private[sdk] def jsonFromHttpResponse(
      response: HttpResponse[InputStream],
      transport: ConnectTransport,
      responseDescriptor: Descriptors.Descriptor
  ): TokulyStream[String] =
    fromHttpResponse(response, transport, responseDescriptor).mapStream(ProtoJson.print)

  private def readAll(in: InputStream): Array[Byte] = {
    val out = new java.io.ByteArrayOutputStream()
    val buf = new Array[Byte](8192)
    var n = in.read(buf)
    while (n != -1) {
      out.write(buf, 0, n)
      n = in.read(buf)
    }
    out.toByteArray
  }

  private def closeQuietly(in: InputStream): Unit =
    try in.close()
    catch { case _: Exception => () }
}

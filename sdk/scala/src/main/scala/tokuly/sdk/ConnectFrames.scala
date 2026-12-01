package tokuly.sdk

import java.io.{ByteArrayOutputStream, EOFException, InputStream}
import java.nio.charset.StandardCharsets

/** Connect streaming envelope codec.
  *
  * Both `application/connect+json` and `application/connect+proto` streams
  * are sequences of 5-byte-prefixed envelopes: 1 flag byte followed by a
  * big-endian uint32 length. Flag `0x00` is a data frame, flag `0x02` is the
  * end-stream frame whose payload is either empty or an `EndStreamResponse`
  * JSON object (`{}` on success, `{"error": {...}}` on failure).
  */
object ConnectFrames {
  final val DataFlag: Byte = 0x00
  final val EndFlag: Byte = 0x02

  final case class Frame(flag: Byte, payload: Array[Byte]) {
    def isData: Boolean = flag == DataFlag
    def isEnd: Boolean = flag == EndFlag
  }

  /** Reads one envelope; `None` on clean EOF (no partial frame). */
  def readFrame(in: InputStream): Option[Frame] = {
    val flag = in.read()
    if (flag == -1) return None
    val length = readInt32BE(in)
    Some(Frame(flag.toByte, readExact(in, length)))
  }

  def dataFrame(payload: Array[Byte]): Array[Byte] = frame(DataFlag, payload)

  def endFrame(payload: Array[Byte]): Array[Byte] = frame(EndFlag, payload)

  val emptyEndFrame: Array[Byte] = endFrame(Array.emptyByteArray)

  private def frame(flag: Byte, payload: Array[Byte]): Array[Byte] = {
    val out = new ByteArrayOutputStream(5 + payload.length)
    out.write(flag & 0xff)
    out.write((payload.length >>> 24) & 0xff)
    out.write((payload.length >>> 16) & 0xff)
    out.write((payload.length >>> 8) & 0xff)
    out.write(payload.length & 0xff)
    out.write(payload)
    out.toByteArray
  }

  private def readInt32BE(in: InputStream): Int = {
    val bytes = readExact(in, 4)
    ((bytes(0) & 0xff) << 24) | ((bytes(1) & 0xff) << 16) |
      ((bytes(2) & 0xff) << 8) | (bytes(3) & 0xff)
  }

  private def readExact(in: InputStream, n: Int): Array[Byte] = {
    val buf = new Array[Byte](n)
    var off = 0
    while (off < n) {
      val read = in.read(buf, off, n - off)
      if (read == -1) throw new EOFException(s"truncated Connect frame: want $n bytes, got $off")
      off += read
    }
    buf
  }

  def utf8(bytes: Array[Byte]): String = new String(bytes, StandardCharsets.UTF_8)

  def utf8Bytes(s: String): Array[Byte] = s.getBytes(StandardCharsets.UTF_8)
}

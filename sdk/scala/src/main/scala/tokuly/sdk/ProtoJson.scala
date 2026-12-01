package tokuly.sdk

import com.google.protobuf.{Descriptors, DynamicMessage, Message}
import com.google.protobuf.util.JsonFormat

/** protoJSON conversion backed by real protobuf descriptors.
  *
  * Field names follow protoJSON (`lowerCamelCase`), `int64` values are
  * strings, `bytes` are base64, `Timestamp` is RFC 3339, enums use their
  * string names, and `oneof` members serialize as exactly one member — all
  * handled by `JsonFormat`, driven by the message schema. Unknown fields are
  * rejected so typos fail fast on the client instead of silently dropping
  * data on the server.
  */
object ProtoJson {
  private val parser: JsonFormat.Parser = JsonFormat.parser()
  private val printer: JsonFormat.Printer = JsonFormat.printer()

  /** Parses protoJSON into a [[DynamicMessage]], validating against the schema. */
  def parse(json: String, descriptor: Descriptors.Descriptor): DynamicMessage = {
    if (json == null)
      throw new TokulyTransportException("request JSON must not be null")
    val builder = DynamicMessage.newBuilder(descriptor)
    try parser.merge(json, builder)
    catch {
      case e: com.google.protobuf.InvalidProtocolBufferException =>
        throw new TokulyTransportException(
          s"invalid protoJSON for ${descriptor.getFullName}: ${e.getMessage}",
          e
        )
    }
    builder.build()
  }

  /** Renders any protobuf message as protoJSON. */
  def print(message: Message): String =
    try printer.print(message)
    catch {
      case e: com.google.protobuf.InvalidProtocolBufferException =>
        throw new TokulyTransportException(s"cannot render ${message.getDescriptorForType.getFullName} as JSON", e)
    }

  /** Binary protobuf encoding of a message. */
  def toBytes(message: Message): Array[Byte] = message.toByteArray

  /** Decodes a binary protobuf payload using the given schema. */
  def fromBytes(bytes: Array[Byte], descriptor: Descriptors.Descriptor): DynamicMessage =
    try DynamicMessage.parseFrom(descriptor, bytes)
    catch {
      case e: com.google.protobuf.InvalidProtocolBufferException =>
        throw new TokulyTransportException(
          s"invalid protobuf payload for ${descriptor.getFullName}: ${e.getMessage}",
          e
        )
    }
}

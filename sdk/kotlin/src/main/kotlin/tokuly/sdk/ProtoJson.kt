package tokuly.sdk

import com.google.protobuf.Any as ProtoAny
import com.google.protobuf.BoolValue
import com.google.protobuf.BytesValue
import com.google.protobuf.DoubleValue
import com.google.protobuf.DurationProto
import com.google.protobuf.EmptyProto
import com.google.protobuf.FieldMaskProto
import com.google.protobuf.FloatValue
import com.google.protobuf.Int32Value
import com.google.protobuf.Int64Value
import com.google.protobuf.Message
import com.google.protobuf.StringValue
import com.google.protobuf.StructProto
import com.google.protobuf.TimestampProto
import com.google.protobuf.UInt32Value
import com.google.protobuf.UInt64Value
import com.google.protobuf.Descriptors
import com.google.protobuf.TypeRegistry
import com.google.protobuf.util.JsonFormat

/** protoJSON (Connect JSON) encode/decode driven by the generated protobuf descriptors. */
public object ProtoJson {
  private val wellKnownFiles: List<Descriptors.FileDescriptor> = listOf(
    ProtoAny.getDescriptor().file,
    BoolValue.getDescriptor().file,
    BytesValue.getDescriptor().file,
    DoubleValue.getDescriptor().file,
    DurationProto.getDescriptor().file,
    EmptyProto.getDescriptor().file,
    FieldMaskProto.getDescriptor().file,
    FloatValue.getDescriptor().file,
    Int32Value.getDescriptor().file,
    Int64Value.getDescriptor().file,
    StringValue.getDescriptor().file,
    StructProto.getDescriptor().file,
    TimestampProto.getDescriptor().file,
    UInt32Value.getDescriptor().file,
    UInt64Value.getDescriptor().file,
  )

  /** Type registry covering every generated Tokuly file plus well-known types. */
  @Volatile
  private var cachedRegistry: TypeRegistry? = null

  @JvmStatic
  public fun typeRegistry(): TypeRegistry {
    return cachedRegistry ?: synchronized(this) {
      cachedRegistry ?: buildRegistry().also { cachedRegistry = it }
    }
  }

  private fun buildRegistry(): TypeRegistry {
    val builder = TypeRegistry.newBuilder()
    for (file in wellKnownFiles) builder.add(file.messageTypes)
    for (file in ProtoRegistry.allFiles) builder.add(file.messageTypes)
    addKnownAnyTypes(builder)
    return builder.build()
  }

  private fun addKnownAnyTypes(builder: TypeRegistry.Builder) {
    // Types that commonly appear inside google.protobuf.Any error details.
    for (descriptor in ProtoRegistry.allFiles.flatMap { it.messageTypes }) {
      builder.add(descriptor)
    }
  }

  /** Serializes [message] to protoJSON (lowerCamelCase names, int64-as-string, bytes-as-base64). */
  @JvmStatic
  public fun toJson(message: Message): String =
    JsonFormat.printer()
      .usingTypeRegistry(typeRegistry())
      .omittingInsignificantWhitespace()
      .print(message)

  /** Parses protoJSON into a message of the same type as [defaultInstance]. */
  @JvmStatic
  @Suppress("UNCHECKED_CAST")
  public fun <M : Message> parse(json: String, defaultInstance: M): M {
    val builder = defaultInstance.newBuilderForType()
    parser().merge(json, builder)
    return builder.build() as M
  }

  /** Merges protoJSON into [builder] (unknown fields are ignored for forward compatibility). */
  @JvmStatic
  public fun merge(json: String, builder: Message.Builder) {
    parser().merge(json, builder)
  }

  @JvmStatic
  public fun parser(): JsonFormat.Parser =
    JsonFormat.parser().usingTypeRegistry(typeRegistry()).ignoringUnknownFields()
}

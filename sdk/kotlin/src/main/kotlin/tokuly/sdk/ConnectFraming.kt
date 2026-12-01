package tokuly.sdk

import com.google.protobuf.Any as ProtoAny
import com.google.protobuf.DescriptorProtos
import com.google.protobuf.Descriptors
import com.google.protobuf.DynamicMessage
import com.google.protobuf.Message
import java.io.DataInputStream
import java.io.EOFException

/**
 * Connect streaming envelope framing, shared by the transport and tests.
 *
 * Each frame is `[flags: 1 byte][length: 4 bytes big-endian][payload]`.
 * Flag `0x02` marks the end-stream frame whose payload is the Connect
 * `EndStreamResponse`; flag `0x01` would mark compression (unsupported).
 *
 * This is SDK plumbing, not part of the supported public API.
 */
public object ConnectFraming {
  const val FLAG_COMPRESSED: Int = 0x01
  const val FLAG_END_STREAM: Int = 0x02

  sealed interface Frame {
    data class Data(val payload: ByteArray) : Frame
    data class End(val payload: ByteArray) : Frame
  }

  fun encodeData(payload: ByteArray): ByteArray = frame(0x00, payload)

  fun encodeEnd(payload: ByteArray): ByteArray = frame(FLAG_END_STREAM, payload)

  private fun frame(flags: Int, payload: ByteArray): ByteArray {
    val out = ByteArray(5 + payload.size)
    out[0] = flags.toByte()
    out[1] = (payload.size ushr 24).toByte()
    out[2] = (payload.size ushr 16).toByte()
    out[3] = (payload.size ushr 8).toByte()
    out[4] = payload.size.toByte()
    payload.copyInto(out, 5)
    return out
  }

  /** Reads one frame; returns null on clean EOF. */
  fun readFrame(input: DataInputStream): Frame? {
    val header = ByteArray(5)
    try {
      input.readFully(header)
    } catch (_: EOFException) {
      return null
    }
    val flags = header[0].toInt() and 0xFF
    val length = ((header[1].toInt() and 0xFF) shl 24) or
      ((header[2].toInt() and 0xFF) shl 16) or
      ((header[3].toInt() and 0xFF) shl 8) or
      (header[4].toInt() and 0xFF)
    require(length >= 0) { "negative Connect frame length: $length" }
    val payload = ByteArray(length)
    input.readFully(payload)
    return if (flags and FLAG_END_STREAM != 0) Frame.End(payload) else Frame.Data(payload)
  }

  /** Parsed binary end-stream payload. */
  data class ParsedEnd(
    val metadata: Map<String, List<String>>,
    val codeNumber: Int?,
    val message: String?,
    val details: List<ProtoAny>,
  )

  fun buildEndPayload(
    metadata: Map<String, List<String>>,
    codeNumber: Int?,
    message: String?,
    details: List<ProtoAny>,
  ): ByteArray {
    val endDesc = descriptor()
    val builder = DynamicMessage.newBuilder(endDesc)
    val metadataField = endDesc.findFieldByName("metadata")
    for ((name, values) in metadata) {
      for (value in values) {
        val entry = DynamicMessage.newBuilder(metadataField.messageType)
          .setField(metadataField.messageType.findFieldByName("key"), name)
          .setField(metadataField.messageType.findFieldByName("value"), value)
          .build()
        builder.addRepeatedField(metadataField, entry)
      }
    }
    if (codeNumber != null) {
      val errorDesc = endDesc.findFieldByName("error").messageType
      val error = DynamicMessage.newBuilder(errorDesc)
        .setField(errorDesc.findFieldByName("code"), codeNumber)
        .setField(errorDesc.findFieldByName("message"), message ?: "")
        .also { eb ->
          val detailsField = errorDesc.findFieldByName("details")
          for (detail in details) eb.addRepeatedField(detailsField, detail)
        }
        .build()
      builder.setField(endDesc.findFieldByName("error"), error)
    }
    return builder.build().toByteArray()
  }

  fun parseEndPayload(payload: ByteArray): ParsedEnd {
    val endDesc = descriptor()
    val message = DynamicMessage.parseFrom(endDesc, payload)
    val metadata = mutableMapOf<String, MutableList<String>>()
    val metadataField = endDesc.findFieldByName("metadata")
    @Suppress("UNCHECKED_CAST")
    val entries = message.getField(metadataField) as? List<DynamicMessage> ?: emptyList()
    for (entry in entries) {
      val key = entry.getField(entry.descriptorForType.findFieldByName("key")) as? String ?: continue
      val value = entry.getField(entry.descriptorForType.findFieldByName("value")) as? String ?: continue
      metadata.getOrPut(key.lowercase()) { mutableListOf() } += value
    }
    val errorField = endDesc.findFieldByName("error")
    if (!message.hasField(errorField)) return ParsedEnd(metadata, null, null, emptyList())
    val error = message.getField(errorField) as DynamicMessage
    val errorDesc = error.descriptorForType
    val codeNumber = error.getField(errorDesc.findFieldByName("code")) as? Int ?: 0
    if (codeNumber == 0) return ParsedEnd(metadata, null, null, emptyList())
    val text = error.getField(errorDesc.findFieldByName("message")) as? String ?: ""
    @Suppress("UNCHECKED_CAST")
    val anys = (error.getField(errorDesc.findFieldByName("details")) as? List<Message> ?: emptyList())
      .map { ProtoAny.parseFrom(it.toByteArray()) }
    return ParsedEnd(metadata, codeNumber, text, anys)
  }

  @Volatile
  private var cached: Descriptors.Descriptor? = null

  fun descriptor(): Descriptors.Descriptor {
    return cached ?: synchronized(this) {
      cached ?: buildDescriptor().also { cached = it }
    }
  }

  private fun buildDescriptor(): Descriptors.Descriptor {
    fun scalar(
      name: String,
      number: Int,
      type: DescriptorProtos.FieldDescriptorProto.Type,
    ): DescriptorProtos.FieldDescriptorProto =
      DescriptorProtos.FieldDescriptorProto.newBuilder()
        .setName(name).setNumber(number)
        .setType(type)
        .setLabel(DescriptorProtos.FieldDescriptorProto.Label.LABEL_OPTIONAL)
        .setJsonName(name)
        .build()

    val metadataEntry = DescriptorProtos.DescriptorProto.newBuilder()
      .setName("MetadataEntry")
      .addField(scalar("key", 1, DescriptorProtos.FieldDescriptorProto.Type.TYPE_STRING))
      .addField(scalar("value", 2, DescriptorProtos.FieldDescriptorProto.Type.TYPE_STRING))
      .setOptions(DescriptorProtos.MessageOptions.newBuilder().setMapEntry(true))
      .build()
    val errorMessage = DescriptorProtos.DescriptorProto.newBuilder()
      .setName("StreamError")
      .addField(scalar("code", 1, DescriptorProtos.FieldDescriptorProto.Type.TYPE_INT32))
      .addField(scalar("message", 2, DescriptorProtos.FieldDescriptorProto.Type.TYPE_STRING))
      .addField(
        DescriptorProtos.FieldDescriptorProto.newBuilder()
          .setName("details").setNumber(3)
          .setType(DescriptorProtos.FieldDescriptorProto.Type.TYPE_MESSAGE)
          .setTypeName(".google.protobuf.Any")
          .setLabel(DescriptorProtos.FieldDescriptorProto.Label.LABEL_REPEATED)
          .setJsonName("details")
          .build(),
      )
      .build()
    val endMessage = DescriptorProtos.DescriptorProto.newBuilder()
      .setName("StreamEnd")
      .addNestedType(metadataEntry)
      .addField(
        DescriptorProtos.FieldDescriptorProto.newBuilder()
          .setName("metadata").setNumber(1)
          .setType(DescriptorProtos.FieldDescriptorProto.Type.TYPE_MESSAGE)
          .setTypeName(".tokuly.sdk.connect.StreamEnd.MetadataEntry")
          .setLabel(DescriptorProtos.FieldDescriptorProto.Label.LABEL_REPEATED)
          .setJsonName("metadata")
          .build(),
      )
      .addField(
        DescriptorProtos.FieldDescriptorProto.newBuilder()
          .setName("error").setNumber(2)
          .setType(DescriptorProtos.FieldDescriptorProto.Type.TYPE_MESSAGE)
          .setTypeName(".tokuly.sdk.connect.StreamError")
          .setLabel(DescriptorProtos.FieldDescriptorProto.Label.LABEL_OPTIONAL)
          .setJsonName("error")
          .build(),
      )
      .build()
    val file = DescriptorProtos.FileDescriptorProto.newBuilder()
      .setName("tokuly/sdk/connect_end.proto")
      .setPackage("tokuly.sdk.connect")
      .addDependency("google/protobuf/any.proto")
      .addMessageType(errorMessage)
      .addMessageType(endMessage)
      .setSyntax("proto3")
      .build()
    return Descriptors.FileDescriptor.buildFrom(
      file,
      arrayOf(ProtoAny.getDescriptor().file),
    ).findMessageTypeByName("StreamEnd")
  }
}

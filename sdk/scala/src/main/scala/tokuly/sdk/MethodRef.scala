package tokuly.sdk

import com.google.protobuf.{Descriptors, DynamicMessage}
import tokuly.sdk.generated.ServiceCatalog

/** A resolved RPC: catalog metadata joined with live protobuf descriptors.
  *
  * Resolution goes through the generated [[ServiceCatalog]] (built from
  * `sdk/catalog/rpcs.json`, i.e. from the compiler-validated IR) and the
  * embedded `FileDescriptorSet`; user code never passes raw descriptor names.
  */
final case class MethodRef(
    service: String,
    method: String,
    path: String,
    streaming: Boolean,
    requestDescriptor: Descriptors.Descriptor,
    responseDescriptor: Descriptors.Descriptor
) {
  def requireUnary(): MethodRef = {
    if (streaming)
      throw new TokulyTransportException(
        s"$service/$method is server-streaming; use the stream* API"
      )
    this
  }

  def requireStreaming(): MethodRef = {
    if (!streaming)
      throw new TokulyTransportException(
        s"$service/$method is unary; use the call* API"
      )
    this
  }

  def checkRequest(request: DynamicMessage): Unit = {
    val actual = request.getDescriptorForType.getFullName
    val expected = requestDescriptor.getFullName
    if (actual != expected)
      throw new TokulyTransportException(
        s"wrong request type for $service/$method: got $actual, want $expected"
      )
  }
}

object MethodRef {
  def resolve(service: String, method: String): MethodRef = {
    val info = ServiceCatalog
      .method(service, method)
      .getOrElse(
        throw new TokulyTransportException(s"unknown method $service/$method")
      )
    MethodRef(
      service,
      method,
      info.path,
      info.streaming,
      TokulyDescriptors.message(info.requestType),
      TokulyDescriptors.message(info.responseType)
    )
  }
}

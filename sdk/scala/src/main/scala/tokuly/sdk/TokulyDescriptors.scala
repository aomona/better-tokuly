package tokuly.sdk

import com.google.protobuf.{DescriptorProtos, Descriptors}

import scala.collection.mutable
import scala.jdk.CollectionConverters._

/** Compiler-validated protobuf schema for the whole Tokuly API surface.
  *
  * The source of truth is the `FileDescriptorSet` produced by the protobuf
  * compiler from `proto/tokuly` (committed at `sdk/ir/descriptors.bin` and
  * embedded here as a classpath resource). Nothing is parsed from `.proto`
  * text and no service or method name is matched by hand-written strings at
  * call time: requests are validated and (de)serialized through real
  * [[Descriptors.Descriptor]] instances resolved from this registry.
  */
object TokulyDescriptors {
  private val ResourcePath = "/tokuly/descriptors.bin"

  private lazy val fileSet: DescriptorProtos.FileDescriptorSet = {
    val stream = getClass.getResourceAsStream(ResourcePath)
    if (stream == null)
      throw new TokulyTransportException(
        s"descriptor resource $ResourcePath is missing from the classpath"
      )
    try DescriptorProtos.FileDescriptorSet.parseFrom(stream)
    finally stream.close()
  }

  private lazy val protosByName: Map[String, DescriptorProtos.FileDescriptorProto] =
    fileSet.getFileList.asScala.map(f => f.getName -> f).toMap

  private def buildFile(
      name: String,
      cache: mutable.Map[String, Descriptors.FileDescriptor]
  ): Descriptors.FileDescriptor =
    cache.getOrElseUpdate(
      name, {
        val proto = protosByName.getOrElse(
          name,
          throw new TokulyTransportException(s"descriptor for file $name not found")
        )
        val deps = proto.getDependencyList.asScala.map(d => buildFile(d, cache)).toArray
        Descriptors.FileDescriptor.buildFrom(proto, deps)
      }
    )

  private lazy val files: Map[String, Descriptors.FileDescriptor] = {
    val cache = mutable.Map.empty[String, Descriptors.FileDescriptor]
    protosByName.keys.foreach(name => buildFile(name, cache))
    cache.toMap
  }

  /** Fully-qualified service name -> service descriptor. */
  lazy val services: Map[String, Descriptors.ServiceDescriptor] =
    files.values.flatMap(_.getServices.asScala).map(s => s.getFullName -> s).toMap

  /** Fully-qualified message name -> message descriptor. */
  lazy val messages: Map[String, Descriptors.Descriptor] =
    files.values.flatMap { f =>
      def walk(ds: Seq[Descriptors.Descriptor], acc: List[Descriptors.Descriptor]): List[Descriptors.Descriptor] =
        ds.foldLeft(acc)((a, d) => walk(d.getNestedTypes.asScala.toSeq, d :: a))
      walk(f.getMessageTypes.asScala.toSeq, Nil)
    }.map(d => d.getFullName -> d).toMap

  /** Descriptor SHA-256 of the `FileDescriptorSet` this registry was built from. */
  lazy val descriptorSha256: String = {
    val digest = java.security.MessageDigest.getInstance("SHA-256")
    val raw = fileSet.toByteArray
    digest.update(raw)
    digest.digest().map(b => f"$b%02x").mkString
  }

  def service(fullName: String): Descriptors.ServiceDescriptor =
    services.getOrElse(
      fullName,
      throw new TokulyTransportException(s"unknown service $fullName")
    )

  def message(fullName: String): Descriptors.Descriptor =
    messages.getOrElse(
      fullName,
      throw new TokulyTransportException(s"unknown message $fullName")
    )

  def method(serviceFullName: String, methodName: String): Descriptors.MethodDescriptor = {
    val svc = service(serviceFullName)
    Option(svc.findMethodByName(methodName)).getOrElse(
      throw new TokulyTransportException(s"unknown method $serviceFullName/$methodName")
    )
  }
}

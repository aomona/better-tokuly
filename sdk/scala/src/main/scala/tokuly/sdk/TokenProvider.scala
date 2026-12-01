package tokuly.sdk

import scala.language.implicitConversions

/** Supplies the bearer token sent as `Authorization: Bearer <token>`.
  *
  * Use a plain [[String]] for a static token, an `Option[String]` when the
  * token may be absent, or a `() => Option[String]` / `() => String` function
  * that is evaluated before every request (e.g. reading from a vault or a
  * volatile cell). The SDK never refreshes or rotates tokens itself.
  */
trait TokenProvider {
  def token(): Option[String]
}

object TokenProvider {
  /** No credentials; requests are sent without an `Authorization` header. */
  val empty: TokenProvider = () => None

  implicit def fromString(value: String): TokenProvider =
    () => Option(value).filter(_.nonEmpty)

  implicit def fromOption(value: Option[String]): TokenProvider =
    () => value.filter(_.nonEmpty)

  implicit def fromFunction0Option(f: () => Option[String]): TokenProvider =
    () => f().filter(_.nonEmpty)

  implicit def fromFunction0String(f: () => String): TokenProvider =
    () => Option(f()).filter(_.nonEmpty)
}

package tokuly.sdk

/**
 * Connect RPC error codes.
 *
 * The wire name is the lower_snake_case string used in Connect JSON payloads
 * (and in [TokulyException.message] sources); [number] is the numeric code used
 * in Connect binary end-stream frames (same numbering as google.rpc.Code).
 */
public enum class ConnectCode(public val number: Int, public val wireName: String) {
  CANCELED(1, "canceled"),
  UNKNOWN(2, "unknown"),
  INVALID_ARGUMENT(3, "invalid_argument"),
  DEADLINE_EXCEEDED(4, "deadline_exceeded"),
  NOT_FOUND(5, "not_found"),
  ALREADY_EXISTS(6, "already_exists"),
  PERMISSION_DENIED(7, "permission_denied"),
  RESOURCE_EXHAUSTED(8, "resource_exhausted"),
  FAILED_PRECONDITION(9, "failed_precondition"),
  ABORTED(10, "aborted"),
  OUT_OF_RANGE(11, "out_of_range"),
  UNIMPLEMENTED(12, "unimplemented"),
  INTERNAL(13, "internal"),
  UNAVAILABLE(14, "unavailable"),
  DATA_LOSS(15, "data_loss"),
  UNAUTHENTICATED(16, "unauthenticated"),
  ;

  public companion object {
    private val byName: Map<String, ConnectCode> =
      entries.associateBy { it.wireName.lowercase() }
    private val byNumber: Map<Int, ConnectCode> =
      entries.associateBy { it.number }

    /** Parses a Connect JSON code string (case-insensitive); unknown names map to [UNKNOWN]. */
    @JvmStatic
    public fun fromWireName(name: String?): ConnectCode {
      if (name == null) return UNKNOWN
      return byName[name.lowercase()] ?: UNKNOWN
    }

    /** Parses a numeric Connect code; unknown numbers map to [UNKNOWN]. */
    @JvmStatic
    public fun fromNumber(number: Int): ConnectCode = byNumber[number] ?: UNKNOWN

    /**
     * Default mapping from an HTTP status to a Connect code, following the
     * Connect protocol's unary HTTP mapping. Used when the server (or a
     * gateway/proxy) answers with a non-Connect payload.
     */
    @JvmStatic
    public fun fromHttpStatus(status: Int): ConnectCode = when (status) {
      400 -> INVALID_ARGUMENT
      401 -> UNAUTHENTICATED
      403 -> PERMISSION_DENIED
      404 -> UNIMPLEMENTED
      408 -> DEADLINE_EXCEEDED
      409 -> ABORTED
      412 -> FAILED_PRECONDITION
      416 -> OUT_OF_RANGE
      429 -> RESOURCE_EXHAUSTED
      499 -> CANCELED
      500 -> INTERNAL
      501 -> UNIMPLEMENTED
      502 -> UNAVAILABLE
      503 -> UNAVAILABLE
      504 -> DEADLINE_EXCEEDED
      else -> if (status in 500..599) UNAVAILABLE else UNKNOWN
    }
  }
}

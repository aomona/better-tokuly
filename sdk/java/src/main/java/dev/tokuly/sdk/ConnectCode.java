package dev.tokuly.sdk;

/**
 * Connect RPC error codes shared by every Tokuly SDK.
 *
 * <p>See https://connectrpc.com/docs/protocol/#error-codes. Unknown wire
 * values are preserved as {@link #UNKNOWN} via {@link #fromString(String)};
 * the raw string is available on {@link TokulyApiException#getCodeName()}.
 */
public enum ConnectCode {
    CANCELED("canceled", 499),
    UNKNOWN("unknown", 500),
    INVALID_ARGUMENT("invalid_argument", 400),
    DEADLINE_EXCEEDED("deadline_exceeded", 504),
    NOT_FOUND("not_found", 404),
    ALREADY_EXISTS("already_exists", 409),
    PERMISSION_DENIED("permission_denied", 403),
    RESOURCE_EXHAUSTED("resource_exhausted", 429),
    FAILED_PRECONDITION("failed_precondition", 400),
    ABORTED("aborted", 409),
    OUT_OF_RANGE("out_of_range", 400),
    UNIMPLEMENTED("unimplemented", 404),
    INTERNAL("internal", 400),
    UNAVAILABLE("unavailable", 503),
    DATA_LOSS("data_loss", 500),
    UNAUTHENTICATED("unauthenticated", 401);

    private final String wireName;
    private final int httpStatus;

    ConnectCode(String wireName, int httpStatus) {
        this.wireName = wireName;
        this.httpStatus = httpStatus;
    }

    /** Connect wire name, e.g. {@code "resource_exhausted"}. */
    public String wireName() {
        return wireName;
    }

    /** Suggested HTTP status for this code. */
    public int httpStatus() {
        return httpStatus;
    }

    /** Parses a wire code name; returns {@link #UNKNOWN} for null/blank/unknown input. */
    public static ConnectCode fromString(String name) {
        if (name == null) {
            return UNKNOWN;
        }
        String n = name.trim();
        for (ConnectCode c : values()) {
            if (c.wireName.equalsIgnoreCase(n)) {
                return c;
            }
        }
        return UNKNOWN;
    }

    /**
     * Fallback mapping from HTTP status to Connect code, per the Connect
     * specification, used when the error body carries no usable code.
     */
    public static ConnectCode fromHttpStatus(int httpStatus) {
        switch (httpStatus) {
            case 400: return INTERNAL;
            case 401: return UNAUTHENTICATED;
            case 403: return PERMISSION_DENIED;
            case 404: return UNIMPLEMENTED;
            case 429:
            case 502:
            case 503:
            case 504: return UNAVAILABLE;
            default: return UNKNOWN;
        }
    }
}

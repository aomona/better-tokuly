package dev.tokuly.sdk;

import java.util.ArrayList;
import java.util.Collections;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

/**
 * Failure of a Tokuly Connect RPC.
 *
 * <p>Preserves everything the wire carries so callers can branch on it:
 * HTTP status, Connect {@code code}/{@code message}/{@code details},
 * response metadata (headers), the machine-readable {@code x-tokuly-error}
 * reason, and non-JSON gateway bodies as raw text.
 */
public class TokulyApiException extends RuntimeException {
    private final int httpStatus;
    private final ConnectCode code;
    private final String codeName;
    private final List<String> detailsJson;
    private final Map<String, List<String>> metadata;
    private final String tokulyReason;
    private final String rawBody;

    public TokulyApiException(int httpStatus, ConnectCode code, String codeName,
            String message, List<String> detailsJson,
            Map<String, List<String>> metadata, String tokulyReason, String rawBody) {
        super(message != null ? message : "");
        this.httpStatus = httpStatus;
        this.code = code != null ? code : ConnectCode.UNKNOWN;
        this.codeName = codeName != null ? codeName : this.code.wireName();
        this.detailsJson = detailsJson != null
                ? Collections.unmodifiableList(new ArrayList<>(detailsJson))
                : Collections.emptyList();
        this.metadata = metadata != null
                ? Collections.unmodifiableMap(new LinkedHashMap<>(metadata))
                : Collections.emptyMap();
        this.tokulyReason = tokulyReason;
        this.rawBody = rawBody;
    }

    /** HTTP status of the RPC response. */
    public int getHttpStatus() {
        return httpStatus;
    }

    /** Connect error code (best effort; {@link ConnectCode#UNKNOWN} when absent). */
    public ConnectCode getCode() {
        return code;
    }

    /** Raw Connect code string from the wire, e.g. {@code "resource_exhausted"}. */
    public String getCodeName() {
        return codeName;
    }

    /**
     * Raw JSON of each {@code details} entry (proto-JSON encoded
     * {@code google.protobuf.Any} values), in wire order.
     */
    public List<String> getDetailsJson() {
        return detailsJson;
    }

    /** Response headers/metadata with lower-cased names. */
    public Map<String, List<String>> getMetadata() {
        return metadata;
    }

    /** First response header value for {@code name} (case-insensitive), or null. */
    public String firstMetadata(String name) {
        if (name == null) {
            return null;
        }
        List<String> v = metadata.get(name.toLowerCase(java.util.Locale.ROOT));
        return (v == null || v.isEmpty()) ? null : v.get(0);
    }

    /**
     * Machine-readable failure reason from the {@code x-tokuly-error}
     * response header, e.g. {@code "RATE_LIMITED"}, or null when absent.
     */
    public String getTokulyReason() {
        return tokulyReason;
    }

    /** Raw body text for non-JSON (gateway) errors, or null for Connect JSON errors. */
    public String getRawBody() {
        return rawBody;
    }

    @Override
    public String toString() {
        return "TokulyApiException{httpStatus=" + httpStatus
                + ", code=" + codeName
                + ", message=" + getMessage()
                + (tokulyReason != null ? ", reason=" + tokulyReason : "")
                + "}";
    }
}

package dev.tokuly.sdk.internal;

import com.google.gson.JsonArray;
import com.google.gson.JsonElement;
import com.google.gson.JsonObject;
import com.google.gson.JsonParser;
import dev.tokuly.sdk.ConnectCode;
import dev.tokuly.sdk.TokulyApiException;

import java.io.EOFException;
import java.io.IOException;
import java.io.InputStream;
import java.io.OutputStream;
import java.net.http.HttpHeaders;
import java.nio.charset.StandardCharsets;
import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Locale;
import java.util.Map;

/**
 * Connect protocol framing and error-body helpers shared by the client and
 * the streaming iterator.
 *
 * <p>Envelope layout (both directions): 1 flag byte, 4-byte big-endian
 * length, payload. Flag {@code 0x02} marks the end-stream envelope whose
 * payload is always the JSON {@code EndStreamResponse}, even for the binary
 * {@code application/connect+proto} codec.
 */
public final class ConnectIo {
    public static final byte FLAG_DATA = 0x00;
    public static final byte FLAG_END_STREAM = 0x02;

    public static final String CONNECT_PROTOCOL_VERSION = "1";
    public static final String HEADER_PROTOCOL_VERSION = "Connect-Protocol-Version";
    public static final String HEADER_TIMEOUT_MS = "Connect-Timeout-Ms";
    public static final String HEADER_TOKULY_ERROR = "x-tokuly-error";
    public static final String HEADER_TOKULY_CLIENT = "x-tokuly-client";

    public static final String UNARY_PROTO = "application/proto";
    public static final String UNARY_JSON = "application/json";
    public static final String STREAM_PROTO = "application/connect+proto";
    public static final String STREAM_JSON = "application/connect+json";

    private ConnectIo() {
    }

    /** Envelope read from a streaming response body; null only on clean EOF. */
    public static final class Envelope {
        public final byte flags;
        public final byte[] data;

        Envelope(byte flags, byte[] data) {
            this.flags = flags;
            this.data = data;
        }

        public boolean isEndStream() {
            return (flags & FLAG_END_STREAM) == FLAG_END_STREAM;
        }
    }

    public static void writeEnvelope(OutputStream out, byte flags, byte[] payload) throws IOException {
        out.write(flags & 0xFF);
        int len = payload.length;
        out.write((len >>> 24) & 0xFF);
        out.write((len >>> 16) & 0xFF);
        out.write((len >>> 8) & 0xFF);
        out.write(len & 0xFF);
        out.write(payload);
    }

    /** Reads one envelope; returns null on clean EOF before any header byte. */
    public static Envelope readEnvelope(InputStream in) throws IOException {
        int flag = in.read();
        if (flag < 0) {
            return null;
        }
        byte[] lenBuf = readFully(in, 4);
        int len = ((lenBuf[0] & 0xFF) << 24)
                | ((lenBuf[1] & 0xFF) << 16)
                | ((lenBuf[2] & 0xFF) << 8)
                | (lenBuf[3] & 0xFF);
        if (len < 0) {
            throw new IOException("connect: negative envelope length");
        }
        byte[] data = readFully(in, len);
        return new Envelope((byte) flag, data);
    }

    private static byte[] readFully(InputStream in, int len) throws IOException {
        byte[] buf = new byte[len];
        int off = 0;
        while (off < len) {
            int n = in.read(buf, off, len - off);
            if (n < 0) {
                throw new EOFException("connect: truncated envelope (want " + len + " bytes, got " + off + ")");
            }
            off += n;
        }
        return buf;
    }

    /** Lower-cased multi-map view of response headers. */
    public static Map<String, List<String>> headerMap(HttpHeaders headers) {
        Map<String, List<String>> out = new LinkedHashMap<>();
        for (Map.Entry<String, List<String>> e : headers.map().entrySet()) {
            out.put(e.getKey().toLowerCase(Locale.ROOT), new ArrayList<>(e.getValue()));
        }
        return out;
    }

    public static String firstHeader(Map<String, List<String>> headers, String name) {
        if (headers == null || name == null) {
            return null;
        }
        List<String> v = headers.get(name.toLowerCase(Locale.ROOT));
        return (v == null || v.isEmpty()) ? null : v.get(0);
    }

    private static String contentTypeOf(Map<String, List<String>> headers) {
        String ct = firstHeader(headers, "content-type");
        return ct == null ? "" : ct.toLowerCase(Locale.ROOT);
    }

    /** Builds the exception for a failed unary RPC from status/headers/body. */
    public static TokulyApiException unaryError(int httpStatus,
            Map<String, List<String>> headers, byte[] body) {
        String reason = firstHeader(headers, HEADER_TOKULY_ERROR);
        String text = body == null ? "" : new String(body, StandardCharsets.UTF_8);
        if (contentTypeOf(headers).contains("json")) {
            try {
                JsonElement el = JsonParser.parseString(text.isEmpty() ? "{}" : text);
                if (el.isJsonObject()) {
                    JsonObject obj = el.getAsJsonObject();
                    String codeName = obj.has("code") && obj.get("code").isJsonPrimitive()
                            ? obj.get("code").getAsString() : null;
                    String message = obj.has("message") && obj.get("message").isJsonPrimitive()
                            ? obj.get("message").getAsString() : null;
                    List<String> details = new ArrayList<>();
                    if (obj.has("details") && obj.get("details").isJsonArray()) {
                        JsonArray arr = obj.getAsJsonArray("details");
                        for (JsonElement d : arr) {
                            details.add(d.toString());
                        }
                    }
                    ConnectCode code = codeName != null
                            ? ConnectCode.fromString(codeName)
                            : ConnectCode.fromHttpStatus(httpStatus);
                    if (code == ConnectCode.UNKNOWN) {
                        code = ConnectCode.fromHttpStatus(httpStatus);
                    }
                    return new TokulyApiException(httpStatus, code, codeName,
                            message != null ? message : "", details, headers, reason, null);
                }
            } catch (RuntimeException ignored) {
                // fall through to the raw-body form below
            }
        }
        ConnectCode code = ConnectCode.fromHttpStatus(httpStatus);
        return new TokulyApiException(httpStatus, code, code.wireName(),
                text, List.of(), headers, reason, text);
    }

    /**
     * Parses an end-stream payload (always JSON). Returns null when the
     * stream ended without an error; otherwise the failure to raise.
     */
    public static TokulyApiException endStreamError(int httpStatus,
            Map<String, List<String>> headers, byte[] payload) {
        String text = payload == null ? "{}" : new String(payload, StandardCharsets.UTF_8);
        String reason = firstHeader(headers, HEADER_TOKULY_ERROR);
        try {
            JsonElement el = JsonParser.parseString(text.isEmpty() ? "{}" : text);
            if (el.isJsonObject()) {
                JsonObject obj = el.getAsJsonObject();
                JsonElement err = obj.has("error") ? obj.get("error") : null;
                if (err == null || err.isJsonNull()) {
                    return null;
                }
                if (err.isJsonObject()) {
                    JsonObject e = err.getAsJsonObject();
                    String codeName = e.has("code") && e.get("code").isJsonPrimitive()
                            ? e.get("code").getAsString() : null;
                    String message = e.has("message") && e.get("message").isJsonPrimitive()
                            ? e.get("message").getAsString() : null;
                    List<String> details = new ArrayList<>();
                    if (e.has("details") && e.get("details").isJsonArray()) {
                        for (JsonElement d : e.getAsJsonArray("details")) {
                            details.add(d.toString());
                        }
                    }
                    ConnectCode code = codeName != null
                            ? ConnectCode.fromString(codeName)
                            : ConnectCode.fromHttpStatus(httpStatus);
                    if (code == ConnectCode.UNKNOWN) {
                        code = ConnectCode.fromHttpStatus(httpStatus);
                    }
                    return new TokulyApiException(httpStatus, code, codeName,
                            message != null ? message : "", details, headers, reason, null);
                }
            }
        } catch (RuntimeException ignored) {
            // fall through
        }
        return new TokulyApiException(httpStatus, ConnectCode.UNKNOWN, "unknown",
                "connect: malformed end-stream payload: " + text,
                List.of(), headers, reason, text);
    }
}

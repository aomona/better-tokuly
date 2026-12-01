package dev.tokuly.sdk;

import com.google.protobuf.CodedInputStream;
import com.google.protobuf.Message;
import com.google.protobuf.Parser;
import com.google.protobuf.TypeRegistry;
import com.google.protobuf.util.JsonFormat;
import dev.tokuly.sdk.internal.ConnectIo;

import java.io.IOException;
import java.io.InputStream;
import java.util.ArrayDeque;
import java.util.Iterator;
import java.util.List;
import java.util.Map;
import java.util.NoSuchElementException;
import java.util.Queue;

/**
 * Incrementally decoded Connect server-streaming response.
 *
 * <p>Envelopes are pulled from the HTTP body on demand: messages already
 * consumed never wait for the end-stream frame, so this is a genuine stream
 * API rather than a buffer-everything-then-iterate wrapper. Use it in a
 * for-each loop or drain it with {@link #collect()}.
 *
 * <pre>{@code
 * try (TokulyStream<Resp> s = client.serverStreaming(path, req, Resp.parser())) {
 *     for (Resp m : s) {
 *         handle(m);
 *     }
 * }
 * }</pre>
 */
public final class TokulyStream<T> implements Iterable<T>, Iterator<T>, AutoCloseable {
    /** Decodes one data-frame payload into a message. */
    public interface FrameDecoder<T> {
        T decode(byte[] payload) throws Exception;
    }

    /** Binary-protobuf frame decoder for a generated message parser. */
    public static <T extends Message> FrameDecoder<T> binaryDecoder(Parser<T> parser) {
        return parser::parseFrom;
    }

    /** protoJSON frame decoder for a generated message parser. */
    public static <T extends Message> FrameDecoder<T> jsonDecoder(Parser<T> parser) {
        return jsonDecoder(parser, TypeRegistry.getEmptyTypeRegistry());
    }

    /** protoJSON frame decoder with a type registry (for {@code Any} fields). */
    public static <T extends Message> FrameDecoder<T> jsonDecoder(
            Parser<T> parser, TypeRegistry registry) {
        return payload -> {
            String json = new String(payload, java.nio.charset.StandardCharsets.UTF_8);
            Message defaultInstance = (Message) parser.parsePartialFrom(
                    CodedInputStream.newInstance(new byte[0]));
            Message.Builder builder = defaultInstance.newBuilderForType();
            JsonFormat.parser().ignoringUnknownFields().usingTypeRegistry(registry)
                    .merge(json, builder);
            @SuppressWarnings("unchecked")
            T out = (T) builder.build();
            return out;
        };
    }

    private final InputStream body;
    private final FrameDecoder<T> decoder;
    private final Map<String, List<String>> headers;
    private final int httpStatus;
    private final Queue<T> pending = new ArrayDeque<>();
    private boolean finished;
    private TokulyApiException failure;

    TokulyStream(InputStream body, FrameDecoder<T> decoder,
            int httpStatus, Map<String, List<String>> headers) {
        this.body = body;
        this.decoder = decoder;
        this.httpStatus = httpStatus;
        this.headers = headers;
    }

    /** Response headers of the streaming RPC. */
    public Map<String, List<String>> headers() {
        return headers;
    }

    @Override
    public Iterator<T> iterator() {
        return this;
    }

    @Override
    public boolean hasNext() {
        if (failure != null) {
            throw failure;
        }
        if (!pending.isEmpty()) {
            return true;
        }
        if (finished) {
            return false;
        }
        pump();
        if (failure != null) {
            throw failure;
        }
        return !pending.isEmpty();
    }

    @Override
    public T next() {
        if (!hasNext()) {
            throw new NoSuchElementException("stream ended");
        }
        return pending.poll();
    }

    /** Drains the stream into a list (use with care on unbounded streams). */
    public java.util.ArrayList<T> collect() {
        java.util.ArrayList<T> out = new java.util.ArrayList<>();
        forEachRemaining(out::add);
        return out;
    }

    private void pump() {
        try {
            while (!finished && pending.isEmpty() && failure == null) {
                ConnectIo.Envelope env = ConnectIo.readEnvelope(body);
                if (env == null) {
                    failure = new TokulyApiException(httpStatus, ConnectCode.UNKNOWN, "unknown",
                            "connect: stream closed without end-stream frame",
                            List.of(), headers, null, null);
                    return;
                }
                if (env.isEndStream()) {
                    finished = true;
                    failure = ConnectIo.endStreamError(httpStatus, headers, env.data);
                    return;
                }
                try {
                    pending.add(decoder.decode(env.data));
                } catch (Exception e) {
                    failure = new TokulyApiException(httpStatus, ConnectCode.UNKNOWN, "unknown",
                            "connect: failed to decode stream message: " + e.getMessage(),
                            List.of(), headers, null, null);
                    return;
                }
            }
        } catch (IOException e) {
            failure = new TokulyApiException(httpStatus, ConnectCode.UNAVAILABLE,
                    ConnectCode.UNAVAILABLE.wireName(),
                    "connect: stream read failed: " + e.getMessage(),
                    List.of(), headers, null, null);
        }
    }

    /**
     * Cancels the stream and releases the HTTP connection. Safe to call
     * multiple times and after full consumption.
     */
    @Override
    public void close() {
        finished = true;
        try {
            body.close();
        } catch (IOException ignored) {
            // best effort
        }
    }

    /** True once the end-stream frame (or a failure) has been observed. */
    public boolean isFinished() {
        return finished;
    }
}

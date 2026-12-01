package dev.tokuly.sdk;

import com.google.protobuf.Message;
import com.google.protobuf.MessageLite;
import com.google.protobuf.Parser;
import com.google.protobuf.TypeRegistry;
import com.google.protobuf.util.JsonFormat;
import dev.tokuly.sdk.internal.ConnectIo;

import java.io.ByteArrayOutputStream;
import java.io.IOException;
import java.io.InputStream;
import java.lang.reflect.Constructor;
import java.net.URI;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
import java.nio.charset.StandardCharsets;
import java.time.Duration;
import java.util.List;
import java.util.Map;
import java.util.concurrent.CompletableFuture;
import java.util.concurrent.ConcurrentHashMap;
import java.util.concurrent.CompletionException;

/**
 * Typed Tokuly API client over the Connect protocol.
 *
 * <p>Unary RPCs use {@code POST {baseUrl}/{service}/{method}} with the
 * {@code application/proto} codec by default ({@code application/json}
 * protoJSON when {@link TokulyClientOptions.Builder#useBinaryFormat(boolean)
 * useBinaryFormat(false)} is set). Server-streaming RPCs use the
 * {@code application/connect+proto} (or {@code +json}) envelope framing and
 * are decoded incrementally into {@link TokulyStream}.
 *
 * <p>Generated per-service clients (see {@code dev.tokuly.sdk.client.*})
 * take this client in their constructor:
 *
 * <pre>{@code
 * TokulyClient client = TokulyClientOptions.baseUrl("https://api.tokuly.example")
 *         .accessToken("token")
 *         .buildClient();
 * AuthServiceClient auth = new AuthServiceClient(client);
 * AuthResponse res = auth.signIn(SignInRequest.newBuilder().setIdentifier("alice").build());
 * }</pre>
 */
public final class TokulyClient implements AutoCloseable {
    private final TokulyClientOptions options;
    private final HttpClient http;
    private final TypeRegistry typeRegistry;
    private final ConcurrentHashMap<Class<?>, Object> services = new ConcurrentHashMap<>();

    /** Creates a client with default HTTP settings. */
    public TokulyClient(TokulyClientOptions options) {
        this(options, HttpClient.newBuilder()
                .connectTimeout(options.timeout())
                .followRedirects(HttpClient.Redirect.NEVER)
                .build());
    }

    /** Creates a client over a caller-supplied {@link HttpClient}. */
    public TokulyClient(TokulyClientOptions options, HttpClient http) {
        if (options == null) {
            throw new NullPointerException("options");
        }
        if (http == null) {
            throw new NullPointerException("http");
        }
        this.options = options;
        this.http = http;
        this.typeRegistry = buildTypeRegistry();
    }

    private static TypeRegistry buildTypeRegistry() {
        TypeRegistry.Builder b = TypeRegistry.newBuilder();
        for (ServiceRegistry.MethodDescriptor md : ServiceRegistry.all().values()) {
            b.add(md.requestPrototype.getDescriptorForType());
            b.add(md.responsePrototype.getDescriptorForType());
        }
        return b.build();
    }

    /** The options this client was built with. */
    public TokulyClientOptions options() {
        return options;
    }

    /**
     * Returns a cached generated service client, e.g.
     * {@code client.service(AuthServiceClient.class)}.
     */
    @SuppressWarnings("unchecked")
    public <T> T service(Class<T> clientClass) {
        return (T) services.computeIfAbsent(clientClass, cls -> {
            try {
                Constructor<?> c = cls.getConstructor(TokulyClient.class);
                return c.newInstance(this);
            } catch (ReflectiveOperationException e) {
                throw new IllegalArgumentException(
                        "service client must expose a public (" + getClass().getSimpleName()
                                + ") constructor: " + cls.getName(), e);
            }
        });
    }

    private HttpRequest.Builder baseRequest(String path) {
        HttpRequest.Builder b = HttpRequest.newBuilder()
                .uri(URI.create(options.baseUrl() + path))
                .timeout(options.timeout())
                .header(ConnectIo.HEADER_PROTOCOL_VERSION, ConnectIo.CONNECT_PROTOCOL_VERSION);
        long timeoutMs = Math.max(1L, options.timeout().toMillis());
        b.header(ConnectIo.HEADER_TIMEOUT_MS, Long.toString(timeoutMs));
        String token = options.resolveAccessToken();
        if (token != null && !token.isEmpty()) {
            b.header("Authorization", "Bearer " + token);
        }
        if (options.clientPlatform() != null && !options.clientPlatform().isEmpty()) {
            b.header(ConnectIo.HEADER_TOKULY_CLIENT, options.clientPlatform());
        }
        for (Map.Entry<String, String> e : options.headers().entrySet()) {
            b.header(e.getKey(), e.getValue());
        }
        return b;
    }

    private byte[] encodeRequest(MessageLite request) throws TokulyApiException {
        try {
            if (options.useBinaryFormat()) {
                return request.toByteArray();
            }
            String json = jsonPrinter().print((Message) request);
            return json.getBytes(StandardCharsets.UTF_8);
        } catch (Exception e) {
            throw new TokulyApiException(0, ConnectCode.INVALID_ARGUMENT,
                    ConnectCode.INVALID_ARGUMENT.wireName(),
                    "tokuly: failed to serialize request: " + e.getMessage(),
                    List.of(), Map.of(), null, null);
        }
    }

    private JsonFormat.Printer jsonPrinter() {
        return JsonFormat.printer().omittingInsignificantWhitespace().usingTypeRegistry(typeRegistry);
    }

    private JsonFormat.Parser jsonParser() {
        return JsonFormat.parser().ignoringUnknownFields().usingTypeRegistry(typeRegistry);
    }

    private <ResT extends Message> ResT decodeJsonResponse(byte[] body,
            Parser<ResT> parser) throws TokulyApiException {
        try {
            String json = new String(body, StandardCharsets.UTF_8);
            // parsePartialFrom on empty input yields the default instance
            // without tripping required-field checks.
            Message defaultInstance = (Message) parser.parsePartialFrom(
                    com.google.protobuf.CodedInputStream.newInstance(new byte[0]));
            Message.Builder builder = defaultInstance.newBuilderForType();
            jsonParser().merge(json, builder);
            @SuppressWarnings("unchecked")
            ResT out = (ResT) builder.build();
            return out;
        } catch (TokulyApiException e) {
            throw e;
        } catch (Exception e) {
            throw new TokulyApiException(200, ConnectCode.UNKNOWN, "unknown",
                    "tokuly: failed to decode JSON response: " + e.getMessage(),
                    List.of(), Map.of(), null, null);
        }
    }

    /**
     * Performs a unary RPC and returns the decoded response message.
     *
     * @throws TokulyApiException on Connect errors, gateway errors and
     *         transport/decode failures
     */
    public <ReqT extends MessageLite, ResT extends Message> ResT unary(
            String path, ReqT request, Parser<ResT> parser) throws TokulyApiException {
        byte[] payload = encodeRequest(request);
        String contentType = options.useBinaryFormat() ? ConnectIo.UNARY_PROTO : ConnectIo.UNARY_JSON;
        HttpRequest req = baseRequest(path)
                .header("Content-Type", contentType)
                .header("Accept", contentType)
                .POST(HttpRequest.BodyPublishers.ofByteArray(payload))
                .build();
        HttpResponse<byte[]> res;
        try {
            res = http.send(req, HttpResponse.BodyHandlers.ofByteArray());
        } catch (java.net.http.HttpTimeoutException e) {
            throw new TokulyApiException(0, ConnectCode.DEADLINE_EXCEEDED,
                    ConnectCode.DEADLINE_EXCEEDED.wireName(),
                    "tokuly: RPC timed out: " + e.getMessage(), List.of(), Map.of(), null, null);
        } catch (IOException | InterruptedException e) {
            if (e instanceof InterruptedException) {
                Thread.currentThread().interrupt();
            }
            throw new TokulyApiException(0, ConnectCode.UNAVAILABLE,
                    ConnectCode.UNAVAILABLE.wireName(),
                    "tokuly: transport failed: " + e.getMessage(), List.of(), Map.of(), null, null);
        }
        Map<String, List<String>> headers = ConnectIo.headerMap(res.headers());
        if (res.statusCode() == 200) {
            if (options.useBinaryFormat()) {
                return decodeBinary(res.body(), parser);
            }
            return decodeJsonResponse(res.body(), parser);
        }
        throw ConnectIo.unaryError(res.statusCode(), headers, res.body());
    }

    private static <ResT extends Message> ResT decodeBinary(byte[] body,
            Parser<ResT> parser) throws TokulyApiException {
        try {
            return parser.parseFrom(body);
        } catch (Exception e) {
            throw new TokulyApiException(200, ConnectCode.UNKNOWN, "unknown",
                    "tokuly: failed to decode response: " + e.getMessage(),
                    List.of(), Map.of(), null, null);
        }
    }

    /** Async variant of {@link #unary(String, MessageLite, Parser)}. */
    public <ReqT extends MessageLite, ResT extends Message> CompletableFuture<ResT> unaryAsync(
            String path, ReqT request, Parser<ResT> parser) {
        byte[] payload;
        try {
            payload = encodeRequest(request);
        } catch (TokulyApiException e) {
            CompletableFuture<ResT> failed = new CompletableFuture<>();
            failed.completeExceptionally(e);
            return failed;
        }
        String contentType = options.useBinaryFormat() ? ConnectIo.UNARY_PROTO : ConnectIo.UNARY_JSON;
        HttpRequest req = baseRequest(path)
                .header("Content-Type", contentType)
                .header("Accept", contentType)
                .POST(HttpRequest.BodyPublishers.ofByteArray(payload))
                .build();
        return http.sendAsync(req, HttpResponse.BodyHandlers.ofByteArray())
                .thenApply(res -> {
                    Map<String, List<String>> headers = ConnectIo.headerMap(res.headers());
                    if (res.statusCode() == 200) {
                        if (options.useBinaryFormat()) {
                            return decodeBinary(res.body(), parser);
                        }
                        return decodeJsonResponse(res.body(), parser);
                    }
                    throw ConnectIo.unaryError(res.statusCode(), headers, res.body());
                });
    }

    /**
     * Starts a server-streaming RPC. The request is sent immediately; response
     * envelopes are decoded incrementally as the returned {@link TokulyStream}
     * is consumed. Closing the stream cancels the RPC.
     *
     * @throws TokulyApiException when the request cannot be sent or the
     *         server rejects the RPC before streaming starts
     */
    public <ReqT extends MessageLite, ResT extends Message> TokulyStream<ResT> serverStreaming(
            String path, ReqT request, Parser<ResT> parser) throws TokulyApiException {
        byte[] payload = encodeRequest(request);
        ByteArrayOutputStream framed = new ByteArrayOutputStream(payload.length + 16);
        try {
            ConnectIo.writeEnvelope(framed, ConnectIo.FLAG_DATA, payload);
            ConnectIo.writeEnvelope(framed, ConnectIo.FLAG_END_STREAM, new byte[0]);
        } catch (IOException e) {
            throw new TokulyApiException(0, ConnectCode.INTERNAL,
                    ConnectCode.INTERNAL.wireName(),
                    "tokuly: failed to frame stream request: " + e.getMessage(),
                    List.of(), Map.of(), null, null);
        }
        String contentType = options.useBinaryFormat() ? ConnectIo.STREAM_PROTO : ConnectIo.STREAM_JSON;
        HttpRequest req = baseRequest(path)
                .header("Content-Type", contentType)
                .header("Accept", contentType)
                .POST(HttpRequest.BodyPublishers.ofByteArray(framed.toByteArray()))
                .build();
        HttpResponse<InputStream> res;
        try {
            res = http.send(req, HttpResponse.BodyHandlers.ofInputStream());
        } catch (java.net.http.HttpTimeoutException e) {
            throw new TokulyApiException(0, ConnectCode.DEADLINE_EXCEEDED,
                    ConnectCode.DEADLINE_EXCEEDED.wireName(),
                    "tokuly: RPC timed out: " + e.getMessage(), List.of(), Map.of(), null, null);
        } catch (IOException | InterruptedException e) {
            if (e instanceof InterruptedException) {
                Thread.currentThread().interrupt();
            }
            throw new TokulyApiException(0, ConnectCode.UNAVAILABLE,
                    ConnectCode.UNAVAILABLE.wireName(),
                    "tokuly: transport failed: " + e.getMessage(), List.of(), Map.of(), null, null);
        }
        Map<String, List<String>> headers = ConnectIo.headerMap(res.headers());
        if (res.statusCode() != 200) {
            byte[] body;
            try (InputStream in = res.body()) {
                body = in.readAllBytes();
            } catch (IOException e) {
                body = new byte[0];
            }
            throw ConnectIo.unaryError(res.statusCode(), headers, body);
        }
        TokulyStream.FrameDecoder<ResT> decoder = options.useBinaryFormat()
                ? TokulyStream.binaryDecoder(parser)
                : TokulyStream.jsonDecoder(parser, typeRegistry);
        return new TokulyStream<>(res.body(), decoder, res.statusCode(), headers);
    }

    /**
     * Low-level escape hatch: performs a unary RPC with a protoJSON request
     * body and returns the protoJSON response body. Prefer the generated
     * typed clients for schema-checked calls.
     */
    public String invokeJson(String path, String protoJsonRequest) throws TokulyApiException {
        byte[] payload = protoJsonRequest == null
                ? new byte[0]
                : protoJsonRequest.getBytes(StandardCharsets.UTF_8);
        HttpRequest req = baseRequest(path)
                .header("Content-Type", ConnectIo.UNARY_JSON)
                .header("Accept", ConnectIo.UNARY_JSON)
                .POST(HttpRequest.BodyPublishers.ofByteArray(payload))
                .build();
        HttpResponse<byte[]> res;
        try {
            res = http.send(req, HttpResponse.BodyHandlers.ofByteArray());
        } catch (java.net.http.HttpTimeoutException e) {
            throw new TokulyApiException(0, ConnectCode.DEADLINE_EXCEEDED,
                    ConnectCode.DEADLINE_EXCEEDED.wireName(),
                    "tokuly: RPC timed out: " + e.getMessage(), List.of(), Map.of(), null, null);
        } catch (IOException | InterruptedException e) {
            if (e instanceof InterruptedException) {
                Thread.currentThread().interrupt();
            }
            throw new TokulyApiException(0, ConnectCode.UNAVAILABLE,
                    ConnectCode.UNAVAILABLE.wireName(),
                    "tokuly: transport failed: " + e.getMessage(), List.of(), Map.of(), null, null);
        }
        Map<String, List<String>> headers = ConnectIo.headerMap(res.headers());
        if (res.statusCode() == 200) {
            return new String(res.body(), StandardCharsets.UTF_8);
        }
        throw ConnectIo.unaryError(res.statusCode(), headers, res.body());
    }

    /** Unwraps a failed async RPC, rethrowing the {@link TokulyApiException} as-is. */
    public static <T> T join(CompletableFuture<T> future) {
        try {
            return future.join();
        } catch (CompletionException e) {
            if (e.getCause() instanceof TokulyApiException) {
                throw (TokulyApiException) e.getCause();
            }
            throw e;
        }
    }

    @Override
    public void close() {
        // HttpClient holds no hard resources per client in the JDK (daemon
        // threads + pooled connections); nothing to shut down explicitly.
    }
}

package dev.tokuly.sdk;

import com.google.protobuf.Message;
import com.google.protobuf.util.JsonFormat;
import com.sun.net.httpserver.HttpExchange;
import com.sun.net.httpserver.HttpServer;
import dev.tokuly.sdk.internal.ConnectIo;
import tokuly.ask.v1.Ask;
import tokuly.geo.v1.Geo;
import tokuly.identity.v1.Identity;
import tokuly.social.v1.Social;
import tokuly.spaces.v1.Spaces;
import tokuly.stamp.v1.StampOuterClass;

import java.io.ByteArrayOutputStream;
import java.io.IOException;
import java.io.OutputStream;
import java.net.InetSocketAddress;
import java.nio.charset.StandardCharsets;
import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.concurrent.ConcurrentHashMap;
import java.util.concurrent.Executors;
import java.util.function.BiFunction;

/**
 * In-process HTTP mock implementing the language-neutral contract vectors
 * from {@code sdk/contract/cases.json} without any real Tokuly credentials.
 *
 * <p>Unary handlers answer in the codec of the request (binary protobuf vs
 * protoJSON) so both client modes are verified against the same vectors.
 */
final class MockContractServer implements AutoCloseable {
    /** One recorded inbound request. */
    static final class RecordedRequest {
        final String method;
        final String path;
        final Map<String, List<String>> headers;
        final byte[] body;
        final String contentType;

        RecordedRequest(String method, String path, Map<String, List<String>> headers,
                byte[] body, String contentType) {
            this.method = method;
            this.path = path;
            this.headers = headers;
            this.body = body;
            this.contentType = contentType;
        }

        String bodyText() {
            return new String(body, StandardCharsets.UTF_8);
        }

        String firstHeader(String name) {
            List<String> v = headers.get(name.toLowerCase(Locale.ROOT));
            return (v == null || v.isEmpty()) ? null : v.get(0);
        }
    }

    private final HttpServer server;
    private final Map<String, BiFunction<RecordedRequest, HttpExchange, Void>> routes =
            new ConcurrentHashMap<>();
    private volatile RecordedRequest last;

    MockContractServer() throws IOException {
        server = HttpServer.create(new InetSocketAddress("127.0.0.1", 0), 0);
        server.setExecutor(Executors.newCachedThreadPool());
        registerRoutes();
        server.createContext("/", this::dispatch);
        server.start();
    }

    int port() {
        return server.getAddress().getPort();
    }

    String baseUrl() {
        return "http://127.0.0.1:" + port();
    }

    RecordedRequest lastRequest() {
        return last;
    }

    private void dispatch(HttpExchange ex) throws IOException {
        byte[] body = ex.getRequestBody().readAllBytes();
        Map<String, List<String>> headers = new LinkedHashMap<>();
        ex.getRequestHeaders().forEach((k, v) ->
                headers.put(k.toLowerCase(Locale.ROOT), new ArrayList<>(v)));
        String ct = first(headers, "content-type");
        RecordedRequest req = new RecordedRequest(ex.getRequestMethod(), ex.getRequestURI().getPath(),
                headers, body, ct == null ? "" : ct);
        last = req;
        BiFunction<RecordedRequest, HttpExchange, Void> h = routes.get(req.path);
        try {
            if (h == null) {
                send(ex, 404, "application/json",
                        "{\"code\":\"unimplemented\",\"message\":\"no mock route\"}".getBytes(StandardCharsets.UTF_8),
                        Map.of());
            } else {
                h.apply(req, ex);
            }
        } catch (RuntimeException e) {
            byte[] msg = ("mock failure: " + e.getMessage()).getBytes(StandardCharsets.UTF_8);
            send(ex, 500, "text/plain", msg, Map.of());
        } finally {
            ex.close();
        }
    }

    private static String first(Map<String, List<String>> headers, String name) {
        List<String> v = headers.get(name);
        return (v == null || v.isEmpty()) ? null : v.get(0);
    }

    private static boolean isJson(RecordedRequest req) {
        return req.contentType.toLowerCase(Locale.ROOT).contains("json");
    }

    private static byte[] encode(Message msg, boolean json) throws IOException {
        if (json) {
            try {
                return JsonFormat.printer().print(msg).getBytes(StandardCharsets.UTF_8);
            } catch (Exception e) {
                throw new IOException(e);
            }
        }
        return msg.toByteArray();
    }

    private static void send(HttpExchange ex, int status, String contentType,
            byte[] body, Map<String, String> extra) throws IOException {
        ex.getResponseHeaders().set("Content-Type", contentType);
        extra.forEach((k, v) -> ex.getResponseHeaders().set(k, v));
        ex.sendResponseHeaders(status, body.length);
        try (OutputStream out = ex.getResponseBody()) {
            out.write(body);
        }
    }

    private void unary(RecordedRequest req, HttpExchange ex, Message response) throws IOException {
        boolean json = isJson(req);
        send(ex, 200, json ? "application/json" : "application/proto",
                encode(response, json), Map.of());
    }

    private void registerRoutes() {
        routes.put("/tokuly.identity.v1.AuthService/GetAuthCapabilities", (req, ex) -> {
            try {
                unary(req, ex, Identity.GetAuthCapabilitiesResponse.newBuilder()
                        .setCapabilities(Identity.AuthCapabilities.newBuilder()
                                .setPasskeysAvailable(true))
                        .build());
            } catch (IOException e) {
                throw new RuntimeException(e);
            }
            return null;
        });
        routes.put("/tokuly.identity.v1.AuthService/SignIn", (req, ex) -> {
            try {
                unary(req, ex, Identity.AuthResponse.newBuilder()
                        .setAccessToken("access-token")
                        .setRefreshToken("refresh-token")
                        .setMfaRequired(false)
                        .setSessionId("session-1")
                        .build());
            } catch (IOException e) {
                throw new RuntimeException(e);
            }
            return null;
        });
        routes.put("/tokuly.spaces.v1.SpaceService/UpdateSpace", (req, ex) -> {
            try {
                unary(req, ex, Spaces.UpdateSpaceResponse.getDefaultInstance());
            } catch (IOException e) {
                throw new RuntimeException(e);
            }
            return null;
        });
        routes.put("/tokuly.social.v1.FollowService/UpdateFollowPrefs", (req, ex) -> {
            try {
                unary(req, ex, Social.UpdateFollowPrefsResponse.getDefaultInstance());
            } catch (IOException e) {
                throw new RuntimeException(e);
            }
            return null;
        });
        routes.put("/tokuly.stamp.v1.StampLibraryService/CutOutSubject", (req, ex) -> {
            try {
                unary(req, ex, StampOuterClass.CutOutSubjectResponse.getDefaultInstance());
            } catch (IOException e) {
                throw new RuntimeException(e);
            }
            return null;
        });
        routes.put("/tokuly.ask.v1.QuestionBoxService/BlockSender", (req, ex) -> {
            try {
                unary(req, ex, Ask.BlockSenderResponse.getDefaultInstance());
            } catch (IOException e) {
                throw new RuntimeException(e);
            }
            return null;
        });
        routes.put("/tokuly.identity.v1.AuthService/CheckHandle", (req, ex) -> {
            try {
                String handle = decodeHandle(req);
                if ("rate-limited".equals(handle)) {
                    String err = "{\"code\":\"resource_exhausted\","
                            + "\"message\":\"too many handle checks\","
                            + "\"details\":[{\"@type\":\"type.googleapis.com/google.protobuf.StringValue\","
                            + "\"value\":\"RATE_LIMITED\"}]}";
                    send(ex, 429, "application/json", err.getBytes(StandardCharsets.UTF_8),
                            Map.of("x-tokuly-error", "RATE_LIMITED"));
                    return null;
                }
                unary(req, ex, Identity.CheckHandleResponse.newBuilder()
                        .setAvailable(true)
                        .setNormalized(handle == null ? "" : handle)
                        .build());
            } catch (IOException e) {
                throw new RuntimeException(e);
            }
            return null;
        });
        routes.put("/tokuly.identity.v1.AuthService/VerifyEmail", (req, ex) -> {
            try {
                String token = decodeToken(req);
                if ("gateway-error".equals(token)) {
                    send(ex, 502, "text/plain", "bad gateway".getBytes(StandardCharsets.UTF_8), Map.of());
                    return null;
                }
                unary(req, ex, Identity.VerifyEmailResponse.getDefaultInstance());
            } catch (IOException e) {
                throw new RuntimeException(e);
            }
            return null;
        });
        routes.put("/tokuly.geo.v1.LocationService/WatchFriendLocations", (req, ex) -> {
            try {
                boolean json = req.contentType.toLowerCase(Locale.ROOT).contains("json");
                ByteArrayOutputStream out = new ByteArrayOutputStream();
                for (String user : List.of("user-1", "user-2")) {
                    Geo.WatchFriendLocationsResponse msg = Geo.WatchFriendLocationsResponse.newBuilder()
                            .setLocation(Geo.FriendLocation.newBuilder().setUserId(user))
                            .build();
                    byte[] payload = encode(msg, json);
                    ConnectIo.writeEnvelope(out, ConnectIo.FLAG_DATA, payload);
                }
                ConnectIo.writeEnvelope(out, ConnectIo.FLAG_END_STREAM,
                        "{}".getBytes(StandardCharsets.UTF_8));
                send(ex, 200, json ? "application/connect+json" : "application/connect+proto",
                        out.toByteArray(), Map.of());
            } catch (IOException e) {
                throw new RuntimeException(e);
            }
            return null;
        });
        routes.put("/tokuly.geo.v1.LocationService/WatchLiveShare", (req, ex) -> {
            try {
                ByteArrayOutputStream out = new ByteArrayOutputStream();
                String end = "{\"error\":{\"code\":\"permission_denied\","
                        + "\"message\":\"location sharing is disabled\"}}";
                ConnectIo.writeEnvelope(out, ConnectIo.FLAG_END_STREAM,
                        end.getBytes(StandardCharsets.UTF_8));
                send(ex, 200, "application/connect+proto", out.toByteArray(), Map.of());
            } catch (IOException e) {
                throw new RuntimeException(e);
            }
            return null;
        });
    }

    private static String decodeHandle(RecordedRequest req) throws IOException {
        try {
            if (isJson(req)) {
                Identity.CheckHandleRequest.Builder b = Identity.CheckHandleRequest.newBuilder();
                JsonFormat.parser().ignoringUnknownFields().merge(req.bodyText(), b);
                return b.getHandle();
            }
            return Identity.CheckHandleRequest.parseFrom(req.body).getHandle();
        } catch (Exception e) {
            throw new IOException(e);
        }
    }

    private static String decodeToken(RecordedRequest req) throws IOException {
        try {
            if (isJson(req)) {
                Identity.VerifyEmailRequest.Builder b = Identity.VerifyEmailRequest.newBuilder();
                JsonFormat.parser().ignoringUnknownFields().merge(req.bodyText(), b);
                return b.getToken();
            }
            return Identity.VerifyEmailRequest.parseFrom(req.body).getToken();
        } catch (Exception e) {
            throw new IOException(e);
        }
    }

    @Override
    public void close() {
        server.stop(0);
    }
}

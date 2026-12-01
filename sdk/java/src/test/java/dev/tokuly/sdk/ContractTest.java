package dev.tokuly.sdk;

import static org.junit.Assert.assertArrayEquals;
import static org.junit.Assert.assertEquals;
import static org.junit.Assert.assertFalse;
import static org.junit.Assert.assertNotNull;
import static org.junit.Assert.assertNull;
import static org.junit.Assert.assertTrue;
import static org.junit.Assert.fail;

import com.google.gson.JsonArray;
import com.google.gson.JsonElement;
import com.google.gson.JsonObject;
import com.google.gson.JsonParser;
import com.google.protobuf.ByteString;
import com.google.protobuf.util.Timestamps;
import dev.tokuly.sdk.client.ask.v1.QuestionBoxServiceClient;
import dev.tokuly.sdk.client.geo.v1.LocationServiceClient;
import dev.tokuly.sdk.client.identity.v1.AuthServiceClient;
import dev.tokuly.sdk.client.social.v1.FollowServiceClient;
import dev.tokuly.sdk.client.spaces.v1.SpaceServiceClient;
import dev.tokuly.sdk.client.stamp.v1.StampLibraryServiceClient;
import dev.tokuly.sdk.internal.ConnectIo;
import org.junit.AfterClass;
import org.junit.BeforeClass;
import org.junit.Test;
import tokuly.ask.v1.Ask;
import tokuly.geo.v1.Geo;
import tokuly.identity.v1.Identity;
import tokuly.social.v1.Social;
import tokuly.spaces.v1.Spaces;
import tokuly.stamp.v1.StampOuterClass;
import tokuly.common.v1.Common;

import java.io.ByteArrayInputStream;
import java.io.ByteArrayOutputStream;
import java.io.InputStream;
import java.io.InputStreamReader;
import java.nio.charset.StandardCharsets;
import java.nio.file.Files;
import java.nio.file.Path;
import java.nio.file.Paths;
import java.time.Duration;
import java.util.ArrayList;
import java.util.List;
import java.util.Map;

/**
 * Contract tests mirroring {@code sdk/contract/cases.json}.
 *
 * <p>Runs against an in-process mock; no network or Tokuly credentials needed.
 * Every unary vector is exercised in both codecs (Connect binary protobuf and
 * Connect protoJSON); streaming vectors cover data, end and error frames.
 */
public class ContractTest {
    private static MockContractServer mock;

    @BeforeClass
    public static void startMock() throws Exception {
        mock = new MockContractServer();
    }

    @AfterClass
    public static void stopMock() {
        if (mock != null) {
            mock.close();
        }
    }

    private TokulyClient binaryClient() {
        return TokulyClientOptions.baseUrl(mock.baseUrl())
                .accessToken("contract-token")
                .timeout(Duration.ofSeconds(10))
                .useBinaryFormat(true)
                .buildClient();
    }

    private TokulyClient jsonClient() {
        return TokulyClientOptions.baseUrl(mock.baseUrl())
                .accessToken("contract-token")
                .timeout(Duration.ofSeconds(10))
                .useBinaryFormat(false)
                .buildClient();
    }

    @Test
    public void authCapabilitiesSuccessAndHeaders() {
        AuthServiceClient auth = new AuthServiceClient(binaryClient());
        Identity.GetAuthCapabilitiesResponse res =
                auth.getAuthCapabilities(Identity.GetAuthCapabilitiesRequest.getDefaultInstance());
        assertTrue(res.getCapabilities().getPasskeysAvailable());

        MockContractServer.RecordedRequest req = mock.lastRequest();
        assertEquals("POST", req.method);
        assertEquals("/tokuly.identity.v1.AuthService/GetAuthCapabilities", req.path);
        assertEquals("application/proto", req.firstHeader("content-type"));
        assertEquals("1", req.firstHeader("connect-protocol-version"));
        assertEquals("Bearer contract-token", req.firstHeader("authorization"));
    }

    @Test
    public void authCapabilitiesJsonCodec() {
        AuthServiceClient auth = new AuthServiceClient(jsonClient());
        Identity.GetAuthCapabilitiesResponse res =
                auth.getAuthCapabilities(Identity.GetAuthCapabilitiesRequest.getDefaultInstance());
        assertTrue(res.getCapabilities().getPasskeysAvailable());
        assertEquals("application/json", mock.lastRequest().firstHeader("content-type"));
        // Empty proto3 message serializes to an empty JSON object.
        assertEquals("{}", mock.lastRequest().bodyText().trim());
    }

    @Test
    public void signInLowerCamelCaseJson() {
        AuthServiceClient auth = new AuthServiceClient(jsonClient());
        Identity.SignInRequest request = Identity.SignInRequest.newBuilder()
                .setIdentifier("alice")
                .setPassword("secret")
                .setClient(Identity.ClientInfo.newBuilder()
                        .setPlatform(Common.Platform.PLATFORM_ANDROID)
                        .setDeviceName("Pixel 10")
                        .setAppVersion("1.0.0")
                        .setDeviceId("device-1")
                        .setLocale("ja-JP")
                        .setTimeZone("Asia/Tokyo"))
                .setAddAccount(true)
                .build();
        Identity.AuthResponse res = auth.signIn(request);
        assertEquals("access-token", res.getAccessToken());
        assertEquals("refresh-token", res.getRefreshToken());
        assertFalse(res.getMfaRequired());
        assertEquals("session-1", res.getSessionId());

        String raw = mock.lastRequest().bodyText();
        for (String fragment : List.of("deviceName", "appVersion", "deviceId",
                "timeZone", "\"addAccount\":true", "PLATFORM_ANDROID", "\"identifier\":\"alice\"")) {
            assertTrue("missing protoJSON fragment: " + fragment + " in " + raw,
                    raw.contains(fragment));
        }
        assertFalse("snake_case must not leak into protoJSON: " + raw,
                raw.contains("device_name") || raw.contains("app_version"));
    }

    @Test
    public void signInNestedScalarsBinary() throws Exception {
        AuthServiceClient auth = new AuthServiceClient(binaryClient());
        Identity.SignInRequest request = Identity.SignInRequest.newBuilder()
                .setIdentifier("alice")
                .setPassword("secret")
                .setClient(Identity.ClientInfo.newBuilder()
                        .setPlatform(Common.Platform.PLATFORM_ANDROID)
                        .setDeviceName("Pixel 10")
                        .setAppVersion("1.0.0")
                        .setDeviceId("device-1")
                        .setLocale("ja-JP")
                        .setTimeZone("Asia/Tokyo"))
                .setAddAccount(false)
                .build();
        Identity.AuthResponse res = auth.signIn(request);
        assertEquals("session-1", res.getSessionId());

        Identity.SignInRequest seen =
                Identity.SignInRequest.parseFrom(mock.lastRequest().body);
        assertEquals("alice", seen.getIdentifier());
        assertEquals(Common.Platform.PLATFORM_ANDROID, seen.getClient().getPlatform());
        assertEquals("Pixel 10", seen.getClient().getDeviceName());
        assertEquals("Asia/Tokyo", seen.getClient().getTimeZone());
    }

    @Test
    public void updateSpaceWellKnownTypes() throws Exception {
        SpaceServiceClient spaces = new SpaceServiceClient(jsonClient());
        Spaces.UpdateSpaceRequest request = Spaces.UpdateSpaceRequest.newBuilder()
                .setSpaceId("space-1")
                .setTitle("勉強会")
                .addTags("study")
                .addTags("friends")
                .setSetTags(true)
                .setAudience(Spaces.SpaceAudience.SPACE_AUDIENCE_FRIENDS)
                .setScheduledAt(Timestamps.parse("2026-12-01T10:00:00Z"))
                .build();
        spaces.updateSpace(request);
        String raw = mock.lastRequest().bodyText();
        for (String fragment : List.of("\"spaceId\":\"space-1\"", "\"setTags\":true",
                "SPACE_AUDIENCE_FRIENDS", "\"scheduledAt\":\"2026-12-01T10:00:00Z\"",
                "\"tags\":[\"study\",\"friends\"]", "勉強会")) {
            assertTrue("missing fragment " + fragment + " in " + raw, raw.contains(fragment));
        }

        // Same shape over binary: Timestamp/enum/repeated survive the round trip.
        SpaceServiceClient binary = new SpaceServiceClient(binaryClient());
        binary.updateSpace(request);
        Spaces.UpdateSpaceRequest seen =
                Spaces.UpdateSpaceRequest.parseFrom(mock.lastRequest().body);
        assertEquals(List.of("study", "friends"), seen.getTagsList());
        assertEquals(Spaces.SpaceAudience.SPACE_AUDIENCE_FRIENDS, seen.getAudience());
        assertEquals(Timestamps.parse("2026-12-01T10:00:00Z"), seen.getScheduledAt());
    }

    @Test
    public void followPrefsInt64AsString() throws Exception {
        FollowServiceClient follows = new FollowServiceClient(jsonClient());
        Social.UpdateFollowPrefsRequest request = Social.UpdateFollowPrefsRequest.newBuilder()
                .setUserId("user-1")
                .setMuted(true)
                .setMuteSeconds(3600L)
                .setNotifyLevel(Social.FollowNotifyLevel.FOLLOW_NOTIFY_LEVEL_ALL)
                .build();
        follows.updateFollowPrefs(request);
        String raw = mock.lastRequest().bodyText();
        assertTrue("int64 must be a JSON string: " + raw, raw.contains("\"muteSeconds\":\"3600\""));
        assertTrue(raw, raw.contains("FOLLOW_NOTIFY_LEVEL_ALL"));

        FollowServiceClient binary = new FollowServiceClient(binaryClient());
        binary.updateFollowPrefs(request);
        Social.UpdateFollowPrefsRequest seen =
                Social.UpdateFollowPrefsRequest.parseFrom(mock.lastRequest().body);
        assertEquals(3600L, seen.getMuteSeconds());
        assertEquals(Social.FollowNotifyLevel.FOLLOW_NOTIFY_LEVEL_ALL, seen.getNotifyLevel());
    }

    @Test
    public void cutOutSubjectBytesBase64() throws Exception {
        StampLibraryServiceClient stamps = new StampLibraryServiceClient(jsonClient());
        StampOuterClass.CutOutSubjectRequest request = StampOuterClass.CutOutSubjectRequest.newBuilder()
                .setImage(ByteString.copyFrom(new byte[]{1, 2, 3}))
                .build();
        stamps.cutOutSubject(request);
        assertTrue(mock.lastRequest().bodyText().contains("\"image\":\"AQID\""));

        StampLibraryServiceClient binary = new StampLibraryServiceClient(binaryClient());
        binary.cutOutSubject(request);
        StampOuterClass.CutOutSubjectRequest seen =
                StampOuterClass.CutOutSubjectRequest.parseFrom(mock.lastRequest().body);
        assertArrayEquals(new byte[]{1, 2, 3}, seen.getImage().toByteArray());
    }

    @Test
    public void blockSenderOneof() throws Exception {
        QuestionBoxServiceClient boxes = new QuestionBoxServiceClient(binaryClient());
        Ask.BlockSenderRequest request = Ask.BlockSenderRequest.newBuilder()
                .setQuestionId("question-1")
                .build();
        boxes.blockSender(request);
        Ask.BlockSenderRequest seen =
                Ask.BlockSenderRequest.parseFrom(mock.lastRequest().body);
        assertEquals(Ask.BlockSenderRequest.TargetCase.QUESTION_ID, seen.getTargetCase());
        assertEquals("question-1", seen.getQuestionId());

        QuestionBoxServiceClient json = new QuestionBoxServiceClient(jsonClient());
        json.blockSender(request);
        String raw = mock.lastRequest().bodyText();
        assertTrue(raw, raw.contains("\"questionId\":\"question-1\""));
        assertFalse(raw, raw.contains("promptResponseId"));
        assertFalse(raw, raw.contains("flameId"));
    }

    @Test
    public void connectErrorPreservesAllFields() {
        AuthServiceClient auth = new AuthServiceClient(binaryClient());
        try {
            auth.checkHandle(Identity.CheckHandleRequest.newBuilder()
                    .setHandle("rate-limited").build());
            fail("expected TokulyApiException");
        } catch (TokulyApiException e) {
            assertEquals(429, e.getHttpStatus());
            assertEquals(ConnectCode.RESOURCE_EXHAUSTED, e.getCode());
            assertEquals("resource_exhausted", e.getCodeName());
            assertEquals("too many handle checks", e.getMessage());
            assertEquals("RATE_LIMITED", e.getTokulyReason());
            assertEquals(1, e.getDetailsJson().size());
            assertTrue(e.getDetailsJson().get(0), e.getDetailsJson().get(0).contains("RATE_LIMITED"));
            assertNull(e.getRawBody());
        }
    }

    @Test
    public void nonJsonGatewayErrorKeepsRawBody() {
        AuthServiceClient auth = new AuthServiceClient(jsonClient());
        try {
            auth.verifyEmail(Identity.VerifyEmailRequest.newBuilder()
                    .setToken("gateway-error").build());
            fail("expected TokulyApiException");
        } catch (TokulyApiException e) {
            assertEquals(502, e.getHttpStatus());
            // No Connect code on the wire: mapped from the HTTP status.
            assertEquals(ConnectCode.UNAVAILABLE, e.getCode());
            assertEquals("bad gateway", e.getRawBody());
            assertNull(e.getTokulyReason());
        }
    }

    @Test
    public void serverStreamingSuccessBinaryAndJson() {
        LocationServiceClient geo = new LocationServiceClient(binaryClient());
        List<String> users = new ArrayList<>();
        try (TokulyStream<Geo.WatchFriendLocationsResponse> stream = geo.watchFriendLocations(
                Geo.WatchFriendLocationsRequest.getDefaultInstance())) {
            for (Geo.WatchFriendLocationsResponse msg : stream) {
                users.add(msg.getLocation().getUserId());
            }
        }
        assertEquals(List.of("user-1", "user-2"), users);
        assertEquals("application/connect+proto",
                mock.lastRequest().firstHeader("content-type"));

        LocationServiceClient jsonGeo = new LocationServiceClient(jsonClient());
        List<String> jsonUsers = new ArrayList<>();
        try (TokulyStream<Geo.WatchFriendLocationsResponse> stream = jsonGeo.watchFriendLocations(
                Geo.WatchFriendLocationsRequest.getDefaultInstance())) {
            stream.forEachRemaining(m -> jsonUsers.add(m.getLocation().getUserId()));
        }
        assertEquals(List.of("user-1", "user-2"), jsonUsers);
        assertEquals("application/connect+json",
                mock.lastRequest().firstHeader("content-type"));
    }

    @Test
    public void serverStreamingErrorFrame() {
        LocationServiceClient geo = new LocationServiceClient(binaryClient());
        try (TokulyStream<Geo.WatchLiveShareResponse> stream = geo.watchLiveShare(
                Geo.WatchLiveShareRequest.newBuilder().setToken("expired-token").build())) {
            stream.collect();
            fail("expected TokulyApiException from the error end frame");
        } catch (TokulyApiException e) {
            assertEquals(ConnectCode.PERMISSION_DENIED, e.getCode());
            assertEquals("permission_denied", e.getCodeName());
            assertEquals("location sharing is disabled", e.getMessage());
        }
    }

    @Test
    public void streamingDecodesIncrementally() throws Exception {
        // One byte per read: proves frames decode without full buffering.
        ByteArrayOutputStream framed = new ByteArrayOutputStream();
        for (String user : List.of("user-1", "user-2")) {
            Geo.WatchFriendLocationsResponse msg = Geo.WatchFriendLocationsResponse.newBuilder()
                    .setLocation(Geo.FriendLocation.newBuilder().setUserId(user)).build();
            ConnectIo.writeEnvelope(framed, ConnectIo.FLAG_DATA, msg.toByteArray());
        }
        ConnectIo.writeEnvelope(framed, ConnectIo.FLAG_END_STREAM,
                "{}".getBytes(java.nio.charset.StandardCharsets.UTF_8));
        InputStream oneByteAtATime = new ByteArrayInputStream(framed.toByteArray()) {
            @Override
            public int read(byte[] b, int off, int len) {
                return super.read(b, off, Math.min(len, 1));
            }
        };
        List<String> users = new ArrayList<>();
        try (TokulyStream<Geo.WatchFriendLocationsResponse> stream = new TokulyStream<>(
                oneByteAtATime,
                TokulyStream.binaryDecoder(Geo.WatchFriendLocationsResponse.parser()),
                200, Map.of())) {
            for (Geo.WatchFriendLocationsResponse msg : stream) {
                users.add(msg.getLocation().getUserId());
            }
        }
        assertEquals(List.of("user-1", "user-2"), users);
    }

    @Test
    public void registryCoversWholeApiSurface() throws Exception {
        // Expected counts are derived from sdk/catalog/rpcs.json (never
        // hard-coded); tools/generate.py fails the build on any drift.
        JsonObject catalog = loadCatalog();
        int expectedServices = catalog.get("serviceCount").getAsInt();
        int expectedMethods = catalog.get("methodCount").getAsInt();
        JsonArray servicesJson = catalog.getAsJsonArray("services");
        assertEquals("rpcs.json serviceCount must match services array",
                servicesJson.size(), expectedServices);
        int catalogMethods = 0;
        int catalogStreaming = 0;
        for (JsonElement serviceElement : servicesJson) {
            JsonArray methods = serviceElement.getAsJsonObject().getAsJsonArray("methods");
            catalogMethods += methods.size();
            for (JsonElement methodElement : methods) {
                if (!"unary".equals(methodElement.getAsJsonObject().get("kind").getAsString())) {
                    catalogStreaming++;
                }
            }
        }
        assertEquals("rpcs.json methodCount must match summed methods",
                catalogMethods, expectedMethods);
        assertEquals(expectedMethods, ServiceRegistry.all().size());
        long services = ServiceRegistry.all().values().stream()
                .map(m -> m.service).distinct().count();
        assertEquals(expectedServices, services);
        long streaming = ServiceRegistry.all().values().stream()
                .filter(m -> m.kind == ServiceRegistry.MethodKind.SERVER_STREAMING).count();
        assertEquals(catalogStreaming, streaming);
        // Every registered path resolves to real message prototypes.
        for (ServiceRegistry.MethodDescriptor md : ServiceRegistry.all().values()) {
            assertNotNull(md.path, ServiceRegistry.find(md.path));
            assertNotNull(md.requestPrototype);
            assertNotNull(md.responsePrototype);
        }
        // Generated clients are constructible through the service cache.
        TokulyClient client = binaryClient();
        assertNotNull(client.service(AuthServiceClient.class));
        assertNotNull(client.service(LocationServiceClient.class));
        assertNotNull(client.service(SpaceServiceClient.class));
    }

    @Test
    public void asyncUnaryJoinsToResponse() {
        AuthServiceClient auth = new AuthServiceClient(binaryClient());
        Identity.AuthResponse res = TokulyClient.join(auth.signInAsync(
                Identity.SignInRequest.newBuilder().setIdentifier("alice").build()));
        assertEquals("access-token", res.getAccessToken());
    }

    @Test
    public void invokeJsonEscapeHatch() {
        TokulyClient client = jsonClient();
        String json = client.invokeJson(
                "/tokuly.identity.v1.AuthService/GetAuthCapabilities", "{}");
        assertTrue(json, json.contains("passkeysAvailable"));
        assertEquals("/tokuly.identity.v1.AuthService/GetAuthCapabilities",
                mock.lastRequest().path);
    }

    private static JsonObject loadCatalog() throws Exception {
        Path start = Paths.get(System.getProperty("user.dir")).toAbsolutePath();
        Path candidate = null;
        for (Path dir = start; dir != null; dir = dir.getParent()) {
            Path direct = dir.resolve("sdk/catalog/rpcs.json");
            if (Files.isRegularFile(direct)) {
                candidate = direct;
                break;
            }
            if (dir.getFileName() != null && dir.getFileName().toString().equals("java")) {
                Path viaParent = dir.getParent();
                if (viaParent != null) {
                    viaParent = viaParent.getParent();
                    if (viaParent != null) {
                        direct = viaParent.resolve("sdk/catalog/rpcs.json");
                        if (Files.isRegularFile(direct)) {
                            candidate = direct;
                            break;
                        }
                    }
                }
            }
            if (dir.getParent() == null || dir.getNameCount() < 2) {
                break;
            }
        }
        if (candidate == null) {
            fail("sdk/catalog/rpcs.json not found from user.dir=" + start);
            throw new IllegalStateException("unreachable");
        }
        try (InputStream in = Files.newInputStream(candidate);
                InputStreamReader reader = new InputStreamReader(in, StandardCharsets.UTF_8)) {
            return JsonParser.parseReader(reader).getAsJsonObject();
        }
    }
}

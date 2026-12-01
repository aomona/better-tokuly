import com.google.protobuf.util.JsonFormat;
import dev.tokuly.sdk.ServiceRegistry;
import dev.tokuly.sdk.TokulyClient;
import dev.tokuly.sdk.TokulyClientOptions;
import dev.tokuly.sdk.TokulyStream;
import dev.tokuly.sdk.client.geo.v1.LocationServiceClient;
import dev.tokuly.sdk.client.identity.v1.AuthServiceClient;
import java.time.Duration;
import tokuly.geo.v1.Geo;
import tokuly.identity.v1.Identity;

/**
 * Minimal Tokuly Java SDK example.
 *
 * <p>Offline smoke: with no arguments it builds real requests, prints their
 * protoJSON, and reports API coverage from the generated registry — no
 * network or credentials needed. With {@code <baseUrl> [token]} it performs
 * live calls.
 */
public final class Example {
    public static void main(String[] args) throws Exception {
        Identity.SignInRequest signIn = Identity.SignInRequest.newBuilder()
                .setIdentifier("alice")
                .setClient(Identity.ClientInfo.newBuilder()
                        .setPlatform(tokuly.common.v1.Common.Platform.PLATFORM_ANDROID)
                        .setDeviceName("Pixel 10")
                        .setAppVersion("1.0.0")
                        .setDeviceId("device-1")
                        .setLocale("ja-JP")
                        .setTimeZone("Asia/Tokyo"))
                .build();
        System.out.println("sign-in protoJSON: " + JsonFormat.printer().print(signIn));
        System.out.println("registry: " + ServiceRegistry.all().size() + " RPCs");

        if (args.length == 0) {
            System.out.println("usage: Example <baseUrl> [token]  (skipped live calls)");
            System.out.println("offline smoke OK");
            return;
        }
        TokulyClientOptions.Builder opts = TokulyClientOptions.baseUrl(args[0])
                .timeout(Duration.ofSeconds(15))
                .clientPlatform("example/java");
        if (args.length > 1) {
            opts.accessToken(args[1]);
        }
        try (TokulyClient client = opts.buildClient()) {
            AuthServiceClient auth = new AuthServiceClient(client);
            Identity.GetAuthCapabilitiesResponse caps = auth.getAuthCapabilities(
                    Identity.GetAuthCapabilitiesRequest.getDefaultInstance());
            System.out.println("passkeysAvailable=" + caps.getCapabilities().getPasskeysAvailable());

            LocationServiceClient geo = new LocationServiceClient(client);
            try (TokulyStream<Geo.WatchFriendLocationsResponse> stream = geo.watchFriendLocations(
                    Geo.WatchFriendLocationsRequest.getDefaultInstance())) {
                for (Geo.WatchFriendLocationsResponse msg : stream) {
                    System.out.println("location: " + msg.getLocation().getUserId());
                    break; // demo: only take the first update, then cancel
                }
            }
        }
        System.out.println("live calls OK");
    }
}

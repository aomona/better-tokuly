import type { ConfigContext, ExpoConfig } from "expo/config";
import { AndroidConfig, type ConfigPlugin, withAndroidManifest } from "expo/config-plugins";

/**
 * The open-source notices the app shows (Settings → licences), written from
 * what this build bundles every time the config is read: by every build,
 * export and dev server (`scripts/licenses.js`).
 */
const { writeLicenses } = require("./scripts/licenses.js") as { writeLicenses(): number };
writeLicenses();

/**
 * The server this build offers (`src/lib/config.ts`): people choose theirs on
 * first launch. A build for a plain-http server (a development or test stack)
 * talks to it without asking, and only such a build may send plain HTTP; a
 * debug build may anyway (its own manifest), for the web dev server.
 */
const plainHttpBuild = process.env.EXPO_PUBLIC_TOKULY_URL?.startsWith("http://") ?? false;

/**
 * Invite links (`https://<server>/invite/<code>`) open the app instead of the
 * browser on Android when the build is for an https server (App Links). The
 * server proves it with `/.well-known/assetlinks.json`, which names this build's
 * signing key (`TOKULY_ANDROID_CERT_SHA256` on its web service; the web app's
 * `src/lib/app-links.ts`). Elsewhere the invite page offers `tokuly://invite/<code>`.
 */
const linkHost = (() => {
  const server = process.env.EXPO_PUBLIC_TOKULY_URL;
  if (!server?.startsWith("https://")) return null;
  try {
    return new URL(server).host;
  } catch {
    return null;
  }
})();

/**
 * Push goes through the phones' own services, not Expo's: FCM on Android
 * (the Firebase project's `google-services.json`, given by path in
 * `GOOGLE_SERVICES_JSON`; without it the build has no push and the app says
 * so) and APNs on iOS (`EXPO_PUBLIC_APNS_ENV`: `production` for store builds).
 */
const googleServicesFile = process.env.GOOGLE_SERVICES_JSON;
const apnsMode = process.env.EXPO_PUBLIC_APNS_ENV === "production" ? "production" : "development";

/**
 * A release names its version (`TOKULY_APP_VERSION`, the tag's) and, on
 * Android, a version code that grows with every release (`TOKULY_ANDROID_VERSION_CODE`):
 * a phone installs an update only over a smaller code.
 */
const appVersion = process.env.TOKULY_APP_VERSION ?? "0.1.0";
const versionCode = Number(process.env.TOKULY_ANDROID_VERSION_CODE ?? 1);

/**
 * Bluetooth headsets before Android 12 need the old BLUETOOTH permission;
 * from 12 on, BLUETOOTH_CONNECT (asked when a room opens) replaces it.
 * LiveKit's libraries declare BLUETOOTH for every version, and Expo's build
 * drops a maxSdkVersion that another manifest leaves out: the app's own
 * declaration replaces theirs.
 */
const withLegacyBluetooth: ConfigPlugin = (config) =>
  withAndroidManifest(config, (config) => {
    const name = "android.permission.BLUETOOTH";
    const manifest = AndroidConfig.Manifest.ensureToolsAvailable(config.modResults).manifest;
    // Expo's manifest types know neither attribute; Android's merger reads both.
    const legacy = { "android:name": name, "android:maxSdkVersion": "30", "tools:node": "replace" };
    manifest["uses-permission"] = [
      ...(manifest["uses-permission"] ?? []).filter((entry) => entry.$["android:name"] !== name),
      { $: legacy },
    ];
    return config;
  });

/**
 * The native projects are generated (`expo prebuild`, Continuous Native
 * Generation) from this file: everything native is a config plugin here.
 */
export default ({ config }: ConfigContext): ExpoConfig =>
  withLegacyBluetooth({
    ...config,
    name: "Tokuly",
    slug: "tokuly",
    scheme: "tokuly",
    icon: "./assets/icon.png",
    version: appVersion,
    // Upright on phones, set at run time by the window's size: a foldable's inner screen and a
    // tablet turn and are never letterboxed (`platform/orientation.ts`).
    orientation: "default",
    userInterfaceStyle: "automatic",
    backgroundColor: "#f4f1ff",
    ios: {
      bundleIdentifier: "app.tokuly.mobile",
      supportsTablet: true,
      infoPlist: {
        // Rooms and hangouts keep sounding with the screen off.
        UIBackgroundModes: ["location", "audio"],
      },
    },
    android: {
      package: "app.tokuly.mobile",
      versionCode,
      adaptiveIcon: {
        foregroundImage: "./assets/adaptive-icon-foreground.png",
        backgroundColor: "#17122b",
        monochromeImage: "./assets/monochrome-icon.png",
      },
      permissions: [
        "ACCESS_COARSE_LOCATION",
        "ACCESS_FINE_LOCATION",
        "CAMERA",
        "RECORD_AUDIO",
        // Rooms and hangouts (WebRTC): the route of the sound, Bluetooth headsets.
        "MODIFY_AUDIO_SETTINGS",
        "BLUETOOTH_CONNECT",
        "POST_NOTIFICATIONS",
      ],
      // LiveKit's library asks for it too; the app never scans for or pairs devices.
      blockedPermissions: ["android.permission.BLUETOOTH_ADMIN"],
      ...(linkHost
        ? {
            intentFilters: [
              {
                action: "VIEW",
                autoVerify: true,
                data: [{ scheme: "https", host: linkHost, pathPrefix: "/invite/" }],
                category: ["BROWSABLE", "DEFAULT"],
              },
            ],
          }
        : {}),
      ...(googleServicesFile ? { googleServicesFile } : {}),
    },
    plugins: [
      "expo-router",
      // Secure storage holds the sessions' tokens without Face ID: no prompt for it.
      ["expo-secure-store", { faceIDPermission: false }],
      "expo-localization",
      "expo-web-browser",
      [
        "expo-splash-screen",
        {
          image: "./assets/splash-icon.png",
          imageWidth: 120,
          resizeMode: "contain",
          backgroundColor: "#f4f1ff",
          dark: { backgroundColor: "#0d0b14" },
        },
      ],
      "@maplibre/maplibre-react-native",
      // Long videos keep playing in a small window (and on the lock screen) outside the app.
      ["expo-video", { supportsPictureInPicture: true, supportsBackgroundPlayback: true }],
      // Rooms and hangouts: LiveKit's WebRTC set up for voice chat.
      ["@livekit/react-native-expo-plugin", { android: { audioType: "communication" } }],
      ["expo-notifications", { mode: apnsMode, color: "#7c5cff" }],
      // Calls ring on the system's call screen (Android's ConnectionService; CallKit on iOS).
      "@config-plugins/react-native-callkeep",
      // The camera of stories and shorts is VisionCamera; these texts are the system's
      // prompts for it and for the library (the image picker's plugin writes them).
      [
        "expo-image-picker",
        {
          photosPermission:
            "トークで送る写真や、記憶・ショートにする写真と動画をえらぶために使います。/ Lets you pick photos and videos for chats, stories and shorts.",
          cameraPermission:
            "トークの写真や、記憶・ショート・いまの瞬間を撮るために使います。/ Lets you take photos and videos for chats, stories, shorts and Moments.",
          microphonePermission:
            "ルームやたまり場で話すときと、記憶やショートの動画に音を入れるときに使うよ！/ Lets you talk in rooms and hangouts, and records sound with the videos of your stories and shorts.",
        },
      ],
      [
        "expo-location",
        {
          locationWhenInUsePermission:
            "ともだちのマップにあなたのいまを表示したり、いまの瞬間を撮った場所をシェアしたりするために使います。/ Shows where you are on your friends' map and lets you share where you took a Moment.",
          locationAlwaysAndWhenInUsePermission:
            "アプリを閉じている間も、ともだちにいまを届けるために使います。/ Keeps your friends up to date while the app is closed.",
          locationAlwaysPermission:
            "アプリを閉じている間も、ともだちにいまを届けるために使います。/ Keeps your friends up to date while the app is closed.",
          locationFullAccuracyPermission:
            "ともだちのマップにあなたのいまを正確に表示したり、いまの瞬間を撮った場所をシェアしたりするために使います。/ Shows your friends exactly where you are and lets you share where you took a Moment.",
          // The background task pauses while the phone stays still.
          motionUsagePermission:
            "止まっている間は位置の送信をお休みして、電池を長持ちさせるために使います。/ Pauses location updates while you stay still, to save battery.",
          isIosBackgroundLocationEnabled: true,
          isAndroidBackgroundLocationEnabled: true,
          isAndroidForegroundServiceEnabled: true,
        },
      ],
      ["expo-build-properties", { android: { usesCleartextTraffic: plainHttpBuild } }],
    ],
    experiments: { reactCompiler: true },
  });

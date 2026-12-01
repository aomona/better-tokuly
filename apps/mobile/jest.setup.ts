// Hermes has none of the Intl parts the app polyfills (#/lib/intl): tests run without Node's
// own `Intl.Segmenter`, on the app's, so a part the app forgets throws here as on a phone (#1048).
delete (Intl as { Segmenter?: unknown }).Segmenter;
require("#/lib/intl");

// Device modules the screens touch, mocked at the edge.
jest.mock("expo-secure-store", () => {
  const store = new Map<string, string>();
  return {
    AFTER_FIRST_UNLOCK_THIS_DEVICE_ONLY: 0,
    getItem: jest.fn((key: string) => store.get(key) ?? null),
    getItemAsync: jest.fn(async (key: string) => store.get(key) ?? null),
    setItemAsync: jest.fn(async (key: string, value: string) => void store.set(key, value)),
    deleteItemAsync: jest.fn(async (key: string) => void store.delete(key)),
  };
});

// A Japanese phone: the app's first language.
jest.mock("expo-localization", () => ({
  getLocales: () => [{ languageTag: "ja-JP" }],
  getCalendars: () => [{ timeZone: "Asia/Tokyo" }],
}));

// LiveKit's native side (WebRTC, the system's audio session) of rooms and hangouts.
jest.mock("@livekit/react-native", () => ({
  registerGlobals: jest.fn(),
  AndroidAudioTypePresets: { communication: {}, media: {} },
  AudioSession: {
    configureAudio: jest.fn(async () => {}),
    startAudioSession: jest.fn(async () => {}),
    stopAudioSession: jest.fn(async () => {}),
  },
}));

// The camera and microphone capture of going live (native WebRTC).
jest.mock("@livekit/react-native-webrtc", () => ({
  RTCView: () => null,
  mediaDevices: { getUserMedia: jest.fn() },
}));

// The phone's network state: online, and nothing changes unless a test says so.
jest.mock("expo-network", () => ({
  addNetworkStateListener: jest.fn(() => ({ remove: jest.fn() })),
}));

// The local Swift module behind PushKit and the ring deadline.
jest.mock("expo", () => {
  const expo = jest.requireActual<typeof import("expo")>("expo");
  return {
    ...expo,
    requireNativeModule: jest.fn((name: string) => {
      if (name === "TokulyCallScreen") {
        return {
          voipToken: async () => null,
          endRingingAt: jest.fn(),
          cancelRinging: jest.fn(),
          addListener: jest.fn(() => ({ remove: jest.fn() })),
        };
      }
      return expo.requireNativeModule(name);
    }),
  };
});

// CallKit (iOS) and ConnectionService (Android) of the system's call screen.
jest.mock("react-native-callkeep", () => ({
  __esModule: true,
  default: {
    setup: jest.fn(async () => {}),
    addEventListener: jest.fn(),
    displayIncomingCall: jest.fn(),
    endCall: jest.fn(),
    backToForeground: jest.fn(),
  },
}));

// The segmented control's native side (UISegmentedControl): tests render the package's own
// JavaScript control, the one Android uses, whose segments carry their test IDs.
jest.mock("@react-native-segmented-control/segmented-control", () =>
  jest.requireActual("@react-native-segmented-control/segmented-control/js/SegmentedControl.js"),
);

// The native bottom sheet (`@expo/ui`, Compose / SwiftUI): tests see its content while it is
// open, and "sheet-outside" stands for a tap outside it (closes it when it may be closed).
// By default close() runs the callbacks immediately; focused tests can defer onDismiss to model
// the time between the platform's close notification and the completed dismissal.
jest.mock("@expo/ui/community/bottom-sheet", () => {
  const React = jest.requireActual<typeof import("react")>("react");
  const { Pressable } = jest.requireActual<typeof import("react-native")>("react-native");
  let deferNextDismissal = false;
  const pendingDismissals: Array<() => void> = [];

  return {
    __esModule: true,
    __deferNextDismissal() {
      deferNextDismissal = true;
    },
    __completeNextDismissal() {
      pendingDismissals.shift()?.();
    },
    __pendingDismissalCount() {
      return pendingDismissals.length;
    },
    __resetDismissals() {
      deferNextDismissal = false;
      pendingDismissals.length = 0;
    },
    default: React.forwardRef<
      { close: () => void },
      {
        index?: number;
        enablePanDownToClose?: boolean;
        children: React.ReactNode;
        onClose?: () => void;
        onDismiss?: () => void;
      }
    >(function BottomSheet({ index, enablePanDownToClose, children, onClose, onDismiss }, ref) {
      const closed = React.useRef(index === -1);
      const onCloseRef = React.useRef(onClose);
      onCloseRef.current = onClose;
      const onDismissRef = React.useRef(onDismiss);
      onDismissRef.current = onDismiss;

      const dismiss = React.useCallback(() => {
        if (closed.current) return;
        closed.current = true;
        onCloseRef.current?.();
        if (deferNextDismissal) {
          deferNextDismissal = false;
          if (onDismissRef.current) {
            pendingDismissals.push(() => onDismissRef.current?.());
          }
        } else {
          onDismissRef.current?.();
        }
      }, []);

      React.useEffect(() => {
        if (index === -1) {
          dismiss();
        } else {
          closed.current = false;
        }
      }, [index, dismiss]);

      React.useImperativeHandle(ref, () => ({ close: dismiss }), [dismiss]);

      return index === -1
        ? null
        : React.createElement(
            React.Fragment,
            null,
            React.createElement(Pressable, {
              testID: "sheet-outside",
              onPress: enablePanDownToClose ? dismiss : undefined,
            }),
            children,
          );
    }),
  };
});

// Sheets go to a portal host in the root layout; tests render them where they are written.
jest.mock("@rn-primitives/portal", () => ({
  Portal: ({ children }: { children: unknown }) => children,
  PortalHost: () => null,
}));

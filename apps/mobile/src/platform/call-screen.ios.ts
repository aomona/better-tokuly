import { requireNativeModule } from "expo";
import RNCallKeep from "react-native-callkeep";
import i18n from "#/lib/i18n";

interface TokulyCallScreenModule {
  voipToken(): Promise<string | null>;
  endRingingAt(callId: string, until: number): void;
  cancelRinging(callId: string): void;
  addListener(
    name: "onVoipTokenChange",
    listener: (event: { token: string }) => void,
  ): { remove(): void };
  addListener(
    name: "onRingDeadline",
    listener: (event: { callId: string }) => void,
  ): { remove(): void };
}

const native = requireNativeModule<TokulyCallScreenModule>("TokulyCallScreen");
const normalizeCallId = (callId: string) => callId.toLowerCase();

function options() {
  return {
    ios: {
      appName: "Tokuly",
      supportsVideo: true,
      maximumCallGroups: "1",
      maximumCallsPerCallGroup: "1",
    },
    android: {
      alertTitle: i18n.t("mobile:callScreen.alertTitle"),
      alertDescription: i18n.t("mobile:callScreen.alertBody"),
      cancelButton: i18n.t("common:actions.cancel"),
      okButton: i18n.t("mobile:callScreen.alertOk"),
      additionalPermissions: [],
    },
  };
}

let setup: Promise<boolean> | undefined;
const incomingCallIds = new Set<string>();

/** CallKit needs no runtime permission; the native delegate also sets this before PushKit starts. */
export async function callScreenReady(): Promise<boolean> {
  setup ??= RNCallKeep.setup(options()).then(
    () => true,
    () => {
      setup = undefined;
      return false;
    },
  );
  return setup;
}

export async function enableCallScreen(): Promise<boolean> {
  return callScreenReady();
}

export function showIncomingCall(call: {
  callId: string;
  caller: string;
  video: boolean;
  until: number;
}): void {
  const callId = normalizeCallId(call.callId);
  incomingCallIds.add(callId);
  RNCallKeep.displayIncomingCall(callId, callId, call.caller, "generic", call.video, {
    ios: {
      supportsHolding: false,
      supportsDTMF: false,
      supportsGrouping: false,
      supportsUngrouping: false,
    },
  });
  setIncomingCallDeadline(callId, call.until);
}

export function setIncomingCallDeadline(callId: string, until: number): void {
  native.endRingingAt(callId, until);
}

const endedHere = new Set<string>();

export function endIncomingCall(callId: string): void {
  const normalizedCallId = normalizeCallId(callId);
  if (!incomingCallIds.delete(normalizedCallId)) return;
  endedHere.add(normalizedCallId);
  native.cancelRinging(normalizedCallId);
  RNCallKeep.endCall(normalizedCallId);
}

/** Finishes CallKit after the app has joined a call that the person answered there. */
export function finishIncomingCall(callId: string): void {
  const normalizedCallId = normalizeCallId(callId);
  incomingCallIds.delete(normalizedCallId);
  endedHere.add(normalizedCallId);
  native.cancelRinging(normalizedCallId);
  RNCallKeep.endCall(normalizedCallId);
}

/** Answering a CallKit call brings Tokuly forward through the system call flow. */
export function bringAppForward(): void {}

export function onCallScreen(handlers: {
  answer(callId: string): void;
  decline(callId: string): void;
  incoming?(payload: unknown, callId: string): void;
}): void {
  void callScreenReady();
  const answer = ({ callUUID }: { callUUID: string }) => {
    const callId = normalizeCallId(callUUID);
    native.cancelRinging(callId);
    handlers.answer(callId);
  };
  const end = ({ callUUID }: { callUUID: string }) => {
    const callId = normalizeCallId(callUUID);
    native.cancelRinging(callId);
    incomingCallIds.delete(callId);
    if (endedHere.delete(callId)) return;
    handlers.decline(callId);
  };
  const incoming = (event: { callUUID: string; fromPushKit: "1" | "0"; payload: object }) => {
    const callId = normalizeCallId(event.callUUID);
    incomingCallIds.add(callId);
    if (event.fromPushKit === "1") handlers.incoming?.(event.payload, callId);
  };

  RNCallKeep.addEventListener("answerCall", answer);
  RNCallKeep.addEventListener("endCall", end);
  RNCallKeep.addEventListener("didDisplayIncomingCall", incoming);
  RNCallKeep.addEventListener("didLoadWithEvents", (events) => {
    for (const event of events) {
      switch (event.name) {
        case "RNCallKeepPerformAnswerCallAction":
          answer(event.data);
          break;
        case "RNCallKeepPerformEndCallAction":
          end(event.data);
          break;
        case "RNCallKeepDidDisplayIncomingCall":
          incoming(event.data);
          break;
      }
    }
  });
  native.addListener("onRingDeadline", ({ callId }) =>
    incomingCallIds.delete(normalizeCallId(callId)),
  );
}

export async function voipDeviceToken(): Promise<string | null> {
  return native.voipToken();
}

export function onVoipTokenChange(listener: () => void): () => void {
  const subscription = native.addListener("onVoipTokenChange", listener);
  return () => subscription.remove();
}

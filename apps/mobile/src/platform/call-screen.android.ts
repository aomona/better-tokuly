import { requireNativeModule } from "expo";
import RNCallKeep from "react-native-callkeep";
import i18n from "#/lib/i18n";

/**
 * The system's call screen (Android's ConnectionService, through CallKeep
 * in managed mode): Android rings and shows the incoming call itself, on
 * the lock screen too. It needs the app's calling account switched on in
 * the system settings, once.
 */
function options() {
  return {
    ios: { appName: "Tokuly" },
    android: {
      alertTitle: i18n.t("mobile:callScreen.alertTitle"),
      alertDescription: i18n.t("mobile:callScreen.alertBody"),
      cancelButton: i18n.t("common:actions.cancel"),
      okButton: i18n.t("mobile:callScreen.alertOk"),
      additionalPermissions: [],
    },
  };
}

/** Calls the app ended itself: their end event is not someone declining. */
const endedHere = new Set<string>();
let registered = false;

/** Registers the calling account and CallKeep's events; asks nothing (a task in the background may call it). */
function register(): void {
  if (registered) return;
  registered = true;
  RNCallKeep.registerPhoneAccount(options());
  RNCallKeep.registerAndroidEvents();
}

/** Whether calls can ring on the system's screen. */
export async function callScreenReady(): Promise<boolean> {
  register();
  return RNCallKeep.checkPhoneAccountEnabled().catch(() => false);
}

/**
 * Switches the system's call screen on: the phone permissions it needs, then
 * (after a word on why) the system's calling accounts, where the person
 * enables the app. Resolves to whether it is on now.
 */
export async function enableCallScreen(): Promise<boolean> {
  registered = true;
  await RNCallKeep.setup(options()).catch(() => false);
  return RNCallKeep.checkPhoneAccountEnabled().catch(() => false);
}

interface Deadlines {
  endRingingAt(callId: string, atMillis: number): void;
}

/** `modules/tokuly-call-deadline`: ends a ringing call natively when its time is up. */
let deadlines: Deadlines | undefined;

/**
 * Rings: the system shows the incoming call with answer and decline, until
 * `until` (epoch ms) at the latest. That end is native: the app's
 * JavaScript stops in the background, and the push that stops the ring may
 * never come.
 */
export function showIncomingCall(call: {
  callId: string;
  caller: string;
  video: boolean;
  until: number;
}): void {
  register();
  RNCallKeep.displayIncomingCall(call.callId, call.caller, call.caller, "generic", call.video);
  setIncomingCallDeadline(call.callId, call.until);
}

/** Moves the native missed-call deadline to the server's authoritative ring expiry. */
export function setIncomingCallDeadline(callId: string, until: number): void {
  deadlines ??= requireNativeModule<Deadlines>("TokulyCallDeadline");
  deadlines.endRingingAt(callId, until);
}

/** Takes a ringing (or answered) call off the system's screen. */
export function endIncomingCall(callId: string): void {
  endedHere.add(callId);
  RNCallKeep.endCall(callId);
}

/** Finishes the system call after the app has joined a call answered there. */
export function finishIncomingCall(callId: string): void {
  endIncomingCall(callId);
}

/** Opens the app over the system's call screen. */
export function bringAppForward(): void {
  RNCallKeep.backToForeground();
}

/**
 * Follows what the person does on the system's call screen: answering, and
 * declining (or the call ending there in some other way the app did not ask for).
 */
export function onCallScreen(handlers: {
  answer(callId: string): void;
  decline(callId: string): void;
  incoming?(payload: unknown, callId: string): void;
}): void {
  register();
  RNCallKeep.addEventListener("answerCall", ({ callUUID }) => handlers.answer(callUUID));
  RNCallKeep.addEventListener("endCall", ({ callUUID }) => {
    if (endedHere.delete(callUUID)) return;
    handlers.decline(callUUID);
  });
}

/** Android has one FCM token for notifications and calls. */
export async function voipDeviceToken(): Promise<string | null> {
  return null;
}

export function onVoipTokenChange(_listener: () => void): () => void {
  return () => {};
}

import { onCallScreen } from "#/platform/call-screen";
import { defineBackgroundPushTask } from "#/platform/notifications";
import { answerOnCallScreen, declineOnCallScreen, onCallKitIncoming, onCallPush } from "./ring";

// Loaded first (index.ts): Android may start the app without a screen just to hand it a push.
defineBackgroundPushTask(onCallPush);
onCallScreen({
  answer: answerOnCallScreen,
  decline: (callId) => void declineOnCallScreen(callId),
  incoming: (payload, callId) => void onCallKitIncoming(payload, callId),
});

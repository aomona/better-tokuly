/** System call screen. Unsupported platforms keep the in-app and notification rings. */
export async function callScreenReady(): Promise<boolean> {
  return false;
}

export async function enableCallScreen(): Promise<boolean> {
  return false;
}

export function showIncomingCall(_call: {
  callId: string;
  caller: string;
  video: boolean;
  until: number;
}): void {}

export function setIncomingCallDeadline(_callId: string, _until: number): void {}

export function endIncomingCall(_callId: string): void {}

export function finishIncomingCall(_callId: string): void {}

export function bringAppForward(): void {}

export function onCallScreen(_handlers: {
  answer(callId: string): void;
  decline(callId: string): void;
  incoming?(payload: unknown, callId: string): void;
}): void {}

/** PushKit has a separate token from APNs notifications. */
export async function voipDeviceToken(): Promise<string | null> {
  return null;
}

export function onVoipTokenChange(_listener: () => void): () => void {
  return () => {};
}

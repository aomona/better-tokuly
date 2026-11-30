/**
 * The system's call screen: on iOS that is CallKit with VoIP pushes, set up
 * by the iOS lane (`agent:mac`). Until then calls ring as notifications and
 * in the app, as they did.
 */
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

export function endIncomingCall(_callId: string): void {}

export function bringAppForward(): void {}

export function onCallScreen(_handlers: {
  answer(callId: string): void;
  decline(callId: string): void;
}): void {}

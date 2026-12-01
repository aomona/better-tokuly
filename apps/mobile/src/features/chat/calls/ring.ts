import { Code, ConnectError } from "@connectrpc/connect";
import type { QueryClient } from "@tanstack/react-query";
import { chat, toMillis } from "@tokuly/api";
import { callPushOf, participantState, RING_FRESH_MS, ringIsFresh } from "@tokuly/core/chat";
import { AppState } from "react-native";
import { create } from "zustand";
import { api } from "#/lib/api";
import {
  bringAppForward,
  callScreenReady,
  endIncomingCall,
  finishIncomingCall,
  setIncomingCallDeadline,
  showIncomingCall,
} from "#/platform/call-screen";
import { cancelReminder, showNotice } from "#/platform/notifications";
import { callClient } from "../data";
import { joinCall } from "./session";

/**
 * Calls that ring while the app is closed or off screen. The server pushes
 * a ringing call to the app's code (notify's "Calls"), and the app puts it
 * on the system's call screen; the push that the call was missed, or
 * answered on another device, takes it off again. Where the system's call
 * screen is not switched on, the ring is an ordinary notification. On
 * screen the app rings itself, as the realtime connection hears of the call.
 *
 * A push can come late, and the push that stops a ring may never come (iOS
 * gets none; a phone can lose its connection): before ringing, the server
 * is asked whether the call still rings for this person, and the system's
 * screen gives up at the call's ringing time by itself.
 */
export async function onCallPush(
  data: unknown,
  now = Date.now(),
  onScreen = AppState.currentState === "active",
): Promise<void> {
  const push = callPushOf(data);
  if (!push) return;
  const notice = { title: push.title, body: push.body, path: push.path, channel: push.channelId };
  const noticeId = push.tag || push.callId;
  switch (push.signal) {
    case "ring": {
      if (onScreen || !ringIsFresh(push, now)) return;
      const ring = await ringingState(push.callId, push.sentAt + RING_FRESH_MS);
      if (!ring.rings) return;
      if (await callScreenReady()) {
        showIncomingCall({
          callId: push.callId,
          caller: push.title,
          video: push.video,
          until: ring.until,
        });
      } else await showNotice(noticeId, notice);
      return;
    }
    case "missed":
      endIncomingCall(push.callId);
      if (!onScreen) await showNotice(noticeId, notice);
      return;
    case "stop":
      endIncomingCall(push.callId);
      await cancelReminder(noticeId);
      return;
  }
}

/**
 * A VoIP push is already on CallKit before this handler runs. Check that it
 * still rings for this account, then use the server expiry for its native
 * deadline; never report the same call a second time from JavaScript.
 */
export async function onCallKitIncoming(
  data: unknown,
  callId: string,
  now = Date.now(),
): Promise<void> {
  const push = callPushOf(data);
  const normalizedCallId = callId.toLowerCase();
  if (
    push?.signal !== "ring" ||
    push.callId.toLowerCase() !== normalizedCallId ||
    !ringIsFresh(push, now)
  ) {
    endIncomingCall(normalizedCallId);
    return;
  }
  const ring = await ringingState(push.callId, push.sentAt + RING_FRESH_MS);
  if (!ring.rings) {
    endIncomingCall(normalizedCallId);
    return;
  }
  setIncomingCallDeadline(normalizedCallId, ring.until);
}

/**
 * Whether the call still rings for the signed-in person, and until when.
 * Without an answer from the server (offline, signed out) it rings on
 * until `untilByPush`, the time the push says.
 */
async function ringingState(
  callId: string,
  untilByPush: number,
): Promise<{ rings: boolean; until: number }> {
  const byPush = { rings: true, until: untilByPush };
  try {
    const session = api().session;
    if (session.state.status !== "signedIn") await session.refresh();
    const state = session.state;
    if (state.status !== "signedIn") return byPush;
    const { call } = await callClient().getCall({ callId });
    if (!call) return { rings: false, until: 0 };
    const myId = state.me.user?.id ?? "";
    const rings =
      call.state !== chat.CallState.ENDED &&
      participantState(call, myId) === chat.CallParticipantState.RINGING;
    return { rings, until: toMillis(call.ringExpiresAt) || byPush.until };
  } catch (error) {
    // The server answered: this account does not see the call (a push meant for an account
    // that left the device, or a conversation it was taken out of). Only no answer at all
    // leaves it to the push.
    if (ConnectError.from(error).code === Code.NotFound) return { rings: false, until: 0 };
    return byPush;
  }
}

/** A call answered on the system's screen, for the signed-in app to join. */
export const useAnsweredCall = create<{ callId: string | null }>(() => ({ callId: null }));

/** The person answered on the system's screen: the app comes up and joins the call. */
export function answerOnCallScreen(callId: string): void {
  useAnsweredCall.setState({ callId });
  bringAppForward();
}

/** Joins a call answered on the system's screen, which then lets go of it: the app's call screen takes over. */
export async function joinAnsweredCall(queryClient: QueryClient, callId: string): Promise<void> {
  try {
    const { call } = await callClient().getCall({ callId });
    if (call) await joinCall(queryClient, call);
  } finally {
    finishIncomingCall(callId);
  }
}

/**
 * The person declined on the system's screen. The app may have been started
 * just for the push, signed out of memory: one refresh signs it back in
 * (a restore would wait out a rate limit, longer than Android lets this run).
 */
export async function declineOnCallScreen(callId: string): Promise<void> {
  const session = api().session;
  if (session.state.status !== "signedIn") await session.refresh().catch(() => {});
  if (session.state.status !== "signedIn") return;
  // Ended or answered elsewhere in the meantime: nothing left to decline.
  await callClient()
    .declineCall({ callId })
    .catch(() => {});
}

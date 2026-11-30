import * as v from "valibot";

/**
 * A push about a call that the app rings for itself (notify's "Calls"): a
 * data-only FCM message on Android, a VoIP push on iOS. Both carry the same
 * keys; the call's own fields (`call_id`, `video`) are in the producer's
 * `data`, which FCM hands over as a JSON string.
 */
export interface CallPush {
  signal: "ring" | "missed" | "stop";
  callId: string;
  conversationId: string;
  video: boolean;
  /** Who calls (a direct call) or the group's name. */
  title: string;
  body: string;
  /** Where a tap goes: the conversation. */
  path: string;
  /** The Android notification channel and tag of a notification the app posts for it. */
  channelId: string;
  tag: string;
  /** When the server sent it, in milliseconds. */
  sentAt: number;
}

const CallData = v.object({
  call_id: v.pipe(v.string(), v.uuid()),
  conversation_id: v.optional(v.string(), ""),
  video: v.optional(v.boolean(), false),
});

const Payload = v.object({
  call: v.picklist(["ring", "missed", "stop"]),
  data: v.union([v.string(), v.record(v.string(), v.unknown())]),
  title: v.optional(v.string(), ""),
  body: v.optional(v.string(), ""),
  path: v.optional(v.string(), ""),
  channel_id: v.optional(v.string(), ""),
  tag: v.optional(v.string(), ""),
  sent_at: v.union([v.string(), v.number()]),
});

/** The call push in a push's data; `null` for any other push (or a malformed one). */
export function callPushOf(data: unknown): CallPush | null {
  const payload = v.safeParse(Payload, data);
  if (!payload.success) return null;
  const { call, title, body, path, channel_id, tag } = payload.output;
  let fields: unknown = payload.output.data;
  if (typeof fields === "string") {
    try {
      fields = JSON.parse(fields);
    } catch {
      return null;
    }
  }
  const callData = v.safeParse(CallData, fields);
  const seconds = Number(payload.output.sent_at);
  if (!callData.success || !Number.isFinite(seconds)) return null;
  return {
    signal: call,
    callId: callData.output.call_id,
    conversationId: callData.output.conversation_id,
    video: callData.output.video,
    title,
    body,
    path,
    channelId: channel_id,
    tag,
    sentAt: seconds * 1000,
  };
}

/**
 * How long after it was sent a ring is still worth ringing: the server stops
 * ringing a call after 45 seconds, and a phone that was offline longer only
 * hears of it as missed.
 */
export const RING_FRESH_MS = 45_000;

export function ringIsFresh(push: CallPush, now: number): boolean {
  return push.signal === "ring" && now - push.sentAt < RING_FRESH_MS;
}

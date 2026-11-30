import { describe, expect, it } from "vitest";
import { callPushOf, ringIsFresh } from "./call-push";

const CALL_ID = "0193a0c4-7c1e-7cc3-9d2b-6f1f0e2a9b11";

/** A data-only FCM message as Android hands it over: every value a string. */
const fcm = (call: string, extra: Record<string, string> = {}) => ({
  call,
  kind: "chat.call",
  title: "はなこ",
  body: "📞 音声通話の着信です！",
  path: "/chat/c1",
  channel_id: "chat",
  tag: "abc",
  sent_at: "1800000000",
  data: JSON.stringify({ conversation_id: "c1", call_id: CALL_ID, video: true, ringing: true }),
  dataString: "",
  ...extra,
});

describe("call pushes", () => {
  it("reads a ring from FCM's strings", () => {
    expect(callPushOf(fcm("ring"))).toEqual({
      signal: "ring",
      callId: CALL_ID,
      conversationId: "c1",
      video: true,
      title: "はなこ",
      body: "📞 音声通話の着信です！",
      path: "/chat/c1",
      channelId: "chat",
      tag: "abc",
      sentAt: 1_800_000_000_000,
    });
  });

  it("reads a VoIP push's JSON as well", () => {
    const voip = { ...fcm("missed"), sent_at: 1_800_000_000, data: { call_id: CALL_ID } };
    expect(callPushOf(voip)).toMatchObject({ signal: "missed", callId: CALL_ID, video: false });
  });

  it("is nothing for another push or a broken one", () => {
    expect(callPushOf({ kind: "chat.message", data: "{}" })).toBeNull();
    expect(callPushOf(fcm("ring", { data: "{not json" }))).toBeNull();
    expect(callPushOf(fcm("ring", { data: JSON.stringify({ call_id: "nope" }) }))).toBeNull();
    expect(callPushOf(fcm("hang"))).toBeNull();
    expect(callPushOf(null)).toBeNull();
  });

  it("rings only while the server would still ring", () => {
    const ring = callPushOf(fcm("ring"));
    if (!ring) throw new Error("not a ring");
    expect(ringIsFresh(ring, ring.sentAt + 10_000)).toBe(true);
    expect(ringIsFresh(ring, ring.sentAt + 60_000)).toBe(false);
    expect(ringIsFresh({ ...ring, signal: "stop" }, ring.sentAt)).toBe(false);
  });
});

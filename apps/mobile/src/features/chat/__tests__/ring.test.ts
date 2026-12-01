import { Code, ConnectError } from "@connectrpc/connect";
import { waitFor } from "@testing-library/react-native";
import { chat, create, fromDate } from "@tokuly/api";
import { AppState } from "react-native";
import { api } from "#/lib/api";
import {
  bringAppForward,
  callScreenReady,
  endIncomingCall,
  finishIncomingCall,
  onCallScreen,
  setIncomingCallDeadline,
  showIncomingCall,
} from "#/platform/call-screen";
import { cancelReminder, defineBackgroundPushTask, showNotice } from "#/platform/notifications";
import { joinCall } from "../calls/session";

jest.mock("#/lib/api", () => ({ api: jest.fn(), apiWith: jest.fn(), authClient: jest.fn() }));
jest.mock("#/platform/call-screen", () => ({
  bringAppForward: jest.fn(),
  callScreenReady: jest.fn(async () => true),
  endIncomingCall: jest.fn(),
  finishIncomingCall: jest.fn(),
  onCallScreen: jest.fn(),
  setIncomingCallDeadline: jest.fn(),
  showIncomingCall: jest.fn(),
}));
jest.mock("#/platform/notifications", () => ({
  cancelReminder: jest.fn(async () => {}),
  defineBackgroundPushTask: jest.fn(),
  showNotice: jest.fn(async () => {}),
}));
jest.mock("../calls/session", () => ({ joinCall: jest.fn(async () => {}) }));

const CALL_ID = "0193a0c4-7c1e-7cc3-9d2b-6f1f0e2a9b11";
const SENT = 1_800_000_000;

/** A data-only FCM message as the background task gets it. */
const push = (call: string) => ({
  call,
  kind: "chat.call",
  title: "はなこ",
  body:
    call === "missed" ? "はなこさんからの音声通話に出られませんでした" : "📞 音声通話の着信です！",
  path: "/chat/c1",
  channel_id: "chat",
  tag: "tag-1",
  sent_at: String(SENT),
  data: JSON.stringify({ conversation_id: "c1", call_id: CALL_ID, video: false }),
});
const now = SENT * 1000 + 3_000;

/** The call as the server has it, ringing until `until`. */
function serverCall(state: chat.CallState, mine: chat.CallParticipantState, until: number) {
  return create(chat.CallSchema, {
    id: CALL_ID,
    conversationId: "c1",
    state,
    ringExpiresAt: fromDate(new Date(until)),
    participants: [{ user: { id: "me" }, state: mine }],
  });
}

/** The signed-in account's API, whose `getCall` gives `call`. */
function server(call: chat.Call | null) {
  const getCall = jest.fn(async () => ({ call }));
  const session = { state: { status: "signedIn", me: { user: { id: "me" } } }, refresh: jest.fn() };
  jest.mocked(api).mockReturnValue({ session, service: () => ({ getCall }) } as never);
  return getCall;
}

const RINGING_UNTIL = SENT * 1000 + 30_000;

let appState: string;
let ring: typeof import("../calls/ring");

/** The background task and the call screen's handlers, as loading the app registers them. */
function registered() {
  const task = jest.mocked(defineBackgroundPushTask).mock.calls[0]?.[0];
  const handlers = jest.mocked(onCallScreen).mock.calls[0]?.[0];
  if (!task || !handlers) throw new Error("nothing was registered at load");
  return { task, handlers };
}

beforeEach(() => {
  jest.clearAllMocks();
  server(serverCall(chat.CallState.RINGING, chat.CallParticipantState.RINGING, RINGING_UNTIL));
  appState = "background";
  Object.defineProperty(AppState, "currentState", { configurable: true, get: () => appState });
  jest.isolateModules(() => {
    ring = require("../calls/ring");
    require("../calls/ring-in-background");
  });
});

describe("calls ringing while the app is closed", () => {
  it("puts a ringing call on the system's call screen until the server's ringing time", async () => {
    await ring.onCallPush(push("ring"), now);
    expect(showIncomingCall).toHaveBeenCalledWith({
      callId: CALL_ID,
      caller: "はなこ",
      video: false,
      until: RINGING_UNTIL,
    });
    expect(showNotice).not.toHaveBeenCalled();
  });

  it("does not ring for a call that ended, or was answered, before the push arrived", async () => {
    server(serverCall(chat.CallState.ENDED, chat.CallParticipantState.MISSED, RINGING_UNTIL));
    await ring.onCallPush(push("ring"), now);
    server(serverCall(chat.CallState.ACTIVE, chat.CallParticipantState.JOINED, RINGING_UNTIL));
    await ring.onCallPush(push("ring"), now);
    server(null);
    await ring.onCallPush(push("ring"), now);
    expect(showIncomingCall).not.toHaveBeenCalled();
    expect(showNotice).not.toHaveBeenCalled();
  });

  it("checks a call already reported to CallKit and updates its native expiry without showing it twice", async () => {
    const { handlers } = registered();
    expect(handlers.incoming).toEqual(expect.any(Function));
    const clock = jest.spyOn(Date, "now").mockReturnValue(now);
    await handlers.incoming?.(push("ring"), CALL_ID);
    clock.mockRestore();
    await waitFor(() =>
      expect(setIncomingCallDeadline).toHaveBeenCalledWith(CALL_ID, RINGING_UNTIL),
    );
    expect(showIncomingCall).not.toHaveBeenCalled();
  });

  it("ends a late VoIP call that the server says no longer rings", async () => {
    server(serverCall(chat.CallState.ENDED, chat.CallParticipantState.MISSED, RINGING_UNTIL));
    const { handlers } = registered();
    expect(handlers.incoming).toEqual(expect.any(Function));
    const clock = jest.spyOn(Date, "now").mockReturnValue(now);
    await handlers.incoming?.(push("ring"), CALL_ID);
    clock.mockRestore();
    await waitFor(() => expect(endIncomingCall).toHaveBeenCalledWith(CALL_ID));
    expect(showIncomingCall).not.toHaveBeenCalled();
  });

  it("normalizes CallKit UUIDs before checking the push and setting its deadline", async () => {
    const { handlers } = registered();
    const clock = jest.spyOn(Date, "now").mockReturnValue(now);
    await handlers.incoming?.(push("ring"), CALL_ID.toUpperCase());
    clock.mockRestore();
    await waitFor(() =>
      expect(setIncomingCallDeadline).toHaveBeenCalledWith(CALL_ID, RINGING_UNTIL),
    );
    expect(endIncomingCall).not.toHaveBeenCalled();
  });

  it("does not ring for a call this account does not see", async () => {
    const getCall = server(null);
    getCall.mockRejectedValue(new ConnectError("call not found", Code.NotFound));
    await ring.onCallPush(push("ring"), now);
    expect(showIncomingCall).not.toHaveBeenCalled();
    expect(showNotice).not.toHaveBeenCalled();
  });

  it("rings until the push's time when the server cannot be asked", async () => {
    jest.mocked(api).mockImplementation(() => {
      throw new Error("offline");
    });
    await ring.onCallPush(push("ring"), now);
    expect(showIncomingCall).toHaveBeenCalledWith(
      expect.objectContaining({ until: SENT * 1000 + 45_000 }),
    );
  });

  it("is the handler of every push that reaches the app's code", async () => {
    const { task } = registered();
    await task(push("ring"));
    expect(showIncomingCall).toHaveBeenCalled();
    await task({ kind: "chat.message", title: "x" });
    expect(showIncomingCall).toHaveBeenCalledTimes(1);
  });

  it("leaves the ringing to the app on screen, and a ring that is too old", async () => {
    appState = "active";
    await ring.onCallPush(push("ring"), now);
    appState = "background";
    await ring.onCallPush(push("ring"), SENT * 1000 + 60_000);
    expect(showIncomingCall).not.toHaveBeenCalled();
    expect(showNotice).not.toHaveBeenCalled();
  });

  it("rings as a notification where the call screen is not switched on", async () => {
    jest.mocked(callScreenReady).mockResolvedValueOnce(false);
    await ring.onCallPush(push("ring"), now);
    expect(showIncomingCall).not.toHaveBeenCalled();
    expect(showNotice).toHaveBeenCalledWith("tag-1", {
      title: "はなこ",
      body: "📞 音声通話の着信です！",
      path: "/chat/c1",
      channel: "chat",
    });
  });

  it("stops ringing when the call is missed, and says so", async () => {
    await ring.onCallPush(push("missed"), now);
    expect(endIncomingCall).toHaveBeenCalledWith(CALL_ID);
    expect(showNotice).toHaveBeenCalledWith(
      "tag-1",
      expect.objectContaining({ body: expect.stringContaining("出られませんでした") }),
    );
  });

  it("stops ringing silently when the call was answered elsewhere", async () => {
    await ring.onCallPush(push("stop"), now);
    expect(endIncomingCall).toHaveBeenCalledWith(CALL_ID);
    expect(cancelReminder).toHaveBeenCalledWith("tag-1");
    expect(showNotice).not.toHaveBeenCalled();
  });

  it("brings the app up on an answer, and the app joins the call", async () => {
    const getCall = jest.fn(async () => ({
      call: { id: CALL_ID, conversationId: "c1", video: false },
    }));
    jest.mocked(api).mockReturnValue({ service: () => ({ getCall }) } as never);
    registered().handlers.answer(CALL_ID);
    expect(bringAppForward).toHaveBeenCalled();
    expect(ring.useAnsweredCall.getState().callId).toBe(CALL_ID);

    const queryClient = {} as never;
    await ring.joinAnsweredCall(queryClient, CALL_ID);
    expect(getCall).toHaveBeenCalledWith({ callId: CALL_ID });
    expect(joinCall).toHaveBeenCalledWith(queryClient, expect.objectContaining({ id: CALL_ID }));
    expect(finishIncomingCall).toHaveBeenCalledWith(CALL_ID);
  });

  it("declines on the server as the account signed in, signing back in first", async () => {
    const declineCall = jest.fn(async () => ({}));
    const session = {
      state: { status: "signedOut" } as { status: string },
      refresh: jest.fn(async () => {
        session.state = { status: "signedIn" };
      }),
    };
    jest.mocked(api).mockReturnValue({ session, service: () => ({ declineCall }) } as never);
    registered().handlers.decline(CALL_ID);
    await new Promise((resolve) => setTimeout(resolve, 0));
    expect(session.refresh).toHaveBeenCalled();
    expect(declineCall).toHaveBeenCalledWith({ callId: CALL_ID });
  });
});

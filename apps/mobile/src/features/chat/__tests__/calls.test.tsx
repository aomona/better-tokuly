import { QueryClientProvider } from "@tanstack/react-query";
import { act, fireEvent, render, screen, waitFor } from "@testing-library/react-native";
import { chat, create, fromDate } from "@tokuly/api";
import { SafeAreaProvider } from "react-native-safe-area-context";
import { currentAccount } from "#/features/session/account";
import { useSessionStore } from "#/features/session/store";
import { api } from "#/lib/api";
import { testQueryClient } from "#/testing/query";
import { CallHistoryScreen } from "../calls/call-history-screen";
import { CallHost } from "../calls/call-host";
import {
  callEnded,
  flipCamera,
  hangUpAs,
  startCall,
  toggleCamera,
  useCallSession,
} from "../calls/session";
import { useLive } from "../live";
import { MessageBubble } from "../message-bubble";

jest.mock("#/lib/api", () => ({ api: jest.fn(), apiWith: jest.fn(), authClient: jest.fn() }));
jest.mock("expo-router", () => ({ router: { push: jest.fn(), back: jest.fn() } }));
jest.mock("livekit-client", () => ({
  RoomEvent: new Proxy({}, { get: (_target, name) => String(name) }),
  Track: { Source: { Camera: "camera" } },
  VideoPresets: {
    h180: { resolution: { width: 320, height: 180 } },
    h360: { resolution: { width: 640, height: 360 } },
    h720: {
      resolution: { width: 1280, height: 720, frameRate: 30 },
      encoding: { maxBitrate: 1_700_000, maxFramerate: 30 },
    },
  },
}));
// LiveKit is the device's: a connection that opens at once and holds no one else.
const mockRooms: {
  connect: jest.Mock;
  disconnect: jest.Mock;
  mic: jest.Mock;
  camera: jest.Mock;
  restartCamera: jest.Mock;
}[] = [];
jest.mock("#/lib/livekit", () => ({
  openRoom: async () => {
    const mic = jest.fn(async () => {});
    const restartCamera = jest.fn(async () => {});
    let cameraTrack: { restartTrack: jest.Mock } | undefined;
    const camera = jest.fn(async (enabled: boolean) => {
      if (enabled) cameraTrack ??= { restartTrack: restartCamera };
    });
    const room = {
      on: () => {},
      connect: jest.fn(async () => {}),
      disconnect: jest.fn(async () => {}),
      mic,
      camera,
      restartCamera,
      remoteParticipants: new Map(),
      localParticipant: {
        setMicrophoneEnabled: mic,
        setCameraEnabled: camera,
        getTrackPublication: () => (cameraTrack ? { track: cameraTrack } : undefined),
      },
    };
    mockRooms.push(room);
    return room;
  },
  closeRoom: async (room: { disconnect(): Promise<void> }) => room.disconnect(),
}));

/** The connection the call opened. */
function firstRoom() {
  const room = mockRooms[0];
  if (!room) throw new Error("no connection was opened");
  return room;
}

const user = (id: string) => ({ id, handle: id, displayName: id.toUpperCase() });
const CREDENTIALS = { url: "ws://livekit", token: "token", room: "call-1" };

const ringing = (id: string) =>
  create(chat.CallSchema, {
    id,
    conversationId: "c1",
    state: chat.CallState.RINGING,
    startedBy: user("friend"),
    participants: [
      { user: user("friend"), state: chat.CallParticipantState.JOINED },
      { user: user("me"), state: chat.CallParticipantState.RINGING },
    ],
  });

/** The API of one account, and every call it was asked to make. */
function account() {
  const calls: string[] = [];
  const service = {
    startCall: async (request: { conversationId: string; video: boolean }) => {
      calls.push(`startCall:${request.conversationId}:${request.video}`);
      return { call: { ...ringing("call-1"), startedBy: user("me") }, credentials: CREDENTIALS };
    },
    joinCall: async (request: { callId: string }) => {
      calls.push(`joinCall:${request.callId}`);
      return {
        call: { ...ringing(request.callId), state: chat.CallState.ACTIVE },
        credentials: CREDENTIALS,
      };
    },
    leaveCall: async (request: { callId: string }) =>
      void calls.push(`leaveCall:${request.callId}`),
    declineCall: async (request: { callId: string }) =>
      void calls.push(`declineCall:${request.callId}`),
    getConversation: async () => ({ conversation: { id: "c1", members: [user("friend")] } }),
    getCapabilities: async () => ({ capabilities: { callsEnabled: true } }),
    listCalls: async (request: { missedOnly: boolean }) => {
      calls.push(`listCalls:${request.missedOnly}`);
      const missed = create(chat.CallSchema, {
        id: "old-1",
        conversationId: "c1",
        startedBy: user("friend"),
        state: chat.CallState.ENDED,
        participants: [
          { user: user("friend"), state: chat.CallParticipantState.LEFT },
          { user: user("me"), state: chat.CallParticipantState.MISSED },
        ],
      });
      const mine = create(chat.CallSchema, {
        id: "old-2",
        conversationId: "c1",
        video: true,
        state: chat.CallState.ENDED,
        startedBy: user("me"),
        durationSeconds: 75,
        participants: [
          { user: user("me"), state: chat.CallParticipantState.LEFT },
          { user: user("friend"), state: chat.CallParticipantState.LEFT },
        ],
      });
      return { calls: request.missedOnly ? [missed] : [missed, mine], page: {} };
    },
  };
  return { object: { service: () => service }, calls };
}

function signIn(who: ReturnType<typeof account>) {
  jest.mocked(api).mockReturnValue(who.object as never);
  useSessionStore.setState({
    state: { status: "signedIn", sessionId: "session-me", me: { user: user("me") } },
  } as never);
}

async function host() {
  const queryClient = testQueryClient();
  await render(
    <SafeAreaProvider
      initialMetrics={{
        frame: { x: 0, y: 0, width: 360, height: 720 },
        insets: { top: 0, left: 0, right: 0, bottom: 0 },
      }}
    >
      <QueryClientProvider client={queryClient}>
        <CallHost />
      </QueryClientProvider>
    </SafeAreaProvider>,
  );
  return queryClient;
}

describe("calls", () => {
  beforeEach(() => {
    mockRooms.length = 0;
    useCallSession.setState({ active: null });
    useLive.getState().reset();
  });

  it("starts a voice call, shows its screen, and hangs up", async () => {
    const me = account();
    signIn(me);
    const queryClient = await host();
    await act(() => startCall(queryClient, "c1", false));
    expect(me.calls).toEqual(["startCall:c1:false"]);
    expect(useCallSession.getState().active).toMatchObject({
      callId: "call-1",
      phase: "connected",
    });
    expect(firstRoom().connect).toHaveBeenCalledWith("ws://livekit", "token");
    expect(firstRoom().mic).toHaveBeenCalledWith(true);
    expect(screen.getByTestId("call-screen")).toBeOnTheScreen();

    await act(() => fireEvent.press(screen.getByTestId("call-hangup")));
    expect(me.calls).toContain("leaveCall:call-1");
    expect(firstRoom().disconnect).toHaveBeenCalled();
    expect(screen.queryByTestId("call-screen")).toBeNull();
  });

  it("starts a video call on the front camera, in 720p and simulcast layers", async () => {
    const me = account();
    signIn(me);
    const queryClient = await host();
    await act(() => startCall(queryClient, "c1", true));
    expect(firstRoom().camera).toHaveBeenCalledWith(
      true,
      expect.objectContaining({
        facingMode: "user",
        resolution: expect.objectContaining({ width: 1280, height: 720 }),
      }),
      expect.objectContaining({ simulcast: true, videoSimulcastLayers: expect.any(Array) }),
    );
    expect(useCallSession.getState().active).toMatchObject({ cameraOn: true, frontCamera: true });
    expect(screen.getByTestId("call-flip")).toBeOnTheScreen();

    // The first flip goes to the back camera, the next one back to the front.
    await act(() => flipCamera());
    expect(firstRoom().restartCamera).toHaveBeenLastCalledWith(
      expect.objectContaining({ facingMode: "environment" }),
    );
    expect(useCallSession.getState().active?.frontCamera).toBe(false);
    await act(() => flipCamera());
    expect(firstRoom().restartCamera).toHaveBeenLastCalledWith(
      expect.objectContaining({ facingMode: "user" }),
    );
    expect(useCallSession.getState().active?.frontCamera).toBe(true);
    await act(() => callEnded("call-1"));
  });

  it("turns the camera back on facing the person, even after a flip", async () => {
    const me = account();
    signIn(me);
    const queryClient = await host();
    await act(() => startCall(queryClient, "c1", true));
    await act(() => flipCamera());
    await act(() => toggleCamera());
    expect(firstRoom().camera).toHaveBeenLastCalledWith(false);
    expect(useCallSession.getState().active).toMatchObject({ cameraOn: false });

    firstRoom().restartCamera.mockClear();
    await act(() => toggleCamera());
    expect(firstRoom().camera).toHaveBeenLastCalledWith(
      true,
      expect.objectContaining({ facingMode: "user" }),
      expect.objectContaining({ simulcast: true }),
    );
    // The track kept the back camera through the pause: it is restarted on the front one.
    expect(firstRoom().restartCamera).toHaveBeenCalledWith(
      expect.objectContaining({ facingMode: "user" }),
    );
    expect(useCallSession.getState().active).toMatchObject({ cameraOn: true, frontCamera: true });
    await act(() => callEnded("call-1"));
  });

  it("starts a voice call without the camera", async () => {
    const me = account();
    signIn(me);
    const queryClient = await host();
    await act(() => startCall(queryClient, "c1", false));
    expect(firstRoom().camera).not.toHaveBeenCalled();
    expect(screen.queryByTestId("call-flip")).toBeNull();
    await act(() => callEnded("call-1"));
  });

  it("rings for an incoming call, answers it, and closes when it ends", async () => {
    const me = account();
    signIn(me);
    await host();
    await act(() => useLive.getState().setCall(ringing("call-2")));
    expect(screen.getByTestId("incoming-call")).toBeOnTheScreen();

    await act(() => fireEvent.press(screen.getByTestId("call-accept")));
    expect(me.calls).toEqual(["joinCall:call-2"]);
    expect(screen.queryByTestId("incoming-call")).toBeNull();
    expect(screen.getByTestId("call-screen")).toBeOnTheScreen();

    // The call ended for everyone: the screen goes without leaving again.
    await act(() => callEnded("call-2"));
    expect(screen.queryByTestId("call-screen")).toBeNull();
    expect(me.calls).not.toContain("leaveCall:call-2");
  });

  it("declines a ringing call", async () => {
    const me = account();
    signIn(me);
    await host();
    await act(() => useLive.getState().setCall(ringing("call-3")));
    await act(() => fireEvent.press(screen.getByTestId("call-decline")));
    expect(me.calls).toEqual(["declineCall:call-3"]);
    expect(screen.queryByTestId("incoming-call")).toBeNull();
  });

  it("ends the call of an account that leaves, with that account's API", async () => {
    const me = account();
    signIn(me);
    const queryClient = await host();
    await act(() => startCall(queryClient, "c1", true));
    const leaving = currentAccount();
    // Another account takes over before the hook runs: the call still leaves as `me`.
    signIn(account());
    if (!leaving) throw new Error("not signed in");
    await act(() => hangUpAs(leaving));
    expect(me.calls).toContain("leaveCall:call-1");
    expect(useCallSession.getState().active).toBeNull();
  });

  it("lists the calls, missed ones apart, and calls back", async () => {
    const me = account();
    signIn(me);
    const queryClient = testQueryClient();
    await render(
      <QueryClientProvider client={queryClient}>
        <CallHistoryScreen />
      </QueryClientProvider>,
    );
    // 「不在着信」も分類タブの文字なので、行そのものが出るまで待つ。
    expect((await screen.findAllByTestId("call-row")).length).toBe(2);
    expect(screen.getByText(/1:15/)).toBeOnTheScreen();

    // The second row is my video call: calling back calls again, with video.
    const [, back] = await screen.findAllByTestId("call-back");
    if (!back) throw new Error("no call-back button on the second row");
    await act(() => fireEvent.press(back));
    expect(me.calls).toContain("startCall:c1:true");
    await act(() => useCallSession.getState().active && callEnded("call-1"));
  });
  it("shows a call in the timeline and calls back from it", async () => {
    const me = account();
    signIn(me);
    const queryClient = testQueryClient();
    const message = create(chat.MessageSchema, {
      id: "message-call",
      conversationId: "c1",
      kind: chat.MessageKind.CALL,
      createdAt: fromDate(new Date(2026, 10, 3, 12, 0)),
      call: {
        callId: "call-9",
        video: false,
        state: chat.CallState.ENDED,
        endReason: chat.CallEndReason.MISSED,
        startedById: "friend",
      },
    });
    await render(
      <QueryClientProvider client={queryClient}>
        <MessageBubble
          message={message}
          myId="me"
          first
          last
          group={false}
          canCall
          onLongPress={() => {}}
          onReact={() => {}}
          onRetry={() => {}}
        />
      </QueryClientProvider>,
    );

    expect(screen.getByTestId("call-message")).toHaveTextContent(/不在着信/);
    await act(() => fireEvent.press(screen.getByTestId("call-again")));
    await waitFor(() => expect(me.calls).toContain("startCall:c1:false"));
    await act(() => callEnded("call-1"));
  });
});

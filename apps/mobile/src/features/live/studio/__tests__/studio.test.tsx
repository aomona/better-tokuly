import { QueryClientProvider } from "@tanstack/react-query";
import { act, fireEvent, render, screen } from "@testing-library/react-native";
import { create, live } from "@tokuly/api";
import { publishOverWhip } from "@tokuly/webrtc/session";
import { router, useFocusEffect } from "expo-router";
import { Alert } from "react-native";
import { SafeAreaProvider } from "react-native-safe-area-context";
import { currentAccount } from "#/features/session/account";
import { useSessionStore } from "#/features/session/store";
import { webScreenHref } from "#/features/web/handoff";
import { api } from "#/lib/api";
import { testQueryClient } from "#/testing/query";
import lifecycle from "../../lifecycle";
import { closeBroadcast, useBroadcast } from "../broadcast";
import { ControlRoomScreen } from "../control-room-screen";
import { NewStreamScreen } from "../stream-form";

jest.mock("#/lib/api", () => ({ api: jest.fn(), apiWith: jest.fn(), authClient: jest.fn() }));
jest.mock("expo-router", () => ({
  router: { push: jest.fn(), replace: jest.fn() },
  useFocusEffect: jest.fn(),
}));
jest.mock("expo-keep-awake", () => ({ useKeepAwake: jest.fn() }));
jest.mock("#/platform/bluetooth", () => ({ askForBluetooth: async () => {} }));
jest.mock("#/platform/device", () => ({ deviceId: async () => "install-1" }));
jest.mock("@tokuly/webrtc/session", () => ({
  MediaSessionError: class extends Error {
    status = 0;
  },
  publishOverWhip: jest.fn(),
}));
// The phone's capture: a stream of one video and one audio track, whose stopping the tests see.
const mockTracks = {
  video: { stop: jest.fn(), enabled: true },
  audio: { stop: jest.fn(), enabled: true },
};
jest.mock("@livekit/react-native-webrtc", () => {
  const { View } = require("react-native");
  return {
    RTCView: () => require("react").createElement(View, { testID: "rtc-view" }),
    mediaDevices: {
      getUserMedia: jest.fn(async () => ({
        toURL: () => "stream-url",
        getTracks: () => [mockTracks.video, mockTracks.audio],
        getAudioTracks: () => [mockTracks.audio],
        getVideoTracks: () => [mockTracks.video],
      })),
    },
  };
});
jest.mock("#/lib/realtime", () => ({
  realtime: () => ({
    onFrame: () => () => {},
    subscribe: () => ({ release: () => {} }),
    start: () => {},
  }),
}));

const STREAM = create(live.StreamSchema, {
  summary: {
    id: "s1",
    shortId: "abc",
    title: "まったり雑談",
    status: live.StreamStatus.UPCOMING,
    channel: { id: "c1", name: "ミナ" },
  },
  chat: { enabled: true },
  viewer: { isOwner: true, canChat: true },
  studio: { encoderConnected: false, autoStart: true },
  realtimeTopic: "live:s1",
});

/** The stream as it is on air. */
function onAirStream(studio: { encoderConnected?: boolean }) {
  return create(live.StreamSchema, {
    ...STREAM,
    summary: create(live.StreamSummarySchema, {
      id: "s1",
      shortId: "abc",
      title: "まったり雑談",
      channel: { id: "c1", name: "ミナ" },
      status: live.StreamStatus.LIVE,
    }),
    studio: create(live.StreamStudioInfoSchema, studio),
  });
}

/** The API of one account: its stream, its channel, and what it was asked to write. */
function account(
  name: string,
  stream = STREAM,
  channels = [{ summary: { id: "c1", name: "ミナ", handle: "mina" } }],
) {
  const calls: string[] = [];
  const created: live.CreateStreamRequest[] = [];
  const object = {
    service: () => ({
      getStream: async () => ({ stream }),
      listChatMessages: async () => ({ messages: [] }),
      listBlockedUsers: async () => ({ users: [] }),
      getGiftTiers: async () => ({ tiers: [] }),
      listMyChannels: async () => ({ channels: [...channels] }),
      createStream: async (request: live.CreateStreamRequest) => {
        created.push(request);
        calls.push(`${name}:create`);
        return { stream };
      },
      getIngestInfo: async () => {
        calls.push(`${name}:ingest`);
        return { ingest: { whipUrl: "https://media.example/whip", whipBearerToken: "secret" } };
      },
      endStream: async () => {
        calls.push(`${name}:end`);
        return {
          stream: { ...stream, summary: { ...stream.summary, status: live.StreamStatus.ENDED } },
        };
      },
    }),
  };
  return { object, calls, created };
}

function signIn(who: ReturnType<typeof account>, sessionId: string) {
  jest.mocked(api).mockReturnValue(who.object as never);
  useSessionStore.setState({
    state: {
      status: "signedIn",
      sessionId,
      me: { user: { id: sessionId, handle: sessionId } },
    } as never,
  });
}

async function show(element: React.ReactElement) {
  await render(
    <SafeAreaProvider
      initialMetrics={{
        frame: { x: 0, y: 0, width: 320, height: 640 },
        insets: { top: 0, left: 0, right: 0, bottom: 0 },
      }}
    >
      <QueryClientProvider client={testQueryClient()}>{element}</QueryClientProvider>
    </SafeAreaProvider>,
  );
}

/** Presses the destructive button of the confirmation the screen just asked. */
function confirmed() {
  const [, , buttons] = jest.mocked(Alert.alert).mock.calls.at(-1) ?? [];
  buttons?.find((button) => button.style === "destructive")?.onPress?.();
}

beforeEach(async () => {
  await closeBroadcast();
  jest.clearAllMocks();
  jest.spyOn(Alert, "alert").mockImplementation(() => {});
});

describe("the control room", () => {
  it("opens the camera, sends it to the stream with the key asked for just now, and stops", async () => {
    const closeSession = jest.fn();
    jest.mocked(publishOverWhip).mockResolvedValue({
      connection: { addEventListener: jest.fn() },
      close: closeSession,
    } as never);
    const a = account("a");
    signIn(a, "session-a");
    await show(<ControlRoomScreen streamId="abc" />);

    expect(await screen.findByTestId("rtc-view")).toBeOnTheScreen();
    await fireEvent.press(screen.getByTestId("broadcast-start"));
    expect(a.calls).toContain("a:ingest");
    expect(publishOverWhip).toHaveBeenCalledWith(
      "https://media.example/whip",
      "secret",
      expect.anything(),
      expect.any(AbortSignal),
    );
    expect(await screen.findByTestId("broadcast-sending")).toBeOnTheScreen();

    await fireEvent.press(screen.getByTestId("broadcast-stop"));
    expect(closeSession).toHaveBeenCalled();
    expect(screen.queryByTestId("broadcast-sending")).not.toBeOnTheScreen();
  });

  it("ends the stream as the account that pressed it, once confirmed", async () => {
    const onAir = onAirStream({ encoderConnected: true });
    const a = account("a", onAir);
    signIn(a, "session-a");
    await show(<ControlRoomScreen streamId="abc" />);
    await fireEvent.press(await screen.findByTestId("control-end"));
    expect(a.calls).not.toContain("a:end");
    await act(async () => confirmed());
    expect(a.calls).toContain("a:end");
  });

  it("drops an end answered after the account was switched, and ends the camera with its account", async () => {
    const onAir = onAirStream({});
    const a = account("a", onAir);
    const b = account("b");
    signIn(a, "session-a");
    await show(<ControlRoomScreen streamId="abc" />);
    await screen.findByTestId("rtc-view");
    await fireEvent.press(await screen.findByTestId("control-end"));

    // The account leaves before the answer: its camera is let go, and nothing is shown under the next one.
    await act(async () => lifecycle.beforeLeave(currentAccount() as never));
    expect(mockTracks.video.stop).toHaveBeenCalled();
    expect(useBroadcast.getState().phase).toBe("idle");
    await act(async () => signIn(b, "session-b"));
    expect(b.calls).toEqual([]);
  });

  it("is not the control room of a stream that is someone else's", async () => {
    const other = create(live.StreamSchema, {
      ...STREAM,
      viewer: create(live.StreamViewerStateSchema, { isOwner: false }),
    });
    signIn(account("a", other), "session-a");
    await show(<ControlRoomScreen streamId="abc" />);
    expect(await screen.findByTestId("control-not-yours")).toBeOnTheScreen();
    expect(useBroadcast.getState().phase).toBe("idle");
  });
});

describe("the new stream form", () => {
  it("makes the stream as the account in use and goes to its control room", async () => {
    const a = account("a");
    signIn(a, "session-a");
    await show(<NewStreamScreen />);
    const title = await screen.findByTestId("form-title");
    await fireEvent.changeText(title, "  放課後ゲーム  ");
    await fireEvent.changeText(screen.getByTestId("form-tags"), "#ゲーム, 初見");
    await fireEvent.press(screen.getByTestId("form-create"));
    expect(a.created).toHaveLength(1);
    expect(a.created[0]).toMatchObject({
      title: "放課後ゲーム",
      tags: ["ゲーム", "初見"],
      autoStart: true,
      lowLatency: true,
    });
    expect(a.created[0]?.scheduledAt).toBeUndefined();
    expect(router.replace).toHaveBeenCalledWith("/live/studio/abc");
  });

  it("makes the stream on the channel picked when there are several", async () => {
    const a = account("a", STREAM, [
      { summary: { id: "c1", name: "ミナ", handle: "mina" } },
      { summary: { id: "c2", name: "ゲーム部", handle: "gameclub" } },
    ]);
    signIn(a, "session-a");
    await show(<NewStreamScreen />);
    await fireEvent.changeText(await screen.findByTestId("form-title"), "部活配信");
    await fireEvent.press(screen.getByTestId("form-channel"));
    await fireEvent.press(await screen.findByTestId("form-channel-c2"));
    await fireEvent.press(screen.getByTestId("form-create"));
    expect(a.created[0]).toMatchObject({ channelId: "c2" });
  });

  it("does not open the control room of a stream another account switched in meanwhile", async () => {
    const a = account("a");
    const b = account("b");
    let release: () => void = () => {};
    const slow = {
      service: () => ({
        ...a.object.service(),
        createStream: () =>
          new Promise((resolve) => {
            release = () => resolve({ stream: STREAM });
          }),
      }),
    };
    jest.mocked(api).mockReturnValue(slow as never);
    useSessionStore.setState({
      state: { status: "signedIn", sessionId: "session-a", me: {} } as never,
    });
    await show(<NewStreamScreen />);
    await fireEvent.changeText(await screen.findByTestId("form-title"), "雑談");
    await fireEvent.press(screen.getByTestId("form-create"));
    await act(async () => signIn(b, "session-b"));
    await act(async () => release());
    expect(router.replace).not.toHaveBeenCalled();
  });

  it("needs a title, and a channel", async () => {
    signIn(account("a"), "session-a");
    await show(<NewStreamScreen />);
    await screen.findByTestId("form-title");
    expect(screen.getByTestId("form-create")).toBeDisabled();
  });
});

test("opens channel creation and reloads the channels on return", async () => {
  const channels: { summary: { id: string; name: string; handle: string } }[] = [];
  const a = account("a", STREAM, channels);
  signIn(a, "session-a");
  await show(<NewStreamScreen />);

  await fireEvent.press(await screen.findByTestId("live-create-channel"));
  expect(router.push).toHaveBeenCalledWith(webScreenHref("/studio/channels/new"));

  channels.push({ summary: { id: "c1", name: "ミナ", handle: "mina" } });
  await act(async () => {
    jest.mocked(useFocusEffect).mock.lastCall?.[0]();
  });
  expect(await screen.findByTestId("form-title")).toBeOnTheScreen();
});

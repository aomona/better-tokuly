import { timestampNow } from "@bufbuild/protobuf/wkt";
import { QueryClientProvider } from "@tanstack/react-query";
import { act, fireEvent, render, screen, waitFor } from "@testing-library/react-native";
import { create, school } from "@tokuly/api";
import { router } from "expo-router";
import type { ReactNode } from "react";
import { Alert } from "react-native";
import { currentAccount, isActive } from "#/features/session/account";
import { api } from "#/lib/api";
import { testQueryClient } from "#/testing/query";
import links from "../links";
import { NewRoomScreen } from "../new-room-screen";
import { RoomScreen } from "../room-screen";
import { RoomsScreen } from "../rooms-screen";

jest.mock("#/lib/api", () => ({ api: jest.fn(), apiWith: jest.fn(), authClient: jest.fn() }));
jest.mock("#/features/session/account", () => ({ currentAccount: jest.fn(), isActive: jest.fn() }));
jest.mock("#/features/session/store", () => ({
  useMe: () => ({ timeZone: "Asia/Tokyo", user: { id: mockMe } }),
}));
jest.mock("#/lib/realtime", () => ({
  realtime: () => ({
    subscribe: () => ({ release: () => {} }),
    onFrame: () => () => {},
    start: () => {},
  }),
}));
let mockRoomId = "r1";
let mockMe = "host";
jest.mock("expo-router", () => ({
  router: { push: jest.fn(), replace: jest.fn(), back: jest.fn() },
  Stack: { Screen: () => null },
  useLocalSearchParams: () => ({ roomId: mockRoomId }),
}));

const host = { id: "host", handle: "host", displayName: "ホスト" };

function roomOf(init: Partial<Omit<school.StudyRoom, "$typeName" | "$unknown">> = {}) {
  return create(school.StudyRoomSchema, {
    id: "r1",
    title: "テスト前もくもく会",
    host,
    audience: school.RoomAudience.FRIENDS,
    timer: { mode: school.StudyMode.POMODORO, state: school.TimerState.IDLE },
    memberCount: 1,
    memberCap: 10,
    members: [{ user: host, host: true, studiedSeconds: 0 }],
    joined: true,
    hostPresent: true,
    ...init,
  });
}

/** The signed-in account's room service, answering with `room`; what it was sent is in `sent`. */
function signIn(room: school.StudyRoom) {
  const sent: Record<string, unknown[]> = {};
  const record =
    <T,>(name: string, answer: T) =>
    async (request: unknown) => {
      sent[name] = [...(sent[name] ?? []), request];
      return answer;
    };
  const service = {
    listStudyRooms: async (request: { scope: school.RoomScope }) => ({
      rooms:
        request.scope === school.RoomScope.MINE
          ? [room]
          : [room, roomOf({ id: "r2", title: "数学部", joined: false })],
    }),
    getStudyRoom: async () => ({ room }),
    listSubjects: async () => ({ subjects: [] }),
    createStudyRoom: record("create", { room, heartbeatIntervalSeconds: 60 }),
    joinStudyRoom: record("join", {
      room: { ...room, joined: true },
      heartbeatIntervalSeconds: 60,
    }),
    controlStudyRoomTimer: record("control", {
      timer: create(school.TimerSnapshotSchema, {
        mode: school.StudyMode.POMODORO,
        state: school.TimerState.RUNNING,
        serverTime: timestampNow(),
      }),
    }),
    sendStudyRoomReaction: record("react", {}),
  };
  const account = { sessionId: "a", userId: mockMe, api: { service: () => service } };
  jest.mocked(api).mockReturnValue(account.api as never);
  jest.mocked(currentAccount).mockReturnValue(account as never);
  jest.mocked(isActive).mockReturnValue(true);
  return sent;
}

async function show(children: ReactNode) {
  await render(<QueryClientProvider client={testQueryClient()}>{children}</QueryClientProvider>);
}

beforeEach(() => {
  mockRoomId = "r1";
  mockMe = "host";
  jest.spyOn(Alert, "alert").mockImplementation(() => {});
  jest.mocked(router.replace).mockClear();
});

it("opens rooms on their own screens", () => {
  const open = (link: string) => {
    const target = links.find((each) => each.path.test(link));
    const match = link.match(target?.path ?? /$^/);
    return match && target?.screen(match, link);
  };
  expect(open("/school/rooms")).toBe("/school/rooms");
  expect(open("/school/rooms/r1")).toBe("/school/room?roomId=r1");
});

it("lists the caller's room apart from the others", async () => {
  signIn(roomOf());
  await show(<RoomsScreen />);
  expect(await screen.findByTestId("room-r2")).toBeTruthy();
  expect(screen.getAllByTestId("room-r1")).toHaveLength(1);
  expect(screen.getByText("入室中")).toBeTruthy();
});

it("lets the host start the shared timer and react", async () => {
  const sent = signIn(roomOf());
  await show(<RoomScreen />);
  await fireEvent.press(await screen.findByTestId("room-start"));
  await waitFor(() =>
    expect(sent.control).toEqual([{ roomId: "r1", action: school.TimerAction.START }]),
  );
  await fireEvent.press(screen.getByTestId("room-react-cheer"));
  await waitFor(() =>
    expect(sent.react).toEqual([{ reaction: school.RoomReaction.CHEER, toUserId: "" }]),
  );
});

it("lets someone outside join, and runs no timer for them", async () => {
  mockMe = "guest";
  const sent = signIn(roomOf({ joined: false }));
  await show(<RoomScreen />);
  expect(await screen.findByTestId("room-join")).toBeTruthy();
  expect(screen.queryByTestId("room-start")).toBeNull();
  await fireEvent.press(screen.getByTestId("room-join"));
  await waitFor(() => expect(sent.join).toEqual([{ roomId: "r1", subjectId: "" }]));
});

it("says a room that is gone is gone", async () => {
  signIn(roomOf({ closedAt: { seconds: 1n, nanos: 0 } as never }));
  await show(<RoomScreen />);
  expect(await screen.findByTestId("room-gone")).toBeTruthy();
});

it("opens a room with a title and goes into it", async () => {
  const sent = signIn(roomOf());
  await show(<NewRoomScreen />);
  await fireEvent.changeText(screen.getByTestId("room-title"), "テスト前もくもく会");
  await act(async () => {
    await fireEvent.press(screen.getByTestId("room-create"));
  });
  await waitFor(() => expect(sent.create).toHaveLength(1));
  expect(sent.create?.[0]).toMatchObject({ title: "テスト前もくもく会", memberCap: 0 });
  expect(router.replace).toHaveBeenCalledWith("/school/room?roomId=r1");
});

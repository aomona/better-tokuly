import { QueryClientProvider } from "@tanstack/react-query";
import { act, fireEvent, render, screen } from "@testing-library/react-native";
import { create, plans } from "@tokuly/api";
import { combine } from "@tokuly/core/plans";
import { router } from "expo-router";
import type { ReactNode } from "react";
import { Alert } from "react-native";
import { SafeAreaProvider } from "react-native-safe-area-context";
import { useSessionStore } from "#/features/session/store";
import { api } from "#/lib/api";
import { testQueryClient } from "#/testing/query";
import { CountdownList } from "../countdowns/countdown-list";
import { CountdownScreen } from "../countdowns/countdown-screen";

jest.mock("#/lib/api", () => ({ api: jest.fn(), apiWith: jest.fn(), authClient: jest.fn() }));
jest.mock("expo-router", () => ({
  router: { push: jest.fn(), replace: jest.fn(), back: jest.fn(), canGoBack: jest.fn(() => true) },
}));
jest.mock("@react-native-community/datetimepicker", () =>
  require("../../../components/datetimepicker.mock"),
);

const ME = { id: "me", handle: "me", displayName: "わたし" };
const YUI = { id: "yui", handle: "yui", displayName: "ゆい" };

const FESTIVAL = create(plans.CountdownSchema, {
  id: "cd-1",
  owner: ME,
  title: "文化祭",
  emoji: "🏮",
  date: "2026-12-24",
  nextDate: "2026-12-24",
  daysLeft: 23,
  sharing: plans.CountdownSharing.PRIVATE,
});
const LIVE = create(plans.CountdownSchema, {
  id: "cd-2",
  owner: YUI,
  title: "ライブ",
  emoji: "🎤",
  date: "2026-12-02",
  nextDate: "2026-12-02",
  daysLeft: 1,
});

function signIn(sessionId = "s1") {
  useSessionStore.setState({
    state: { status: "signedIn", sessionId, me: { user: ME, timeZone: "Asia/Tokyo" } },
  } as never);
}

function server() {
  const sent: { method: string; request: unknown }[] = [];
  const service = {
    listCountdowns: async () => ({ countdowns: [FESTIVAL, LIVE] }),
    getCountdown: async ({ countdownId }: { countdownId: string }) => ({
      countdown: countdownId === LIVE.id ? LIVE : FESTIVAL,
    }),
    listFriends: async () => ({ friends: [{ user: YUI }] }),
    createCountdown: async (request: unknown) => {
      sent.push({ method: "createCountdown", request });
      return { countdown: { ...FESTIVAL, id: "cd-new" } };
    },
    updateCountdown: async (request: unknown) => {
      sent.push({ method: "updateCountdown", request });
      return { countdown: { ...FESTIVAL, sharing: plans.CountdownSharing.PROFILE } };
    },
    deleteCountdown: async (request: unknown) => {
      sent.push({ method: "deleteCountdown", request });
      return {};
    },
  };
  jest.mocked(api).mockReturnValue({ service: () => service } as never);
  signIn();
  return { sent, service };
}

async function show(children: ReactNode) {
  await render(
    <SafeAreaProvider
      initialMetrics={{
        frame: { x: 0, y: 0, width: 360, height: 720 },
        insets: { top: 0, left: 0, right: 0, bottom: 0 },
      }}
    >
      <QueryClientProvider client={testQueryClient()}>{children}</QueryClientProvider>
    </SafeAreaProvider>,
  );
}

beforeEach(() => {
  jest.clearAllMocks();
  jest.useFakeTimers({ now: new Date("2026-12-01T03:00:00Z"), advanceTimers: true });
});
afterEach(() => jest.useRealTimers());

describe("countdowns", () => {
  it("shows mine and a friend's, with the days left", async () => {
    server();
    await show(<CountdownList />);
    expect(await screen.findByTestId("countdown-card-cd-1")).toHaveTextContent(
      /文化祭.*あと.*23.*日/,
    );
    expect(screen.getByTestId("countdown-card-cd-2")).toHaveTextContent(/ライブ/);
  });

  it("makes one from a preset, on a day picked from the calendar", async () => {
    const { sent } = server();
    await show(<CountdownList />);
    await act(() => fireEvent.press(screen.getByTestId("countdowns-new")));
    await act(() => fireEvent.press(screen.getByTestId("countdown-preset-exam")));
    await act(() => fireEvent.press(screen.getByTestId("countdown-date")));
    const picker = screen.getByTestId("plan-date-picker");
    await act(() => picker.props.onValueChange({}, combine("2027-01-20", "12:00", "Asia/Tokyo")));
    await act(() => fireEvent.press(screen.getByTestId("plan-picker-confirm")));
    await act(() => fireEvent.press(screen.getByTestId("countdown-save")));
    expect(sent).toEqual([
      {
        method: "createCountdown",
        request: {
          title: "テスト",
          emoji: "📝",
          date: "2027-01-20",
          repeatsYearly: false,
          sharing: plans.CountdownSharing.PRIVATE,
          sharedWithIds: [],
        },
      },
    ]);
    expect(router.push).toHaveBeenCalledWith("/plans/countdowns/cd-new");
  });

  it("pins my countdown to the profile, and deletes it after asking", async () => {
    const { sent } = server();
    const alert = jest.spyOn(Alert, "alert").mockImplementation(() => undefined);
    await show(<CountdownScreen countdownId="cd-1" />);
    await act(async () => fireEvent.press(await screen.findByTestId("countdown-pin")));
    expect(sent[0]).toEqual({
      method: "updateCountdown",
      request: { countdownId: "cd-1", sharing: plans.CountdownSharing.PROFILE, sharedWithIds: [] },
    });

    await act(() => fireEvent.press(screen.getByTestId("countdown-delete")));
    const buttons = alert.mock.calls.at(-1)?.[2] as { style?: string; onPress?(): void }[];
    await act(() => buttons.find((button) => button.style === "destructive")?.onPress?.());
    expect(sent.at(-1)).toEqual({ method: "deleteCountdown", request: { countdownId: "cd-1" } });
    expect(router.back).toHaveBeenCalled();
  });

  it("shows a friend's countdown as theirs, with nothing to change", async () => {
    server();
    await show(<CountdownScreen countdownId="cd-2" />);
    expect(await screen.findByText("ゆいが共有してくれたよ")).toBeOnTheScreen();
    expect(screen.queryByTestId("countdown-pin")).toBeNull();
  });

  it("leaves the screen alone when the deletion's account was switched away", async () => {
    const { sent, service } = server();
    const alert = jest.spyOn(Alert, "alert").mockImplementation(() => undefined);
    service.deleteCountdown = async (request: unknown) => {
      sent.push({ method: "deleteCountdown", request });
      signIn("another-account");
      return {};
    };
    await show(<CountdownScreen countdownId="cd-1" />);
    await act(async () => fireEvent.press(await screen.findByTestId("countdown-delete")));
    const buttons = alert.mock.calls.at(-1)?.[2] as { style?: string; onPress?(): void }[];
    await act(() => buttons.find((button) => button.style === "destructive")?.onPress?.());
    expect(sent).toHaveLength(1);
    expect(router.back).not.toHaveBeenCalled();
  });
});

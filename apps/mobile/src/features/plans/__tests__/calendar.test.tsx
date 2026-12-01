import { QueryClientProvider } from "@tanstack/react-query";
import { act, fireEvent, render, screen } from "@testing-library/react-native";
import { create, fromDate, plans } from "@tokuly/api";
import { router } from "expo-router";
import type { ReactNode } from "react";
import { SafeAreaProvider } from "react-native-safe-area-context";
import { useSessionStore } from "#/features/session/store";
import { api } from "#/lib/api";
import { testQueryClient } from "#/testing/query";
import { CalendarScreen } from "../calendar/calendar-screen";
import { PlanNewScreen } from "../plan-new-screen";

jest.mock("#/lib/api", () => ({ api: jest.fn(), apiWith: jest.fn(), authClient: jest.fn() }));
jest.mock("expo-router", () => ({
  router: { push: jest.fn(), replace: jest.fn(), back: jest.fn(), canGoBack: jest.fn(() => true) },
  Stack: {
    Screen: ({ options }: { options?: { headerRight?: () => import("react").ReactNode } }) =>
      options?.headerRight?.() ?? null,
  },
}));
jest.mock("@react-native-community/datetimepicker", () =>
  require("../../../components/datetimepicker.mock"),
);

const ME = { id: "me", handle: "me", displayName: "わたし" };
const AOI = { id: "aoi", handle: "aoi", displayName: "あおい" };

/** December: karaoke on the 5th at 18:00 (Tokyo), and on the 24th a countdown and Aoi's birthday. */
const ENTRIES = [
  create(plans.CalendarEntrySchema, {
    kind: plans.CalendarEntryKind.PLAN,
    date: "2026-12-05",
    startAt: fromDate(new Date("2026-12-05T09:00:00Z")),
    title: "カラオケ",
    emoji: "🎤",
    refId: "p1",
    path: "/plans/p1",
    rsvp: plans.Rsvp.GOING,
  }),
  create(plans.CalendarEntrySchema, {
    kind: plans.CalendarEntryKind.COUNTDOWN,
    date: "2026-12-24",
    title: "文化祭",
    refId: "cd-1",
    path: "/plans/countdowns/cd-1",
  }),
  create(plans.CalendarEntrySchema, {
    kind: plans.CalendarEntryKind.BIRTHDAY,
    date: "2026-12-24",
    label: { ja: "あおいの誕生日", en: "Aoi's birthday" },
    user: AOI,
    path: "/u/aoi",
  }),
];

function server() {
  const sent: { method: string; request: unknown }[] = [];
  const service = {
    getCalendar: async (request: unknown) => {
      sent.push({ method: "getCalendar", request });
      return { entries: ENTRIES };
    },
    listFriends: async () => ({ friends: [] }),
    createCountdown: async (request: unknown) => {
      sent.push({ method: "createCountdown", request });
      return { countdown: { id: "cd-9" } };
    },
    createPlan: async (request: unknown) => {
      sent.push({ method: "createPlan", request });
      return { plan: create(plans.PlanSchema, { id: "p9" }) };
    },
  };
  jest.mocked(api).mockReturnValue({ service: () => service } as never);
  useSessionStore.setState({
    state: { status: "signedIn", sessionId: "s1", me: { user: ME, timeZone: "Asia/Tokyo" } },
  } as never);
  return sent;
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
  // December 1st, 12:00 in Tokyo.
  jest.useFakeTimers({ now: new Date("2026-12-01T03:00:00Z"), advanceTimers: true });
});
afterEach(() => jest.useRealTimers());

describe("the calendar", () => {
  it("asks for the month on the account's clock, and spells out a tapped day", async () => {
    const sent = server();
    await show(<CalendarScreen />);
    expect(await screen.findByText("この日はまだ何もないよ")).toBeOnTheScreen();
    expect(sent[0]).toEqual({
      method: "getCalendar",
      request: { month: "2026-12", timeZone: "Asia/Tokyo" },
    });

    await act(() => fireEvent.press(screen.getByTestId("calendar-month.day_2026-12-24")));
    const items = screen.getAllByTestId("calendar-entry");
    expect(items).toHaveLength(2);
    expect(items[0]).toHaveTextContent(/文化祭.*カウントダウン.*終日/);
    expect(items[1]).toHaveTextContent(/あおいの誕生日.*誕生日.*終日/);

    await act(() => fireEvent.press(screen.getByTestId("calendar-month.day_2026-12-05")));
    expect(screen.getByTestId("calendar-today")).toBeOnTheScreen();
    expect(screen.getByTestId("calendar-entry")).toHaveTextContent(/カラオケ.*予定.*18:00/);
    await act(() => fireEvent.press(screen.getByTestId("calendar-entry")));
    expect(router.push).toHaveBeenCalledWith("/plans/p1");
  });

  it("starts a plan or a countdown on the tapped day", async () => {
    const sent = server();
    await show(<CalendarScreen />);
    await act(async () =>
      fireEvent.press(await screen.findByTestId("calendar-month.day_2026-12-24")),
    );
    await act(() => fireEvent.press(screen.getByTestId("calendar-plan-on-day")));
    expect(router.push).toHaveBeenCalledWith("/plans/new?day=2026-12-24");

    await act(() => fireEvent.press(screen.getByTestId("calendar-countdown-on-day")));
    await act(() => fireEvent.changeText(screen.getByTestId("countdown-title"), "クリスマス"));
    await act(() => fireEvent.press(screen.getByTestId("countdown-save")));
    // Sent, the month is read again: the countdown is on it now.
    expect(sent).toContainEqual({
      method: "createCountdown",
      request: expect.objectContaining({ title: "クリスマス", date: "2026-12-24" }),
    });
  });

  it("a plan from the calendar starts on its day", async () => {
    const sent = server();
    await show(<PlanNewScreen day="2026-12-24" />);
    await act(() => fireEvent.changeText(screen.getByTestId("plan-form-title"), "クリスマス会"));
    await act(() => fireEvent.press(screen.getByTestId("plan-create")));
    expect(sent.at(-1)).toEqual({
      method: "createPlan",
      request: expect.objectContaining({
        time: expect.objectContaining({ start: { case: "startDate", value: "2026-12-24" } }),
      }),
    });
  });
});

import { QueryClientProvider } from "@tanstack/react-query";
import { act, fireEvent, render, screen, waitFor } from "@testing-library/react-native";
import { create, plans } from "@tokuly/api";
import { router } from "expo-router";
import type { ReactNode } from "react";
import { Alert } from "react-native";
import { SafeAreaProvider } from "react-native-safe-area-context";
import { useSessionStore } from "#/features/session/store";
import { api } from "#/lib/api";
import { testQueryClient } from "#/testing/query";
import { AnniversaryScreen } from "../anniversaries/anniversary-screen";
import { BirthdaysSection, CountersSection } from "../anniversaries/counters";

jest.mock("#/lib/api", () => ({ api: jest.fn(), apiWith: jest.fn(), authClient: jest.fn() }));
jest.mock("expo-router", () => ({
  router: { push: jest.fn(), replace: jest.fn(), back: jest.fn(), canGoBack: jest.fn(() => true) },
  Stack: { Screen: () => null },
}));
jest.mock("@react-native-community/datetimepicker", () =>
  require("../../../components/datetimepicker.mock"),
);

const ME = { id: "me", handle: "me", displayName: "わたし" };
const YUI = { id: "yui", handle: "yui", displayName: "ゆい" };
const AOI = { id: "aoi", handle: "aoi", displayName: "あおい" };

const FRIENDSHIP = create(plans.AnniversarySchema, {
  id: "an-1",
  kind: plans.AnniversaryKind.FRIENDSHIP,
  status: plans.AnniversaryStatus.ACTIVE,
  partner: YUI,
  startDate: "2026-04-08",
  days: 237,
  upcoming: [
    {
      kind: plans.MilestoneKind.DAYS,
      number: 300,
      date: "2027-02-02",
      daysLeft: 63,
      label: { ja: "300日記念日", en: "300 days" },
    },
  ],
});
const INVITATION = create(plans.AnniversarySchema, {
  id: "an-2",
  kind: plans.AnniversaryKind.COUPLE,
  status: plans.AnniversaryStatus.PENDING,
  partner: AOI,
  startDate: "2026-11-01",
});

function signIn(sessionId = "s1") {
  useSessionStore.setState({
    state: { status: "signedIn", sessionId, me: { user: ME, timeZone: "Asia/Tokyo" } },
  } as never);
}

function server() {
  const sent: { method: string; request: unknown }[] = [];
  // The counter as the server has it now.
  let friendship = FRIENDSHIP;
  const write =
    (method: string, answer: () => object = () => ({ anniversary: FRIENDSHIP })) =>
    async (request: unknown) => {
      sent.push({ method, request });
      return answer();
    };
  const service = {
    listAnniversaries: async () => ({ anniversaries: [friendship, INVITATION] }),
    listBirthdays: async () => ({
      birthdays: [{ user: AOI, month: 12, day: 1, nextDate: "2026-12-01", daysLeft: 0 }],
    }),
    getPlansSettings: async () => ({ settings: { shareBirthday: false } }),
    listFriends: async () => ({ friends: [{ user: YUI }, { user: AOI }] }),
    startFriendshipCounter: write("startFriendshipCounter"),
    inviteCouple: write("inviteCouple"),
    respondCoupleInvite: write("respondCoupleInvite", () => ({ anniversary: INVITATION })),
    updateAnniversary: write("updateAnniversary", () => {
      friendship = { ...FRIENDSHIP, countStartDay: true, days: 238 };
      return { anniversary: friendship };
    }),
    endAnniversary: write("endAnniversary", () => ({})),
    updatePlansSettings: write("updatePlansSettings", () => ({
      settings: { shareBirthday: true },
    })),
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

const confirmLast = async (alert: jest.SpyInstance) => {
  const buttons = alert.mock.calls.at(-1)?.[2] as { style?: string; onPress?(): void }[];
  await act(() => buttons.find((button) => button.style === "destructive")?.onPress?.());
};

beforeEach(() => {
  jest.clearAllMocks();
  jest.useFakeTimers({ now: new Date("2026-12-01T03:00:00Z"), advanceTimers: true });
});
afterEach(() => jest.useRealTimers());

describe("day counters and birthdays", () => {
  it("lists a counter with its count and next milestone, and an invitation waiting", async () => {
    server();
    await show(<CountersSection />);
    expect(await screen.findByTestId("anniversary-card-an-1")).toHaveTextContent(
      /ゆいと.*ともだち記念日.*300日記念日.*237.*日/,
    );
    expect(screen.getByTestId("anniversary-card-an-2")).toHaveTextContent(/おさそいが来てるよ！/);
  });

  it("starts a counter with one friend", async () => {
    const { sent } = server();
    await show(<CountersSection />);
    await act(async () => fireEvent.press(await screen.findByTestId("counters-new")));
    await act(() => fireEvent.press(screen.getByTestId("counter-friend")));
    await act(async () => fireEvent.press(await screen.findByTestId("counter-friend-picker-yui")));
    await act(() => fireEvent.press(screen.getByTestId("counter-friend-picker-aoi")));
    await act(() => fireEvent.press(screen.getByTestId("counter-friend-picker-confirm")));
    await act(() => fireEvent.press(screen.getByTestId("counter-start")));
    expect(sent).toEqual([
      { method: "startFriendshipCounter", request: { userId: "aoi", startDate: "" } },
    ]);
  });

  it("accepts a couple invitation", async () => {
    const { sent } = server();
    await show(<AnniversaryScreen anniversaryId="an-2" />);
    await act(async () => fireEvent.press(await screen.findByTestId("anniversary-accept")));
    expect(sent).toEqual([
      { method: "respondCoupleInvite", request: { anniversaryId: "an-2", accept: true } },
    ]);
  });

  it("changes how a counter counts, and ends it after asking", async () => {
    const { sent } = server();
    const alert = jest.spyOn(Alert, "alert").mockImplementation(() => undefined);
    await show(<AnniversaryScreen anniversaryId="an-1" />);
    expect(await screen.findByTestId("anniversary-days")).toHaveTextContent("237");
    await act(() => fireEvent.press(screen.getByTestId("anniversary-count-nth")));
    expect(sent[0]).toEqual({
      method: "updateAnniversary",
      request: { anniversaryId: "an-1", countStartDay: true },
    });
    await waitFor(() => expect(screen.getByTestId("anniversary-days")).toHaveTextContent("238"));

    await act(() => fireEvent.press(screen.getByTestId("anniversary-end")));
    await confirmLast(alert);
    expect(sent.at(-1)).toEqual({ method: "endAnniversary", request: { anniversaryId: "an-1" } });
    expect(router.back).toHaveBeenCalled();
  });

  it("shows whose birthday is today, and shares mine", async () => {
    const { sent } = server();
    await show(<BirthdaysSection />);
    expect(await screen.findByTestId("birthday-aoi")).toHaveTextContent(/あおい.*今日！/);
    await act(() => fireEvent(screen.getByTestId("birthday-share"), "valueChange", true));
    expect(sent).toEqual([{ method: "updatePlansSettings", request: { shareBirthday: true } }]);
  });

  it("leaves the screen alone when ending was overtaken by an account switch", async () => {
    const { sent, service } = server();
    const alert = jest.spyOn(Alert, "alert").mockImplementation(() => undefined);
    service.endAnniversary = async (request: unknown) => {
      sent.push({ method: "endAnniversary", request });
      signIn("another-account");
      return {};
    };
    await show(<AnniversaryScreen anniversaryId="an-1" />);
    await act(async () => fireEvent.press(await screen.findByTestId("anniversary-end")));
    await confirmLast(alert);
    expect(sent).toHaveLength(1);
    expect(router.back).not.toHaveBeenCalled();
  });
});

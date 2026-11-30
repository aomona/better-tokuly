import { DateTimePickerAndroid } from "@react-native-community/datetimepicker";
import { QueryClientProvider } from "@tanstack/react-query";
import { act, fireEvent, render, screen, waitFor } from "@testing-library/react-native";
import { create, fromDate, plans } from "@tokuly/api";
import { addDays, combine, planStartRange, todayYmd } from "@tokuly/core/plans";
import { router } from "expo-router";
import type { ReactNode } from "react";
import { Alert, Linking, Platform } from "react-native";
import { SafeAreaProvider } from "react-native-safe-area-context";
import { useSessionStore } from "#/features/session/store";
import { api } from "#/lib/api";
import { testQueryClient } from "#/testing/query";
import { PlanNewScreen } from "../plan-new-screen";
import { PlanScreen } from "../plan-screen";

jest.mock("#/lib/api", () => ({ api: jest.fn(), apiWith: jest.fn(), authClient: jest.fn() }));
jest.mock("expo-router", () => ({
  router: { push: jest.fn(), replace: jest.fn(), back: jest.fn(), canGoBack: jest.fn(() => true) },
  Stack: {
    Screen: ({ options }: { options?: { headerRight?: () => ReactNode } }) =>
      options?.headerRight?.() ?? null,
  },
}));
jest.mock("@react-native-community/datetimepicker", () => {
  return require("../../../components/datetimepicker.mock");
});
// The map is the device's.
jest.mock("@maplibre/maplibre-react-native", () => {
  const { View } = require("react-native");
  const Stub = ({ children }: { children?: ReactNode }) =>
    require("react").createElement(View, null, children);
  return { Map: Stub, Camera: () => null, Marker: Stub };
});

const ME = { id: "me", handle: "me", displayName: "わたし" };
const YUI = { id: "yui", handle: "yui", displayName: "ゆい" };
const AOI = { id: "aoi", handle: "aoi", displayName: "あおい" };

const PLAN = create(plans.PlanSchema, {
  id: "p1",
  title: "放課後カラオケ",
  emoji: "🎤",
  status: plans.PlanStatus.ACTIVE,
  // 18:00 on Christmas Eve in Tokyo.
  time: {
    start: { case: "startAt", value: fromDate(new Date("2026-12-24T09:00:00Z")) },
    timeZone: "Asia/Tokyo",
  },
  place: { name: "駅前カラオケ", address: "渋谷1-2-3", location: { lat: 35.66, lng: 139.7 } },
  remindDayBefore: true,
  remindMinutesBefore: 60,
  myRole: plans.PlanRole.GUEST,
  myRsvp: plans.Rsvp.INVITED,
  guestsCanInvite: true,
  counts: { going: 1, invited: 1 },
  participants: [
    { user: YUI, role: plans.PlanRole.HOST, rsvp: plans.Rsvp.GOING, comment: "たのしみ！" },
    { user: ME, role: plans.PlanRole.GUEST, rsvp: plans.Rsvp.INVITED },
  ],
});

/** The API of the account in use: the plan, the friends, and every request it was sent. */
function signIn() {
  const sent: { method: string; request: unknown }[] = [];
  const service = {
    getPlan: async () => ({ plan: PLAN }),
    listFriends: async () => ({ friends: [{ user: YUI }, { user: AOI }] }),
    respondToPlan: async (request: { rsvp: plans.Rsvp }) => {
      sent.push({ method: "respondToPlan", request });
      return { plan: { ...PLAN, myRsvp: request.rsvp }, rsvp: request.rsvp };
    },
    leavePlan: async (request: { planId: string }) => {
      sent.push({ method: "leavePlan", request });
      return { plan: PLAN };
    },
    inviteToPlan: async (request: { planId: string; userIds: string[] }) => {
      sent.push({ method: "inviteToPlan", request });
      return { plan: PLAN, invitedCount: request.userIds.length };
    },
    createPlan: async (request: unknown) => {
      sent.push({ method: "createPlan", request });
      return { plan: create(plans.PlanSchema, { id: "p2", title: "new" }) };
    },
  };
  jest.mocked(api).mockReturnValue({ service: () => service } as never);
  useSessionStore.setState({
    state: {
      status: "signedIn",
      sessionId: "s1",
      me: { user: ME, timeZone: "Asia/Tokyo" },
    } as never,
  });
  return { sent, service };
}

beforeEach(() => {
  jest.clearAllMocks();
  jest.mocked(router.canGoBack).mockReturnValue(true);
});

async function show(children: ReactNode) {
  await render(
    <SafeAreaProvider
      initialMetrics={{
        frame: { x: 0, y: 0, width: 320, height: 640 },
        insets: { top: 0, left: 0, right: 0, bottom: 0 },
      }}
    >
      <QueryClientProvider client={testQueryClient()}>{children}</QueryClientProvider>
    </SafeAreaProvider>,
  );
}

async function withPlatform<T>(os: string, action: () => Promise<T>) {
  const original = Object.getOwnPropertyDescriptor(Platform, "OS");
  Object.defineProperty(Platform, "OS", { configurable: true, value: os });
  try {
    return await action();
  } finally {
    if (original) Object.defineProperty(Platform, "OS", original);
  }
}

async function chooseDay(day: string) {
  const picker = screen.getByTestId("plan-date-picker");
  const selected = combine(day, "12:00", "Asia/Tokyo");
  if (!selected) throw new Error(`Invalid plan day: ${day}`);
  await act(() => picker.props.onValueChange({}, selected));
  await act(() => fireEvent.press(screen.getByTestId("plan-picker-confirm")));
}

async function chooseTime(day: string, time: string) {
  const picker = screen.getByTestId("plan-time-picker");
  const selected = combine(day, time, "Asia/Tokyo");
  if (!selected) throw new Error(`Invalid plan time: ${day} ${time}`);
  await act(() => picker.props.onValueChange({}, selected));
  await act(() => fireEvent.press(screen.getByTestId("plan-picker-confirm")));
}

describe("PlanScreen", () => {
  it("shows when and where on the account's clock, and sends the answer as the account", async () => {
    const { sent } = signIn();
    await show(<PlanScreen planId="p1" />);
    expect(await screen.findByTestId("plan-time")).toHaveTextContent("12月24日(木) 18:00〜");
    expect(screen.getByTestId("plan-reminders")).toHaveTextContent(
      "前の日にお知らせ · 60分前にお知らせ",
    );
    expect(screen.getByText("「たのしみ！」")).toBeOnTheScreen();
    expect(screen.getByText("行く？ 返事してね！")).toBeOnTheScreen();

    await act(() => fireEvent.press(screen.getByTestId("plan-rsvp-going")));
    expect(sent).toEqual([
      {
        method: "respondToPlan",
        request: { planId: "p1", rsvp: plans.Rsvp.GOING, comment: "" },
      },
    ]);
    expect(await screen.findByText("あなたの返事")).toBeOnTheScreen();
  });

  it("opens the place in the map app", async () => {
    signIn();
    const openURL = jest.spyOn(Linking, "openURL").mockResolvedValue(undefined);
    await show(<PlanScreen planId="p1" />);
    await act(async () => fireEvent.press(await screen.findByTestId("plan-place")));
    expect(openURL).toHaveBeenCalledWith(
      expect.stringMatching(/^(geo:35\.66,139\.7\?q=|maps:\?ll=35\.66,139\.7&q=)/),
    );
  });

  it("returns to the plans list after leaving a plan opened without navigation history", async () => {
    const { sent } = signIn();
    jest.mocked(router.canGoBack).mockReturnValue(false);
    jest.spyOn(Alert, "alert").mockImplementation((_title, _message, buttons) => {
      buttons?.find((button) => button.style === "destructive")?.onPress?.();
    });

    await show(<PlanScreen planId="p1" />);
    await act(async () => fireEvent.press(await screen.findByTestId("plan-menu")));
    await act(() => fireEvent.press(screen.getByTestId("sheet-leave")));

    expect(await screen.findByTestId("plan-screen")).toBeOnTheScreen();
    await waitFor(() => expect(router.replace).toHaveBeenCalledWith("/plans"));
    expect(router.back).not.toHaveBeenCalled();
    expect(sent).toContainEqual({ method: "leavePlan", request: { planId: "p1" } });
  });

  it("keeps the selected friends in the picker when an invitation fails", async () => {
    signIn();
    const service = jest.mocked(api)().service(plans.PlanService) as unknown as {
      inviteToPlan(request: unknown): Promise<never>;
    };
    service.inviteToPlan = async () => {
      throw new Error("network failed");
    };
    jest.spyOn(Alert, "alert").mockImplementation(() => undefined);

    await show(<PlanScreen planId="p1" />);
    await act(async () => fireEvent.press(await screen.findByTestId("plan-invite")));
    await act(async () => fireEvent.press(await screen.findByTestId("plan-friend-aoi")));
    await act(() => fireEvent.press(screen.getByTestId("plan-friend-confirm")));

    await waitFor(() => expect(Alert.alert).toHaveBeenCalled());
    expect(screen.getByTestId("plan-friend-aoi").props.accessibilityState).toMatchObject({
      checked: true,
    });
  });
});

describe("PlanNewScreen", () => {
  it("starts with the friend it was opened for and creates the plan on the account's clock", async () => {
    const { sent } = signIn();
    await show(<PlanNewScreen inviteId="yui" />);
    expect(await screen.findByText("ゆい")).toBeOnTheScreen();

    // Nothing is sent before the plan has a name.
    await act(() => fireEvent.press(screen.getByTestId("plan-create")));
    expect(screen.getByText("なにをするか書いてね")).toBeOnTheScreen();
    expect(sent).toEqual([]);

    await act(() => fireEvent.changeText(screen.getByTestId("plan-form-title"), "映画"));
    await act(() => fireEvent.press(screen.getByTestId("plan-when-time")));
    const day = addDays(todayYmd("Asia/Tokyo"), 1);
    await act(() => fireEvent.press(screen.getByTestId("plan-form-date")));
    await chooseDay(day);
    await act(() => fireEvent.press(screen.getByTestId("plan-form-time")));
    await chooseTime(day, "19:30");
    await act(() => fireEvent.press(screen.getByTestId("plan-create")));

    expect(sent).toHaveLength(1);
    const request = sent[0]?.request as plans.CreatePlanRequest;
    expect(request.title).toBe("映画");
    expect(request.inviteeIds).toEqual(["yui"]);
    expect(request.time?.timeZone).toBe("Asia/Tokyo");
    // 19:30 in Tokyo is 10:30 UTC.
    const start = request.time?.start;
    expect(
      start?.case === "startAt" && new Date(Number(start.value.seconds) * 1000).toISOString(),
    ).toMatch(/T10:30:00\.000Z$/);
    expect(router.replace).toHaveBeenCalledWith("/plans/p2");
  });

  it("finds the friend from their profile among many friends", async () => {
    signIn();
    const service = jest.mocked(api)().service(plans.PlanService) as unknown as Record<
      string,
      unknown
    >;
    // Only the first hundred friends come without a search; ゆい is not among them.
    service.listFriends = async ({ query }: { query: string }) => ({
      friends: query === "yui" ? [{ user: YUI }] : [],
    });
    await show(<PlanNewScreen inviteId="yui" inviteHandle="yui" />);
    expect(await screen.findByText("ゆい")).toBeOnTheScreen();
  });

  it("ends a night out after midnight on the next day", async () => {
    const { sent } = signIn();
    await show(<PlanNewScreen />);
    await act(() => fireEvent.changeText(screen.getByTestId("plan-form-title"), "カウントダウン"));
    await act(() => fireEvent.press(screen.getByTestId("plan-when-time")));
    const day = addDays(todayYmd("Asia/Tokyo"), 1);
    await act(() => fireEvent.press(screen.getByTestId("plan-form-date")));
    await chooseDay(day);
    await act(() => fireEvent.press(screen.getByTestId("plan-form-time")));
    await chooseTime(day, "22:00");
    await act(() => fireEvent(screen.getByTestId("plan-form-has-end"), "valueChange", true));
    await act(() => fireEvent.press(screen.getByTestId("plan-form-end-time")));
    await chooseTime(day, "01:30");
    await act(() => fireEvent.press(screen.getByTestId("plan-create")));

    const time = (sent[0]?.request as plans.CreatePlanRequest | undefined)?.time;
    const at = (part: plans.PlanTime["start"] | plans.PlanTime["end"] | undefined) =>
      part?.case === "startAt" || part?.case === "endAt" ? Number(part.value.seconds) : 0;
    expect(at(time?.end) - at(time?.start)).toBe(3.5 * 3600);
  });

  it("passes the account's day bounds and timezone to the native picker", async () => {
    signIn();
    const zone = "Asia/Tokyo";
    const today = todayYmd(zone);
    const { min, max } = planStartRange(today);
    const day = addDays(today, 1);

    await show(<PlanNewScreen />);
    await act(() => fireEvent.press(screen.getByTestId("plan-when-date")));
    await act(() => fireEvent.press(screen.getByTestId("plan-form-date")));
    const startPicker = screen.getByTestId("plan-date-picker");
    expect(JSON.parse(startPicker.props.accessibilityLabel)).toEqual({
      timeZoneName: zone,
      minimumDate: combine(min, "00:00", zone)?.toISOString(),
      maximumDate: combine(max, "23:59", zone)?.toISOString(),
      minuteInterval: 5,
    });
    await chooseDay(day);

    await act(() => fireEvent(screen.getByTestId("plan-form-has-end"), "valueChange", true));
    await act(() => fireEvent.press(screen.getByTestId("plan-form-end-date")));
    const endPicker = screen.getByTestId("plan-date-picker");
    expect(JSON.parse(endPicker.props.accessibilityLabel)).toEqual({
      timeZoneName: zone,
      minimumDate: combine(day, "00:00", zone)?.toISOString(),
      maximumDate: combine(addDays(day, 31), "23:59", zone)?.toISOString(),
      minuteInterval: 5,
    });
  });

  it("opens Android's native date dialog with the same account-calendar bounds", async () => {
    const zone = "Asia/Tokyo";
    const today = todayYmd(zone);
    const { min, max } = planStartRange(today);
    jest.mocked(DateTimePickerAndroid.open).mockClear();

    await withPlatform("android", async () => {
      signIn();
      await show(<PlanNewScreen />);
      await act(() => fireEvent.press(screen.getByTestId("plan-when-date")));
      await act(() => fireEvent.press(screen.getByTestId("plan-form-date")));
      await waitFor(() => expect(DateTimePickerAndroid.open).toHaveBeenCalledTimes(1));

      const options = jest.mocked(DateTimePickerAndroid.open).mock.calls[0]?.[0];
      expect(options).toMatchObject({
        mode: "date",
        timeZoneName: zone,
        minimumDate: combine(min, "00:00", zone),
        maximumDate: combine(max, "23:59", zone),
        testID: "plan-date-picker",
      });
    });
  });

  it("confirms the iOS picker's displayed day even when it is not changed", async () => {
    const { sent } = signIn();
    const today = todayYmd("Asia/Tokyo");

    await withPlatform("ios", async () => {
      await show(<PlanNewScreen />);
      await act(() => fireEvent.changeText(screen.getByTestId("plan-form-title"), "きょうの予定"));
      await act(() => fireEvent.press(screen.getByTestId("plan-when-date")));
      await act(() => fireEvent.press(screen.getByTestId("plan-form-date")));
      await act(() => fireEvent.press(screen.getByTestId("plan-picker-confirm")));
      await act(() => fireEvent.press(screen.getByTestId("plan-create")));

      await waitFor(() => expect(sent).toHaveLength(1));
      const request = sent[0]?.request as plans.CreatePlanRequest;
      expect(request.time?.start).toEqual({ case: "startDate", value: today });
    });
  });

  it("uses Android time mode and handles selected and dismissed dialogs", async () => {
    const zone = "Asia/Tokyo";
    const day = addDays(todayYmd(zone), 1);
    const { sent } = signIn();
    jest.mocked(DateTimePickerAndroid.open).mockClear();

    await withPlatform("android", async () => {
      await show(<PlanNewScreen />);
      await act(() => fireEvent.changeText(screen.getByTestId("plan-form-title"), "あしたの予定"));
      await act(() => fireEvent.press(screen.getByTestId("plan-when-time")));
      await act(() => fireEvent.press(screen.getByTestId("plan-form-date")));
      await waitFor(() => expect(DateTimePickerAndroid.open).toHaveBeenCalledTimes(1));

      const dateOptions = jest.mocked(DateTimePickerAndroid.open).mock.calls[0]?.[0];
      const pickedDay = combine(day, "12:00", zone);
      if (!dateOptions || !pickedDay) throw new Error("The Android day picker did not open");
      await act(() => dateOptions.onValueChange?.({} as never, pickedDay));

      await act(() => fireEvent.press(screen.getByTestId("plan-form-time")));
      await waitFor(() => expect(DateTimePickerAndroid.open).toHaveBeenCalledTimes(2));
      const dismissedTime = jest.mocked(DateTimePickerAndroid.open).mock.calls[1]?.[0];
      expect(dismissedTime).toMatchObject({ mode: "time", timeZoneName: zone, minuteInterval: 5 });
      await act(() => dismissedTime?.onDismiss?.());

      await act(() => fireEvent.press(screen.getByTestId("plan-form-time")));
      await waitFor(() => expect(DateTimePickerAndroid.open).toHaveBeenCalledTimes(3));
      const timeOptions = jest.mocked(DateTimePickerAndroid.open).mock.calls[2]?.[0];
      const pickedTime = combine(day, "19:30", zone);
      if (!timeOptions || !pickedTime) throw new Error("The Android time picker did not reopen");
      expect(timeOptions).toMatchObject({ mode: "time", timeZoneName: zone, minuteInterval: 5 });
      await act(() => timeOptions.onValueChange?.({} as never, pickedTime));
      await act(() => fireEvent.press(screen.getByTestId("plan-create")));

      await waitFor(() => expect(sent).toHaveLength(1));
      const request = sent[0]?.request as plans.CreatePlanRequest;
      const start = request.time?.start;
      expect(start?.case).toBe("startAt");
      if (start?.case === "startAt") {
        expect(new Date(Number(start.value.seconds) * 1000).toISOString()).toBe(
          pickedTime.toISOString(),
        );
      }
      expect(request.time?.timeZone).toBe(zone);
    });
  });
});

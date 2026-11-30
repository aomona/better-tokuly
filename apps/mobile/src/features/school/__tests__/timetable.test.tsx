import { QueryClientProvider } from "@tanstack/react-query";
import { fireEvent, render, screen, waitFor } from "@testing-library/react-native";
import { Code, ConnectError, create, fromDate, school } from "@tokuly/api";
import { weekdayOf } from "@tokuly/core/school";
import { router } from "expo-router";
import type { ReactNode } from "react";
import { Alert } from "react-native";
import { SafeAreaProvider } from "react-native-safe-area-context";
import { currentAccount, isActive } from "#/features/session/account";
import { api } from "#/lib/api";
import { testQueryClient } from "#/testing/query";
import { ChangeSheet } from "../change-sheet";
import { FriendScreen } from "../friend-screen";
import { FriendsScreen } from "../friends-screen";
import { TermScreen } from "../term-screen";
import { TimetableScreen } from "../timetable-screen";

jest.mock("#/lib/api", () => ({ api: jest.fn(), apiWith: jest.fn(), authClient: jest.fn() }));
jest.mock("#/features/session/account", () => ({ currentAccount: jest.fn(), isActive: jest.fn() }));
jest.mock("#/features/session/store", () => ({ useMe: () => ({ timeZone: "Asia/Tokyo" }) }));
let mockParams: Record<string, string> = {};
jest.mock("expo-router", () => ({
  router: { push: jest.fn(), back: jest.fn() },
  useLocalSearchParams: () => mockParams,
}));

const math = create(school.SubjectSchema, { id: "s1", name: "数学", color: "#4fc3ff" });
const english = create(school.SubjectSchema, { id: "s2", name: "英語", color: "#ffd23f" });
const term = create(school.TermSchema, {
  id: "t1",
  name: "2026年度 後期",
  startDate: "2026-10-01",
  endDate: "2027-03-31",
  current: true,
  layout: {
    weekdays: [1, 2, 3, 4, 5, 6, 7],
    periods: [
      { number: 1, startMinute: 520, endMinute: 570 },
      { number: 2, startMinute: 580, endMinute: 630 },
    ],
  },
});
const monday = school.Weekday.MONDAY;
const aoi = create(school.FriendTimetableSchema, {
  user: { id: "u-aoi", handle: "aoi", displayName: "あおい" },
  term,
  now: {
    current: {
      period: 2,
      subject: english,
      endMinute: 630,
      endsAt: fromDate(new Date(Date.now() + 600_000)),
    },
  },
});

/** The timetable services of one account; every write is listed. */
function timetableOf({
  terms = [term],
  entries = [] as school.TimetableEntry[],
  friendShares = true,
  failing = [] as string[],
} = {}) {
  // Each read named in `failing` fails once (the network), then answers.
  const failOnce = (name: string) => {
    const at = failing.indexOf(name);
    if (at < 0) return;
    failing.splice(at, 1);
    throw new ConnectError("offline", Code.Unavailable);
  };
  const written: { name: string; request: Record<string, unknown> }[] = [];
  const write =
    (name: string, answer: unknown = {}) =>
    (request: Record<string, unknown>) => {
      written.push({ name, request });
      return Promise.resolve(answer);
    };
  const client = {
    service: () => ({
      listTerms: async () => ({ terms }),
      getTerm: async () => ({ term, entries }),
      listSubjects: async () => ({ subjects: [math, english] }),
      listLayoutPresets: async () => ({
        presets: [
          {
            preset: school.LayoutPreset.HIGH_SCHOOL_6,
            name: { ja: "高校（6限）", en: "High school" },
            layout: { periods: [{ number: 1, startMinute: 520, endMinute: 570 }] },
          },
        ],
      }),
      putTimetableEntries: write("put", {
        entries: [{ id: "e9", termId: "t1", weekday: monday, period: 2, subject: math }],
        replacedEntryIds: [],
      }),
      deleteTimetableEntries: write("delete"),
      createTerm: write("createTerm", { term }),
      createTimetableChange: write("change", { change: {} }),
      deleteTimetableChange: write("undo"),
      listFriendTimetables: async () => {
        failOnce("friends");
        return { timetables: [aoi] };
      },
      getFriendTimetable: async () => {
        if (!friendShares)
          throw new ConnectError("", Code.PermissionDenied, {
            "x-tokuly-error": "TIMETABLE_NOT_SHARED",
          });
        return { term, entries, otherTerms: [] };
      },
      getDay: async () => {
        failOnce("day");
        return { day: create(school.TimetableDaySchema, { date: "2026-11-30" }) };
      },
      copyFriendTimetable: write("copy", { copiedEntryCount: 12, skippedEntryCount: 0 }),
    }),
  };
  jest.mocked(api).mockReturnValue(client as never);
  jest
    .mocked(currentAccount)
    .mockReturnValue({ sessionId: "s", userId: "me", api: client as never });
  jest.mocked(isActive).mockReturnValue(true);
  return written;
}

function show(children: ReactNode) {
  return render(
    <SafeAreaProvider
      initialMetrics={{
        frame: { x: 0, y: 0, width: 390, height: 800 },
        insets: { top: 0, left: 0, right: 0, bottom: 0 },
      }}
    >
      {/* A failed read shows at once: the app's own rule would ask once more first. */}
      <QueryClientProvider
        client={testQueryClient({ defaultOptions: { queries: { retry: false } } })}
      >
        {children}
      </QueryClientProvider>
    </SafeAreaProvider>,
  );
}

/** A cell's test ID: today's column is named for what it is. */
function cell(weekday: school.Weekday, period: number) {
  const today = weekdayOf(new Date().toLocaleDateString("sv-SE", { timeZone: "Asia/Tokyo" }));
  return weekday === today ? `timetable-today-${period}` : `timetable-cell-${weekday}-${period}`;
}

afterEach(() => {
  jest.clearAllMocks();
  mockParams = {};
});

describe("the timetable", () => {
  it("starts with a term when there is none", async () => {
    timetableOf({ terms: [] });
    await show(<TimetableScreen />);
    await fireEvent.press(await screen.findByTestId("timetable-create-term"));
    expect(router.push).toHaveBeenCalledWith("/school/term");
  });

  it("paints the chosen subject into the tapped slots, and erases with a second tap", async () => {
    const saved = create(school.TimetableEntrySchema, {
      id: "e1",
      termId: "t1",
      weekday: monday,
      period: 1,
      weekPattern: school.WeekPattern.EVERY,
      subject: math,
    });
    const written = timetableOf({ entries: [saved] });
    await show(<TimetableScreen />);
    expect(await screen.findByLabelText(/1限 数学/)).toBeTruthy();

    await fireEvent.press(screen.getByTestId("timetable-edit"));
    // The first subject is the brush until another is chosen.
    await fireEvent.press(screen.getByTestId(cell(monday, 2)));
    await waitFor(() => expect(written.map((entry) => entry.name)).toEqual(["put"]));
    expect(written[0]?.request).toEqual({
      termId: "t1",
      entries: [
        { weekday: monday, period: 2, weekPattern: school.WeekPattern.EVERY, subjectId: "s1" },
      ],
    });

    // The same class tapped again leaves the slot.
    await fireEvent.press(screen.getByTestId(cell(monday, 1)));
    await waitFor(() => expect(written.at(-1)?.name).toBe("delete"));
    expect(written.at(-1)?.request).toEqual({ termId: "t1", entryIds: ["e1"] });

    // Another brush puts its subject in.
    await fireEvent.press(screen.getByTestId("timetable-brush-英語"));
    await fireEvent.press(screen.getByTestId(cell(school.Weekday.TUESDAY, 1)));
    await waitFor(() =>
      expect(written.at(-1)?.request).toMatchObject({ entries: [{ subjectId: "s2", period: 1 }] }),
    );
  });

  it("opens a class's details outside edit mode, and keeps its room", async () => {
    const saved = create(school.TimetableEntrySchema, {
      id: "e1",
      termId: "t1",
      weekday: monday,
      period: 1,
      weekPattern: school.WeekPattern.EVERY,
      subject: math,
    });
    const written = timetableOf({ entries: [saved] });
    await show(<TimetableScreen />);
    await fireEvent.press(await screen.findByLabelText(/1限 数学/));
    await fireEvent.changeText(await screen.findByTestId("entry-room"), "3-A");
    await fireEvent.press(screen.getByTestId("entry-save"));
    await waitFor(() => expect(written.at(-1)?.name).toBe("put"));
    expect(written.at(-1)?.request).toMatchObject({
      entries: [{ weekday: monday, period: 1, subjectId: "s1", room: "3-A" }],
    });
  });
});

describe("a new term", () => {
  it("is this half year's, with the preset's periods, on the chosen weekdays", async () => {
    const written = timetableOf({ terms: [] });
    await show(<TermScreen />);
    await screen.findByDisplayValue("08:40");
    await fireEvent.press(screen.getByTestId("term-weekday-6"));
    await fireEvent.press(screen.getByTestId("term-save"));
    await waitFor(() => expect(written.map((entry) => entry.name)).toEqual(["createTerm"]));
    const request = written[0]?.request as {
      name: string;
      current: boolean;
      layout: { periods: unknown[]; weekdays: number[] };
    };
    expect(request.name).toMatch(/年度 (前|後)期/);
    expect(request.current).toBe(true);
    expect(request.layout.periods).toEqual([{ number: 1, startMinute: 520, endMinute: 570 }]);
    expect(request.layout.weekdays).toEqual([1, 2, 3, 4, 5, 6]);
    expect(router.back).toHaveBeenCalled();
  });
});

describe("a one-day change", () => {
  const day = create(school.TimetableDaySchema, {
    date: "2026-12-01",
    termId: "t1",
    kind: school.DayKind.SCHOOL_DAY,
    periods: [
      { number: 1, startMinute: 520, endMinute: 570 },
      { number: 2, startMinute: 580, endMinute: 630 },
    ],
    classes: [
      { period: 1, entryId: "e1", subject: math, status: school.ClassStatus.SCHEDULED },
      {
        period: 2,
        changeId: "c1",
        subject: english,
        status: school.ClassStatus.EXTRA,
      },
    ],
  });

  it("cancels a period's class for that date only", async () => {
    const written = timetableOf();
    const onClose = jest.fn();
    await show(<ChangeSheet day={day} period={1} onClose={onClose} />);
    expect(await screen.findByText("この日のこのコマは授業なしになるよ")).toBeTruthy();
    await fireEvent.press(screen.getByTestId("change-save"));
    await waitFor(() => expect(written.map((entry) => entry.name)).toEqual(["change"]));
    expect(written[0]?.request).toMatchObject({
      termId: "t1",
      date: "2026-12-01",
      period: 1,
      kind: school.ChangeKind.CANCELLED,
      subjectId: "",
    });
    await waitFor(() => expect(onClose).toHaveBeenCalled());
  });

  it("moves or replaces a class, and takes a change back", async () => {
    const written = timetableOf();
    await show(<ChangeSheet day={day} period={1} onClose={jest.fn()} />);
    await fireEvent.press(await screen.findByTestId(`change-kind-${school.ChangeKind.REPLACED}`));
    await fireEvent.press(await screen.findByTestId("change-subject-s2"));
    await fireEvent.changeText(screen.getByTestId("change-room"), "理科室");
    await fireEvent.press(screen.getByTestId("change-save"));
    await waitFor(() => expect(written.at(-1)?.name).toBe("change"));
    expect(written.at(-1)?.request).toMatchObject({
      kind: school.ChangeKind.REPLACED,
      subjectId: "s2",
      room: "理科室",
    });
  });

  it("takes a change back, and puts 補講 into an empty period only with a subject", async () => {
    const written = timetableOf();
    const empty = create(school.TimetableDaySchema, { ...day, classes: day.classes.slice(1) });
    await show(<ChangeSheet day={empty} period={2} onClose={jest.fn()} />);
    await fireEvent.press(await screen.findByTestId("change-undo-c1"));
    await waitFor(() =>
      expect(written.at(-1)).toEqual({ name: "undo", request: { changeId: "c1" } }),
    );

    expect(screen.getByTestId("change-save").props.accessibilityState?.disabled).toBe(true);
    await fireEvent.press(await screen.findByTestId("change-subject-s1"));
    await fireEvent.press(screen.getByTestId("change-save"));
    await waitFor(() => expect(written.at(-1)?.name).toBe("change"));
    expect(written.at(-1)?.request).toMatchObject({
      kind: school.ChangeKind.EXTRA,
      period: 2,
      subjectId: "s1",
    });
  });
});

describe("friends' timetables", () => {
  it("lists the friends who share one, with the class they are in now", async () => {
    timetableOf();
    await show(<FriendsScreen />);
    expect(await screen.findByText("あおい")).toBeTruthy();
    expect(screen.getByText("英語")).toBeTruthy();
    expect(screen.getByText("〜10:30")).toBeTruthy();
    await fireEvent.press(screen.getByTestId("school-friend-aoi"));
    expect(router.push).toHaveBeenCalledWith({
      pathname: "/school/friend",
      params: { userId: "u-aoi" },
    });
  });

  it("shows a friend's week, and copies it into a new term once confirmed", async () => {
    const saved = create(school.TimetableEntrySchema, {
      id: "e1",
      termId: "t1",
      weekday: monday,
      period: 1,
      subject: math,
    });
    const written = timetableOf({ entries: [saved] });
    mockParams = { userId: "u-aoi" };
    const alert = jest.spyOn(Alert, "alert").mockImplementation(() => {});
    await show(<FriendScreen />);
    expect(await screen.findByLabelText(/1限 数学/)).toBeTruthy();
    await fireEvent.press(screen.getByTestId("school-friend-copy"));
    expect(written).toEqual([]);
    const buttons = alert.mock.calls.at(-1)?.[2] as { text: string; onPress?(): void }[];
    buttons.find((button) => button.text === "コピーする")?.onPress?.();
    await waitFor(() =>
      expect(written.at(-1)).toEqual({ name: "copy", request: { userId: "u-aoi", termId: "t1" } }),
    );
    await waitFor(() => expect(router.push).toHaveBeenCalledWith("/school/timetable"));
    alert.mockRestore();
  });

  it("says when the list could not be read, and reads it again", async () => {
    timetableOf({ failing: ["friends"] });
    await show(<FriendsScreen />);
    expect(await screen.findByTestId("school-friends-failed")).toBeTruthy();
    expect(screen.queryByText("まだだれも時間割を共有していないよ")).toBeNull();
    await fireEvent.press(screen.getByText("もう一度"));
    expect(await screen.findByText("あおい")).toBeTruthy();
  });

  it("says when a friend's day could not be read, not that it has no classes", async () => {
    timetableOf({ failing: ["day"] });
    mockParams = { userId: "u-aoi" };
    await show(<FriendScreen />);
    expect(await screen.findByTestId("school-friend-day-failed")).toBeTruthy();
    expect(screen.queryByText("授業はありません。ゆっくりしよう!")).toBeNull();
  });

  it("says so when the friend does not share it", async () => {
    timetableOf({ friendShares: false });
    mockParams = { userId: "u-aoi" };
    await show(<FriendScreen />);
    expect(
      await screen.findByText("ともだちが時間割を共有すると見られるようになるよ"),
    ).toBeTruthy();
  });
});

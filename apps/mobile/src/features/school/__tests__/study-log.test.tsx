import { QueryClientProvider } from "@tanstack/react-query";
import { act, fireEvent, render, screen, waitFor } from "@testing-library/react-native";
import { create, fromDate, school } from "@tokuly/api";
import { Alert, type AlertButton } from "react-native";
import { currentAccount, isActive } from "#/features/session/account";
import { api } from "#/lib/api";
import { testQueryClient } from "#/testing/query";
import { StudyLog } from "../study-log";
import { Heatmap, Summary } from "../study-stats";

jest.mock("#/lib/api", () => ({ api: jest.fn(), apiWith: jest.fn(), authClient: jest.fn() }));
jest.mock("#/features/session/account", () => ({ currentAccount: jest.fn(), isActive: jest.fn() }));
jest.mock("#/features/session/store", () => ({ useMe: () => ({ timeZone: "Asia/Tokyo" }) }));
jest.mock("@react-native-community/datetimepicker", () =>
  require("../../../components/datetimepicker.mock"),
);

const math = create(school.SubjectSchema, {
  id: "s1",
  name: "数学",
  emoji: "📐",
  color: "#4fc3ff",
});
const HOUR = 3_600_000;
const now = Date.now();

const timed = create(school.StudySessionSchema, {
  id: "timed",
  state: school.SessionState.ENDED,
  source: school.SessionSource.TIMER,
  subject: math,
  memo: "ワーク",
  studiedSeconds: 3600,
  startedAt: fromDate(new Date(now - 3 * HOUR)),
  endedAt: fromDate(new Date(now - 2 * HOUR)),
});
const manual = create(school.StudySessionSchema, {
  id: "manual",
  state: school.SessionState.ENDED,
  source: school.SessionSource.MANUAL,
  studiedSeconds: 1800,
  startedAt: fromDate(new Date(now - 26 * HOUR)),
  endedAt: fromDate(new Date(now - 25.5 * HOUR)),
});
const running = create(school.StudySessionSchema, {
  id: "running",
  state: school.SessionState.RUNNING,
  source: school.SessionSource.TIMER,
});

/** The study service of the signed-in account; what it was sent is in `sent`. */
function signIn() {
  const sent: Record<string, unknown[]> = {};
  const record = (name: string) => async (request: unknown) => {
    sent[name] = [...(sent[name] ?? []), request];
    return {};
  };
  const service = {
    listStudySessions: async () => ({ sessions: [running, timed, manual] }),
    listSubjects: async () => ({ subjects: [math] }),
    logStudySession: record("log"),
    updateStudySession: record("update"),
    deleteStudySession: record("delete"),
    getStudySummary: async () => ({
      totalSeconds: 5400,
      previousTotalSeconds: 1800,
      days: [
        { date: "2026-11-30", seconds: 5400 },
        { date: "2026-12-01", seconds: 0 },
      ],
      subjects: [{ subject: math, seconds: 3600 }, { seconds: 1800 }],
    }),
    getStudyHeatmap: async () => ({
      startDate: "2026-11-25",
      endDate: "2026-11-30",
      days: [{ date: "2026-11-30", seconds: 5400 }],
      maxSeconds: 5400,
      totalSeconds: 5400,
    }),
  };
  const account = { sessionId: "a", userId: "u", api: { service: () => service } };
  jest.mocked(api).mockReturnValue(account.api as never);
  jest.mocked(currentAccount).mockReturnValue(account as never);
  jest.mocked(isActive).mockReturnValue(true);
  return sent;
}

async function show(children: React.ReactNode) {
  await render(<QueryClientProvider client={testQueryClient()}>{children}</QueryClientProvider>);
}

beforeEach(() => {
  jest.spyOn(Alert, "alert").mockImplementation(() => {});
});

it("lists the sessions that are over, how each came to be", async () => {
  signIn();
  await show(<StudyLog />);
  expect(await screen.findByTestId("log-timed")).toBeTruthy();
  expect(screen.getByTestId("log-manual")).toBeTruthy();
  expect(screen.queryByTestId("log-running")).toBeNull();
  expect(screen.getByText("手入力")).toBeTruthy();
});

it("sends only what was changed of a session", async () => {
  const sent = signIn();
  await show(<StudyLog />);
  await fireEvent.press(await screen.findByTestId("log-timed"));
  await fireEvent.changeText(await screen.findByTestId("session-memo"), "ワーク p.30");
  await fireEvent.press(screen.getByTestId("session-save"));
  await waitFor(() => expect(sent.update).toHaveLength(1));
  expect(sent.update?.[0]).toEqual({ sessionId: "timed", memo: "ワーク p.30" });
});

it("deletes a session once that is confirmed", async () => {
  const sent = signIn();
  await show(<StudyLog />);
  await fireEvent.press(await screen.findByTestId("log-manual"));
  await fireEvent.press(await screen.findByTestId("session-delete"));
  const buttons = jest.mocked(Alert.alert).mock.calls[0]?.[2] as AlertButton[];
  await act(async () => {
    buttons.find((button) => button.style === "destructive")?.onPress?.();
  });
  await waitFor(() => expect(sent.delete).toEqual([{ sessionId: "manual" }]));
});

it("logs an hour that ends now, with the subject chosen", async () => {
  const sent = signIn();
  await show(<StudyLog />);
  await fireEvent.press(await screen.findByTestId("log-add"));
  await fireEvent.press(await screen.findByTestId("log-subject-s1"));
  await fireEvent.press(screen.getByTestId("log-save"));
  await waitFor(() => expect(sent.log).toHaveLength(1));
  expect(sent.log?.[0]).toMatchObject({ subjectId: "s1", memo: "" });
});

it("shows the period's total and the year's calendar", async () => {
  signIn();
  await show(
    <>
      <Summary />
      <Heatmap />
    </>,
  );
  expect(await screen.findByTestId("summary-total")).toHaveTextContent("1時間30分");
  expect(await screen.findByTestId("school-heatmap")).toBeTruthy();
});

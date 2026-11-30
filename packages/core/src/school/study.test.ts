import { create, school } from "@tokuly/api";
import { describe, expect, it } from "vitest";
import { endedSessions, heatmapLevel, heatmapWeeks, sessionTimesCheck, summaryBars } from "./study";

const at = (value: string) => new Date(`${value}:00Z`);
const times = (start: string, end: string) => ({
  start,
  end,
  startedAt: at(start),
  endedAt: at(end),
});

describe("heatmapWeeks", () => {
  // 2026-01-07 is a Wednesday: the first week starts on Monday the 5th.
  const heatmap = create(school.GetStudyHeatmapResponseSchema, {
    startDate: "2026-01-07",
    endDate: "2026-01-13",
    days: [{ date: "2026-01-08", seconds: 3600 }],
    maxSeconds: 3600,
  });

  it("lays the range out in whole weeks from Monday", () => {
    const weeks = heatmapWeeks(heatmap);
    expect(weeks.map((week) => week.monday)).toEqual(["2026-01-05", "2026-01-12"]);
    expect(weeks[0]?.days.filter((day) => day.inRange).map((day) => day.date)).toEqual([
      "2026-01-07",
      "2026-01-08",
      "2026-01-09",
      "2026-01-10",
      "2026-01-11",
    ]);
    expect(weeks[0]?.month).toBe(1);
    expect(weeks[1]?.month).toBeUndefined();
  });

  it("shades a day against the longest one", () => {
    const day = heatmapWeeks(heatmap)[0]?.days.find((each) => each.date === "2026-01-08");
    expect(day).toMatchObject({ seconds: 3600, level: 4 });
    expect(heatmapLevel(0, 3600)).toBe(0);
    expect(heatmapLevel(1, 3600)).toBe(1);
    expect(heatmapLevel(1800, 3600)).toBe(2);
  });
});

describe("summaryBars", () => {
  it("draws a short day still visible and an empty one flat", () => {
    const bars = summaryBars([
      create(school.DayTotalSchema, { date: "2026-01-05", seconds: 7200 }),
      create(school.DayTotalSchema, { date: "2026-01-06", seconds: 60 }),
      create(school.DayTotalSchema, { date: "2026-01-07", seconds: 0 }),
    ]);
    expect(bars.map((bar) => bar.percent)).toEqual([100, 6, 0]);
  });
});

describe("sessionTimesCheck", () => {
  it("wants time logged by hand to last a minute", () => {
    expect(sessionTimesCheck(times("2026-01-05T10:00", "2026-01-05T10:01")).valid).toBe(true);
    expect(sessionTimesCheck(times("2026-01-05T10:00", "2026-01-05T10:00")).valid).toBe(false);
    expect(sessionTimesCheck(times("2026-01-05T11:00", "2026-01-05T10:00")).valid).toBe(false);
  });

  it("lets a timed session only get shorter", () => {
    const timed = { start: "2026-01-05T10:00", end: "2026-01-05T11:00" };
    expect(sessionTimesCheck(times("2026-01-05T10:00", "2026-01-05T11:00"), timed)).toEqual({
      outside: false,
      valid: true,
    });
    expect(sessionTimesCheck(times("2026-01-05T10:15", "2026-01-05T10:45"), timed).valid).toBe(
      true,
    );
    expect(sessionTimesCheck(times("2026-01-05T09:59", "2026-01-05T11:00"), timed)).toEqual({
      outside: true,
      valid: false,
    });
    expect(sessionTimesCheck(times("2026-01-05T10:00", "2026-01-05T11:05"), timed).outside).toBe(
      true,
    );
  });
});

describe("endedSessions", () => {
  it("leaves out the session still running", () => {
    const sessions = [
      create(school.StudySessionSchema, { id: "a", state: school.SessionState.RUNNING }),
      create(school.StudySessionSchema, { id: "b", state: school.SessionState.ENDED }),
    ];
    expect(endedSessions([{ sessions }]).map((session) => session.id)).toEqual(["b"]);
  });
});

import { school } from "@tokuly/api";
import { addDays, daysBetween, parseYmd, weekdayOf } from "./dates";

/**
 * The study log and its statistics, as every app draws them: where a session
 * came from, the year's heatmap laid out in weeks, the bars of a summary, and
 * what a change to a logged session's times may be.
 */

/** How a session came to be: the timer, a study room, or logged by hand. */
export function sourceKey(source: school.SessionSource): "timer" | "room" | "manual" {
  if (source === school.SessionSource.MANUAL) return "manual";
  return source === school.SessionSource.ROOM ? "room" : "timer";
}

/** The sessions of a log's pages that are over: a running one is the timer's, not the log's. */
export function endedSessions(
  pages: readonly { sessions: school.StudySession[] }[] | undefined,
): school.StudySession[] {
  return (pages ?? [])
    .flatMap((page) => page.sessions)
    .filter((session) => session.state === school.SessionState.ENDED);
}

/** How many shades a heatmap has: 0 is a day without study, 4 the longest. */
export const HEATMAP_LEVELS = 5;

/** A day's shade against the longest day of the heatmap. */
export function heatmapLevel(seconds: number, maxSeconds: number): number {
  if (seconds <= 0) return 0;
  return Math.min(4, 1 + Math.floor((seconds / Math.max(1, maxSeconds)) * 3.999));
}

export interface HeatmapDay {
  date: string;
  /** False for the days of the first and last week outside the heatmap's range. */
  inRange: boolean;
  seconds: number;
  level: number;
}

export interface HeatmapWeek {
  monday: string;
  /** The month number over the week a month's first days are in. */
  month: number | undefined;
  days: HeatmapDay[];
}

/** A heatmap as columns of weeks, Monday to Sunday, oldest first. */
export function heatmapWeeks(heatmap: school.GetStudyHeatmapResponse): HeatmapWeek[] {
  const totals = new Map(heatmap.days.map((day) => [day.date, day.seconds]));
  const first = addDays(heatmap.startDate, 1 - weekdayOf(heatmap.startDate));
  const weeks = Math.ceil((daysBetween(first, heatmap.endDate) + 1) / 7);
  return Array.from({ length: weeks }, (_, week) => {
    const monday = addDays(first, week * 7);
    const start = parseYmd(monday);
    return {
      monday,
      month: start.getDate() <= 7 ? start.getMonth() + 1 : undefined,
      days: Array.from({ length: 7 }, (_, offset) => {
        const date = addDays(monday, offset);
        const seconds = totals.get(date) ?? 0;
        return {
          date,
          inRange: date >= heatmap.startDate && date <= heatmap.endDate,
          seconds,
          level: heatmapLevel(seconds, heatmap.maxSeconds),
        };
      }),
    };
  });
}

/** A summary's day as a bar: its height in percent of the longest day's (0 for a day without study). */
export function summaryBars(days: readonly school.DayTotal[]) {
  const max = Math.max(1, ...days.map((day) => day.seconds));
  return days.map((day) => ({
    ...day,
    percent: day.seconds > 0 ? Math.max(6, (day.seconds / max) * 100) : 0,
  }));
}

/** A subject's share of a summary's total, in percent. */
export function subjectShare(seconds: number, totalSeconds: number): number {
  return (seconds / Math.max(1, totalSeconds)) * 100;
}

/** The times of a logged session as a form holds them: `YYYY-MM-DDTHH:MM` on the account's clock. */
export interface SessionTimes {
  start: string;
  end: string;
}

/**
 * Whether times for a session may be saved (the server's rule, mirrored).
 * Time logged by hand lasts a minute or more and may be moved freely. A
 * session the server timed (`timed`: its times as they were) may only be
 * made shorter: `outside` when a time leaves its span.
 */
export function sessionTimesCheck(
  times: SessionTimes & { startedAt: Date | undefined; endedAt: Date | undefined },
  timed?: SessionTimes,
) {
  const { startedAt, endedAt } = times;
  const length = startedAt && endedAt ? endedAt.getTime() - startedAt.getTime() : 0;
  const changed = !timed || times.start !== timed.start || times.end !== timed.end;
  const outside = Boolean(timed && changed && (times.start < timed.start || times.end > timed.end));
  const long = timed ? length > 0 : length >= 60_000;
  return { outside, valid: long && !outside };
}

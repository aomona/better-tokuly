import { formatterLocale } from "@tokuly/i18n/language";
import {
  addMonths as addCalendarMonths,
  differenceInCalendarDays,
  eachDayOfInterval,
  eachWeekOfInterval,
  endOfMonth,
  endOfWeek,
  lightFormat,
} from "date-fns";
import { formatDay as formatCalendarDay, parseDay, shiftDay } from "../format/days";
import { zonedClock, zonedMoment, zonedTime } from "../format/zoned";

/**
 * Days and times for plans, on the clock of the zone each function is given
 * (the account's, see `@tokuly/core/format`), wherever the device is: "today",
 * the day and time of an instant and the instant of a day and a time agree
 * with each other and with the server.
 *
 * A day without a time is a `YYYY-MM-DD` string (the API's `*_date` fields).
 * Arithmetic on days (`addDays`, `monthGrid`…) is plain calendar arithmetic
 * and involves no zone.
 */

/** `YYYY-MM-DD` of an instant on the zone's calendar. */
export function ymd(date: Date, zone: string): string {
  return zonedTime(date.getTime(), zone).date;
}

/** Today on the zone's calendar: what the API's dates are compared with. */
export function todayYmd(zone: string, now: Date = new Date()): string {
  return ymd(now, zone);
}

/**
 * A `YYYY-MM-DD` day as a calendar `Date` for arithmetic and formatting (its local fields are
 * the day; it is not an instant to send anywhere); `null` when the text is not a real day.
 */
export const parseYmd = parseDay;

export const addDays = shiftDay;

/** Whole days from `from` to `to` (negative when `to` is earlier). */
export function daysBetween(from: string, to: string): number {
  const [a, b] = [parseDay(from), parseDay(to)];
  return a && b ? differenceInCalendarDays(b, a) : 0;
}

/** `YYYY-MM` of a day. */
export function monthOf(day: string): string {
  return day.slice(0, 7);
}

export function addMonths(month: string, count: number): string {
  const first = parseDay(`${month}-01`);
  return first ? lightFormat(addCalendarMonths(first, count), "yyyy-MM") : month;
}

/**
 * The weeks a month page shows, Sunday first: every cell is a day, the ones
 * before the 1st and after the last belong to the neighbouring months.
 */
export function monthGrid(month: string): string[][] {
  const first = parseDay(`${month}-01`);
  if (!first) return [];
  return eachWeekOfInterval({ start: first, end: endOfMonth(first) }).map((sunday) =>
    eachDayOfInterval({ start: sunday, end: endOfWeek(sunday) }).map(formatCalendarDay),
  );
}

/** `HH:MM` of an instant on the zone's clock. */
export function timeOf(date: Date, zone: string): string {
  return zonedClock(date.getTime(), zone);
}

/** A day and a `HH:MM` time on the zone's clock as an instant; `null` when either is malformed. */
export function combine(day: string, time: string, zone: string): Date | null {
  const match = /^([01]\d|2[0-3]):([0-5]\d)$/.exec(time);
  if (!parseYmd(day) || !match) return null;
  return new Date(zonedMoment(day, Number(match[1]) * 60 + Number(match[2]), zone));
}

/** "12月24日(火)" / "Tue, Dec 24", with the year when it is not the year of `today`. */
export function formatDay(day: string, language: string, today: string): string {
  const date = parseYmd(day);
  if (!date) return day;
  return new Intl.DateTimeFormat(formatterLocale(language, Intl.DateTimeFormat), {
    year: date.getFullYear() === Number(today.slice(0, 4)) ? undefined : "numeric",
    month: "short",
    day: "numeric",
    weekday: "short",
  }).format(date);
}

/** "18:30" / "6:30 PM": the time of an instant on the zone's clock. */
export function formatTime(date: Date, language: string, zone: string): string {
  return new Intl.DateTimeFormat(formatterLocale(language, Intl.DateTimeFormat), {
    hour: "numeric",
    minute: "2-digit",
    timeZone: zone,
  }).format(date);
}

/** "2026年12月" / "December 2026". */
export function formatMonth(month: string, language: string): string {
  const date = parseYmd(`${month}-01`);
  return date
    ? new Intl.DateTimeFormat(formatterLocale(language, Intl.DateTimeFormat), {
        year: "numeric",
        month: "long",
      }).format(date)
    : month;
}

/** The seven weekday initials of a month page, Sunday first. */
export function weekdayLabels(language: string): string[] {
  const format = new Intl.DateTimeFormat(formatterLocale(language, Intl.DateTimeFormat), {
    weekday: "narrow",
  });
  // 2023-01-01 was a Sunday.
  return Array.from({ length: 7 }, (_, i) => format.format(new Date(2023, 0, 1 + i)));
}

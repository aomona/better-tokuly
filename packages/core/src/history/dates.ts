import { addMonths, eachDayOfInterval, endOfMonth, getDay, getMonth, getYear } from "date-fns";
import { shiftDate, zonedMoment } from "../format";
import { formatDay, parseDay } from "../format/days";

/**
 * Calendar days of the history, as `YYYY-MM-DD` strings on the account's
 * calendar (its time zone — the same zone the requests name, so "today"
 * means the same on the screen and on the server, wherever the device is).
 * Each app passes the account's zone.
 */

export { formatDay, parseDay, shiftDay } from "../format/days";

/** The moments a day begins and ends (the start of the next day) in `zone`, the account's. */
export function dayRange(date: string, zone: string): { from: Date; to: Date } | null {
  if (!parseDay(date)) return null;
  return {
    from: new Date(zonedMoment(date, 0, zone)),
    to: new Date(zonedMoment(shiftDate(date, 1), 0, zone)),
  };
}

/** The month a `YYYY-MM-DD` day is in. */
export const monthOfDay = (date: string): Month => ({
  year: Number(date.slice(0, 4)),
  month: Number(date.slice(5, 7)),
});

export interface Month {
  year: number;
  /** 1-12. */
  month: number;
}

export function shiftMonth(month: Month, by: number): Month {
  return monthOf(addMonths(new Date(month.year, month.month - 1, 1), by));
}

export const monthOf = (date: Date): Month => ({
  year: getYear(date),
  month: getMonth(date) + 1,
});

/**
 * The days of a month laid out in weeks starting on Sunday; `null` pads
 * the first and last week.
 */
export function monthGrid({ year, month }: Month): (string | null)[][] {
  const first = new Date(year, month - 1, 1);
  const cells: (string | null)[] = [
    ...Array.from({ length: getDay(first) }, () => null),
    ...eachDayOfInterval({ start: first, end: endOfMonth(first) }).map(formatDay),
  ];
  while (cells.length % 7 !== 0) cells.push(null);
  return chunk(cells, 7);
}

const chunk = <T>(items: T[], size: number): T[][] =>
  Array.from({ length: Math.ceil(items.length / size) }, (_, index) =>
    items.slice(index * size, index * size + size),
  );

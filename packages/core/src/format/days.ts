import { addDays, isValid, lightFormat, parseISO } from "date-fns";

/**
 * Calendar days as the API writes them, `YYYY-MM-DD`: no zone, no time.
 * As a `Date`, a day is the device's midnight of it, for date-fns'
 * calendar arithmetic and for formatting; it is not an instant to send.
 */

const DAY = /^\d{4}-\d{2}-\d{2}$/;

/** A `YYYY-MM-DD` day, or `null` for anything that is not a real day. */
export function parseDay(day: string): Date | null {
  if (!DAY.test(day)) return null;
  const date = parseISO(day);
  return isValid(date) ? date : null;
}

export function formatDay(date: Date): string {
  return lightFormat(date, "yyyy-MM-dd");
}

/** The day `days` after (or before) `day`; `day` itself when it is not a real day. */
export function shiftDay(day: string, days: number): string {
  const date = parseDay(day);
  return date ? formatDay(addDays(date, days)) : day;
}

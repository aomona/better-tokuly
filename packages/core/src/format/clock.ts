import { UTCDate } from "@date-fns/utc";
import { lightFormat } from "date-fns";

/**
 * Minutes after midnight as a clock: "18:05" (`HH:mm`, a time input's
 * value), or "9:30" (`H:mm`). A wall-clock time with no day and no zone, so
 * it is formatted on a UTC date that no daylight-saving change can move.
 */
export function minuteClock(minute: number, pattern: "HH:mm" | "H:mm" = "HH:mm"): string {
  return lightFormat(new UTCDate(minute * 60_000), pattern);
}

/**
 * A length of time as a player or a timer shows it: "0:07", "12:34",
 * "1:02:03"; with `padMinutes`, "04:07". Whole seconds: the caller rounds as
 * its clock should (down for a position, up for what is left).
 */
export function durationClock(seconds: number, { padMinutes = false } = {}): string {
  const total = Number.isFinite(seconds) ? Math.max(0, Math.trunc(seconds)) : 0;
  const hours = Math.floor(total / 3600);
  const rest = lightFormat(
    new UTCDate((total % 3600) * 1000),
    hours > 0 || padMinutes ? "mm:ss" : "m:ss",
  );
  return hours > 0 ? `${hours}:${rest}` : rest;
}

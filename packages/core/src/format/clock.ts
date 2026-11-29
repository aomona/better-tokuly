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

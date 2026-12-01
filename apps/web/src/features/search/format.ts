import { type Timestamp, toMillis } from "@tokuly/api";
import { durationClock } from "@tokuly/core/format";
import { formatterLocale } from "@tokuly/i18n/language";
import { compactAge } from "#/lib/format";
import i18n from "#/lib/i18n";

const WEEK_MS = 7 * 24 * 60 * 60 * 1000;

/** "3時間前" for the last week, a date ("11月3日", with the year once it differs) before that. */
export function ageLabel(timestamp: Timestamp | undefined, nowMs = Date.now()): string {
  const at = toMillis(timestamp);
  if (!at) return "";
  if (nowMs - at < WEEK_MS) return compactAge(at, nowMs);
  const date = new Date(at);
  const sameYear = date.getFullYear() === new Date(nowMs).getFullYear();
  return new Intl.DateTimeFormat(
    formatterLocale(i18n.language, Intl.DateTimeFormat),
    sameYear
      ? { month: "short", day: "numeric" }
      : { year: "numeric", month: "short", day: "numeric" },
  ).format(date);
}

/** A playing time: "0:42", "12:05", "1:02:03". */
export function formatDuration(totalSeconds: number): string {
  return durationClock(Math.floor(totalSeconds));
}

/** 1,284 → "1284", 12,900 → "1.3万" / "12.9K": counters next to results. */
export function formatCount(value: number | bigint): string {
  return new Intl.NumberFormat(formatterLocale(i18n.language, Intl.NumberFormat), {
    notation: "compact",
    maximumFractionDigits: 1,
  }).format(value);
}

import { formatterLocale } from "@tokuly/i18n/language";
import type { i18n as I18n } from "i18next";
import { durationClock } from "../format";
import { parseDay } from "../format/days";

/**
 * How late a moment was posted: 「時間内!」 within the window, otherwise
 * 「3時間遅れ」 (minutes under an hour, rounded up so a late moment never
 * reads as on time).
 */
export function latenessText(i18n: I18n, lateSeconds: number | bigint): string {
  const seconds = Number(lateSeconds);
  if (seconds <= 0) return i18n.t("moments:lateness.onTime");
  const minutes = Math.ceil(seconds / 60);
  if (minutes < 60) return i18n.t("moments:lateness.minutes", { count: minutes });
  return i18n.t("moments:lateness.hours", { count: Math.floor(minutes / 60) });
}

/** What is left of the window as `m:ss`, the second rounded up (`0:00` only once it is over). */
export function countdownText(leftMs: number): string {
  return durationClock(Math.ceil(leftMs / 1000));
}

/** A moment's `YYYY-MM-DD` day in words ("2026年11月23日", "November 23, 2026"); the text itself when it is not a day. */
export function momentDayLabel(date: string, language: string): string {
  const day = parseDay(date);
  return day
    ? new Intl.DateTimeFormat(formatterLocale(language, Intl.DateTimeFormat), {
        dateStyle: "long",
      }).format(day)
    : date;
}

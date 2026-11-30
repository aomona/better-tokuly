import { fromDate, type plans, toDate, toMillis } from "@tokuly/api";
import type { i18n as I18n } from "i18next";
import { compactDuration } from "../format";
import { formatDay, formatTime, todayYmd, ymd } from "./dates";
import type { PlanDraft } from "./plan";

/**
 * ひま: a friend's "free now / free from…", as every app shows it. Times are
 * on the account's clock (`zone`); `now` is the caller's, so a status that
 * runs out drops at once, whatever the server said a moment ago.
 */

const t = (i18n: I18n, key: string, options?: Record<string, unknown>) =>
  i18n.t(key, { ns: "plans", ...options });

/** The status is running at `now` (the server's `free_now` is as old as the response). */
export function isFreeRunning(status: plans.FreeStatus, now: number): boolean {
  return toMillis(status.startsAt) <= now;
}

/** The window has run out: the status is gone, even if nothing said so. */
export function hasFreeEnded(status: plans.FreeStatus, now: number): boolean {
  return toMillis(status.endsAt) <= now;
}

/** A time of day, with the day in front when it is not today: "18:00" / "11月28日(土) 0:00". */
export function freeClock(i18n: I18n, date: Date, zone: string, now: number): string {
  const time = formatTime(date, i18n.language, zone);
  const today = todayYmd(zone, new Date(now));
  const day = ymd(date, zone);
  return day === today ? time : `${formatDay(day, i18n.language, today)} ${time}`;
}

/** "18:00まで" while it runs, "土曜 0:00から" before it starts. */
export function freeWhen(i18n: I18n, status: plans.FreeStatus, zone: string, now: number): string {
  const [start, end] = [toDate(status.startsAt), toDate(status.endsAt)];
  if (!start || !end) return "";
  return isFreeRunning(status, now)
    ? t(i18n, "free.until", { time: freeClock(i18n, end, zone, now) })
    : t(i18n, "free.from", { time: freeClock(i18n, start, zone, now) });
}

/** "あと2時間で自動で消えるよ": every status says that it ends by itself. */
export function freeExpiry(i18n: I18n, status: plans.FreeStatus, now: number): string {
  return t(i18n, "free.expiresIn", {
    duration: compactDuration(i18n.language, Math.max(0, toMillis(status.endsAt) - now)),
  });
}

/** The short badge on a face: "今ひま", or when it starts. */
export function freeBadge(i18n: I18n, status: plans.FreeStatus, zone: string, now: number): string {
  const start = toDate(status.startsAt);
  return isFreeRunning(status, now) || !start
    ? t(i18n, "free.nowBadge")
    : t(i18n, "free.from", { time: freeClock(i18n, start, zone, now) });
}

/**
 * A plan for the two, from a friend's status: used when the server's own
 * draft (which comes with the answer) is not at hand any more.
 */
export function draftFromFreeStatus(status: plans.FreeStatus, now: number): PlanDraft {
  const start = toDate(status.startsAt);
  const startAt = start && start.getTime() > now ? start : undefined;
  return {
    inviteeIds: status.user ? [status.user.id] : [],
    // "To be decided" unless the window still lies ahead.
    time: startAt
      ? ({
          start: { case: "startAt", value: fromDate(startAt) },
          end: { case: undefined },
          timeZone: "",
        } as plans.PlanTime)
      : undefined,
    place: status.areaName
      ? ({ name: status.areaName, placeId: "", address: "" } as plans.PlanPlace)
      : undefined,
  };
}

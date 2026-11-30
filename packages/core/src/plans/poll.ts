import { fromDate, type MessageInitShape, plans, toDate } from "@tokuly/api";
import { combine, formatDay, formatTime, todayYmd, ymd } from "./dates";

/**
 * A date poll's candidates, as every app builds and reads them. Days and
 * times are on the account's clock (`zone`).
 */

/** A time of day offered on every chosen date: `HH:MM`, optionally until `HH:MM`. */
export interface TimeRange {
  start: string;
  end: string;
}

/**
 * The candidates of a poll from what was picked: every chosen day as a whole
 * day, or every chosen day at each of the times.
 */
export function buildSlots(
  days: string[],
  times: TimeRange[] | null,
  zone: string,
): MessageInitShape<typeof plans.PollSlotInputSchema>[] {
  const sorted = [...days].sort();
  if (!times) return sorted.map((day) => ({ start: { case: "date", value: day } }));
  const slots: MessageInitShape<typeof plans.PollSlotInputSchema>[] = [];
  const seen = new Set<string>();
  for (const day of sorted) {
    for (const time of times) {
      const start = combine(day, time.start, zone);
      if (!start || seen.has(`${day} ${time.start}`)) continue;
      seen.add(`${day} ${time.start}`);
      const end = time.end ? combine(day, time.end, zone) : null;
      slots.push({
        start: { case: "startAt", value: fromDate(start) },
        endAt: end && end > start ? fromDate(end) : undefined,
      });
    }
  }
  return slots;
}

/** The day a candidate is on. */
export function slotDay(slot: plans.PollSlot, zone: string): string {
  if (slot.start.case === "date") return slot.start.value;
  const start = slot.start.case === "startAt" ? toDate(slot.start.value) : undefined;
  return start ? ymd(start, zone) : "";
}

/** "12月24日(火)" and, for a candidate with a time, "18:00〜21:00". */
export function slotLabel(
  slot: plans.PollSlot,
  language: string,
  zone: string,
  now: Date = new Date(),
): { day: string; time?: string } {
  const today = todayYmd(zone, now);
  if (slot.start.case === "date") return { day: formatDay(slot.start.value, language, today) };
  const start = slot.start.case === "startAt" ? toDate(slot.start.value) : undefined;
  if (!start) return { day: "" };
  const end = toDate(slot.endAt);
  return {
    day: formatDay(ymd(start, zone), language, today),
    time: `${formatTime(start, language, zone)}〜${end ? formatTime(end, language, zone) : ""}`,
  };
}

export function slotText(
  slot: plans.PollSlot,
  language: string,
  zone: string,
  now: Date = new Date(),
): string {
  const label = slotLabel(slot, language, zone, now);
  return label.time ? `${label.day} ${label.time}` : label.day;
}

/** When a poll stops taking answers: "12月24日(火) 18:00". */
export function deadlineText(
  deadline: Date,
  language: string,
  zone: string,
  now: Date = new Date(),
): string {
  const day = formatDay(ymd(deadline, zone), language, todayYmd(zone, now));
  return `${day} ${formatTime(deadline, language, zone)}`;
}

export const ANSWER_MARK: Record<number, string> = {
  [plans.PollAnswer.YES]: "○",
  [plans.PollAnswer.MAYBE]: "△",
  [plans.PollAnswer.NO]: "×",
};

/** A poll takes answers: open, and its deadline (if any) has not passed. */
export function takesAnswers(poll: plans.Poll, now: number): boolean {
  const deadline = toDate(poll.deadline);
  return poll.status === plans.PollStatus.OPEN && (!deadline || deadline.getTime() > now);
}

import { type common, fromDate, type MessageInitShape, plans, toDate } from "@tokuly/api";
import * as v from "valibot";
import { combine, formatDay, formatTime, todayYmd, ymd } from "./dates";
import { pollDeadlineRule, pollDescriptionRule, pollSlotsRule, pollTitleRule } from "./rules";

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

/** What the new-poll form holds. */
export interface PollFormValue {
  title: string;
  description: string;
  /** Candidate days, `YYYY-MM-DD` on the account's clock. */
  days: string[];
  /** Each day at each of `times`, or each day as a whole day. */
  timed: boolean;
  times: TimeRange[];
  invitees: common.UserSummary[];
  openToFriends: boolean;
  /** When answers stop; `null` for no deadline. */
  deadline: Date | null;
}

export const EMPTY_POLL_FORM: PollFormValue = {
  title: "",
  description: "",
  days: [],
  timed: false,
  times: [{ start: "18:00", end: "" }],
  invitees: [],
  openToFriends: true,
  deadline: null,
};

/** The candidates the form makes. */
export function pollFormSlots(value: PollFormValue, zone: string) {
  return buildSlots(value.days, value.timed ? value.times : null, zone);
}

/** The first thing the server would refuse in the form, as its reason (`TITLE_REQUIRED`…); `null` when it can be sent. */
export function pollFormProblem(value: PollFormValue, zone: string, now: number): string | null {
  const checks = [
    v.safeParse(pollTitleRule, value.title),
    v.safeParse(pollDescriptionRule, value.description),
    v.safeParse(pollSlotsRule, pollFormSlots(value, zone)),
    v.safeParse(pollDeadlineRule(now), value.deadline?.getTime()),
  ];
  for (const check of checks) if (!check.success) return check.issues[0].message;
  return null;
}

/** The request that creates the poll the form describes. */
export function toCreatePollRequest(
  value: PollFormValue,
  zone: string,
): MessageInitShape<typeof plans.CreatePollRequestSchema> {
  return {
    title: value.title.trim(),
    description: value.description.trim(),
    slots: pollFormSlots(value, zone),
    inviteeIds: value.invitees.map((user) => user.id),
    openToFriends: value.openToFriends,
    deadline: value.deadline ? fromDate(value.deadline) : undefined,
    timeZone: zone,
  };
}

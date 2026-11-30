import { fromDate } from "@tokuly/api";
import { minuteClock } from "../format/clock";
import { zonedMoment, zonedTime } from "../format/zoned";

/**
 * A new community event as its form edits it, the same on every app: its
 * dates and times are typed on the account's clock (`YYYY-MM-DD`, `HH:MM`).
 */
export interface EventDraft {
  title: string;
  description: string;
  date: string;
  time: string;
  /** Both empty: no end given. */
  endDate: string;
  endTime: string;
  online: boolean;
  onlineUrl: string;
  placeName: string;
  address: string;
  /** Empty: as many as come. */
  capacity: string;
}

/** A new event: tomorrow at 18:00 on the account's clock. */
export function newEventDraft(nowMs: number, zone: string): EventDraft {
  const tomorrow = zonedTime(nowMs + 24 * 3_600_000, zone);
  return {
    title: "",
    description: "",
    date: tomorrow.date,
    time: minuteClock(18 * 60),
    endDate: "",
    endTime: "",
    online: false,
    onlineUrl: "",
    placeName: "",
    address: "",
    capacity: "",
  };
}

const minuteOf = (time: string): number | undefined => {
  const match = /^(\d{1,2}):(\d{2})$/.exec(time.trim());
  if (!match) return undefined;
  const minute = Number(match[1]) * 60 + Number(match[2]);
  return Number(match[2]) < 60 && minute < 24 * 60 ? minute : undefined;
};

/** A date and time typed on the account's clock as a moment; 0 when either cannot be read. */
export function eventMoment(date: string, time: string, zone: string): number {
  const minute = minuteOf(time);
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date) || minute === undefined) return 0;
  return zonedMoment(date, minute, zone);
}

/** Whether a draft can be sent: a title, a start, and a place unless it is online. */
export function eventDraftReady(draft: EventDraft, zone: string): boolean {
  return (
    draft.title.trim() !== "" &&
    eventMoment(draft.date, draft.time, zone) > 0 &&
    (draft.online || draft.placeName.trim() !== "")
  );
}

/** What `CreateEvent` takes of a draft (and `UpdateEvent`, with the event's ID). */
export function eventFields(draft: EventDraft, zone: string) {
  const end = eventMoment(draft.endDate, draft.endTime, zone);
  return {
    title: draft.title.trim(),
    description: draft.description.trim(),
    startsAt: fromDate(new Date(eventMoment(draft.date, draft.time, zone))),
    endsAt: end ? fromDate(new Date(end)) : undefined,
    place: draft.online
      ? undefined
      : { name: draft.placeName.trim(), address: draft.address.trim() },
    onlineUrl: draft.online ? draft.onlineUrl.trim() : "",
    capacity: Math.max(0, Math.floor(Number(draft.capacity) || 0)),
  };
}

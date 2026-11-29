import { loadNow } from "#/lib/load-module";
import { addDays } from "./dates";

/** One calendar event for an `.ics` file: on a day (`date`) or at a time (`start`). */
export interface IcsEvent {
  /** Stable across exports, so importing twice updates instead of duplicating. */
  uid: string;
  title: string;
  /** All-day event: `YYYY-MM-DD` (and optionally the last day it covers). */
  date?: string;
  endDate?: string;
  /** Timed event. Without `end` it lasts an hour. */
  start?: Date;
  end?: Date;
  description?: string;
  location?: string;
  url?: string;
}

/**
 * The text of an `.ics` calendar (RFC 5545) holding `events`, written by
 * ical-generator: escaping, 75-octet folding and UTC times are its own. It
 * loads when a calendar is downloaded, not with the page.
 */
export async function buildIcs(events: IcsEvent[], now: Date = new Date()): Promise<string> {
  const { default: ical, ICalCalendarMethod } = await loadNow(() => import("ical-generator"));
  const calendar = ical({ prodId: "//Tokuly//Plans//JA", method: ICalCalendarMethod.PUBLISH });
  for (const event of events) {
    const common = {
      id: `${event.uid}@tokuly`,
      stamp: now,
      summary: event.title,
      description: event.description || null,
      location: event.location || null,
      url: event.url || null,
    };
    if (event.start)
      calendar.createEvent({
        ...common,
        start: event.start,
        end: event.end ?? new Date(event.start.getTime() + 3_600_000),
      });
    // An all-day event ends on the day after its last day.
    else if (event.date)
      calendar.createEvent({
        ...common,
        allDay: true,
        start: event.date,
        end: addDays(event.endDate ?? event.date, 1),
      });
  }
  // Every content line ends in CRLF, the last one too.
  return `${calendar.toString().replace(/\r\n$/, "")}\r\n`;
}

/** Hands the person a calendar file to keep or open in their calendar app. */
export function downloadIcs(filename: string, text: string): void {
  const url = URL.createObjectURL(new Blob([text], { type: "text/calendar;charset=utf-8" }));
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  document.body.append(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 10_000);
}

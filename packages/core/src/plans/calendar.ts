import { plans } from "@tokuly/api";
import { localized } from "../quest/text";
import type { ColorName } from "../tokens";

/** What a kind of calendar entry is drawn with: its emoji (when the entry has none), its colour, its name's key. */
export interface CalendarKind {
  key: "plan" | "poll" | "countdown" | "anniversary" | "birthday";
  emoji: string;
  color: ColorName;
}

export const CALENDAR_KINDS: Record<number, CalendarKind> = {
  [plans.CalendarEntryKind.PLAN]: { key: "plan", emoji: "📅", color: "brand" },
  [plans.CalendarEntryKind.POLL_DEADLINE]: { key: "poll", emoji: "🗳️", color: "sky" },
  [plans.CalendarEntryKind.COUNTDOWN]: { key: "countdown", emoji: "⏳", color: "sun" },
  [plans.CalendarEntryKind.ANNIVERSARY]: { key: "anniversary", emoji: "💞", color: "pink" },
  [plans.CalendarEntryKind.BIRTHDAY]: { key: "birthday", emoji: "🎂", color: "coral" },
};

const PLAN_KIND = CALENDAR_KINDS[plans.CalendarEntryKind.PLAN] as CalendarKind;

export function calendarKindOf(entry: plans.CalendarEntry): CalendarKind {
  return CALENDAR_KINDS[entry.kind] ?? PLAN_KIND;
}

/** What an entry is called: its own title, or the server's description of it ("〇〇の誕生日"). */
export function entryTitle(entry: plans.CalendarEntry, language: string): string {
  return entry.title || localized(entry.label, language);
}

/** A month's entries by their day (`YYYY-MM-DD`), each day's in the server's order. */
export function entriesByDay(entries: plans.CalendarEntry[]): Map<string, plans.CalendarEntry[]> {
  const byDay = new Map<string, plans.CalendarEntry[]>();
  for (const entry of entries) byDay.set(entry.date, [...(byDay.get(entry.date) ?? []), entry]);
  return byDay;
}

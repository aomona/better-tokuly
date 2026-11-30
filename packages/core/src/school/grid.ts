import { school } from "@tokuly/api";

/**
 * The weekly grid of a term, the same on every app: its classes by slot,
 * which class a slot shows in which weeks, and what a tap in edit mode does
 * (paint the chosen subject, or empty the slot).
 */

/** What the grid needs of a class; a friend's entries and the caller's own both fit. */
export type GridEntry = Pick<
  school.TimetableEntry,
  "id" | "weekday" | "period" | "weekPattern" | "subject" | "room" | "teacher" | "color" | "memo"
>;

/** The classes of one slot: one for every week, or one for week A and/or one for week B. */
export interface Slot {
  every?: GridEntry;
  a?: GridEntry;
  b?: GridEntry;
}

export function slotKey(weekday: school.Weekday, period: number): string {
  return `${weekday}:${period}`;
}

/** The grid's entries by slot. */
export function slots(entries: GridEntry[]): Map<string, Slot> {
  const map = new Map<string, Slot>();
  for (const entry of entries) {
    const key = slotKey(entry.weekday, entry.period);
    const slot = map.get(key) ?? {};
    if (entry.weekPattern === school.WeekPattern.A) slot.a = entry;
    else if (entry.weekPattern === school.WeekPattern.B) slot.b = entry;
    else slot.every = entry;
    map.set(key, slot);
  }
  return map;
}

/** The class of a slot in weeks of `pattern` (EVERY: the every-week class only). */
export function entryFor(
  slot: Slot | undefined,
  pattern: school.WeekPattern,
): GridEntry | undefined {
  if (!slot) return undefined;
  if (pattern === school.WeekPattern.A) return slot.a ?? slot.every;
  if (pattern === school.WeekPattern.B) return slot.b ?? slot.every;
  return slot.every;
}

/**
 * Whether a class put into a slot with `pattern` pushes `existing` out: an
 * every-week class replaces everything, a week-A class replaces the
 * every-week class and the other week-A class (the server's rule).
 */
export function collides(
  existing: GridEntry,
  weekday: school.Weekday,
  period: number,
  pattern: school.WeekPattern,
): boolean {
  if (existing.weekday !== weekday || existing.period !== period) return false;
  const every = school.WeekPattern.EVERY;
  const own = existing.weekPattern || every;
  return pattern === every || own === every || own === pattern;
}

/** The colour a class is drawn in: its own, else its subject's. */
export function entryColor(entry: Pick<GridEntry, "color" | "subject">): string {
  return entry.color || entry.subject?.color || "#ddd6ee";
}

/** The name for a narrow cell: the subject's short form when it has one. */
export function cellName(subject: school.Subject | undefined): string {
  return subject?.shortName || subject?.name || "";
}

/** The brush that empties slots instead of painting a subject. */
export const ERASER = "eraser";

/** What a tap on a slot does in edit mode. */
export type Paint =
  | { kind: "put"; subject: school.Subject }
  | { kind: "erase"; entryIds: string[] }
  /** There is no subject to paint with yet: one has to be made first. */
  | { kind: "needSubject" }
  | { kind: "nothing" };

/**
 * A tap on `slot` with `brush` (a subject's ID, or `ERASER`) for weeks of
 * `pattern`: the subject goes in; tapping the class that is there already,
 * or the eraser, empties it (only classes the server has, not ones drawn
 * ahead of its answer).
 */
export function paint(
  slot: Slot | undefined,
  weekday: school.Weekday,
  period: number,
  pattern: school.WeekPattern,
  brush: string | undefined,
  subjects: school.Subject[],
): Paint {
  const inSlot = [slot?.every, slot?.a, slot?.b].filter((entry): entry is GridEntry =>
    Boolean(entry),
  );
  const targets =
    pattern === school.WeekPattern.EVERY
      ? inSlot
      : inSlot.filter((entry) => collides(entry, weekday, period, pattern));
  const saved = targets.filter((entry) => !isPending(entry)).map((entry) => entry.id);
  const subject = subjects.find((item) => item.id === brush);
  const same =
    subject &&
    targets.length === 1 &&
    targets[0]?.subject?.id === subject.id &&
    (targets[0]?.weekPattern || school.WeekPattern.EVERY) === pattern;
  if (brush === ERASER || same)
    return saved.length > 0 ? { kind: "erase", entryIds: saved } : { kind: "nothing" };
  return subject ? { kind: "put", subject } : { kind: "needSubject" };
}

/** A class drawn ahead of the server's answer: its ID is not the server's yet. */
export function isPending(entry: Pick<GridEntry, "id">): boolean {
  return entry.id.startsWith("pending-");
}

/** The class a tap draws before the server answers. */
export function pendingEntry(
  termId: string,
  weekday: school.Weekday,
  period: number,
  weekPattern: school.WeekPattern,
  subject: school.Subject,
): school.TimetableEntry {
  return {
    id: `pending-${weekday}-${period}-${weekPattern}`,
    termId,
    weekday,
    period,
    weekPattern,
    subject,
    teacher: "",
    room: "",
    color: "",
    memo: "",
  } as school.TimetableEntry;
}

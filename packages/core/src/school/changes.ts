import { school } from "@tokuly/api";
import { isYmd } from "./dates";

/**
 * A one-off change to one period of one date (休講, a move, another
 * subject or room, 補講), as its form edits it on every app; the usual
 * timetable stays as it is.
 */
export interface ChangeDraft {
  kind: school.ChangeKind;
  /** REPLACED (optional: the same class elsewhere or with someone else) and EXTRA (required). */
  subjectId: string;
  teacher: string;
  room: string;
  memo: string;
  /** MOVED: where the class goes instead. */
  toDate: string;
  toPeriod: number;
}

/** Whether a period of `day` has a class of the timetable (one moved here is not its own). */
export function periodHasClass(day: school.TimetableDay, period: number): boolean {
  return day.classes.some(
    (item) =>
      item.period === period && item.entryId && item.status !== school.ClassStatus.MOVED_HERE,
  );
}

/** The changes a period can take: a class can be cancelled, moved or replaced; an empty period gets 補講. */
export function changeKinds(hasClass: boolean): school.ChangeKind[] {
  return hasClass
    ? [school.ChangeKind.CANCELLED, school.ChangeKind.MOVED, school.ChangeKind.REPLACED]
    : [school.ChangeKind.EXTRA];
}

/** The `change.*` string of a kind. */
export function changeKindKey(kind: school.ChangeKind): string {
  if (kind === school.ChangeKind.MOVED) return "moved";
  if (kind === school.ChangeKind.REPLACED) return "replaced";
  if (kind === school.ChangeKind.EXTRA) return "extra";
  return "cancelled";
}

/** A new change of a period: cancelled if it has a class, 補講 if it is empty. */
export function newChangeDraft(day: school.TimetableDay, period: number): ChangeDraft {
  const [kind = school.ChangeKind.EXTRA] = changeKinds(periodHasClass(day, period));
  return {
    kind,
    subjectId: "",
    teacher: "",
    room: "",
    memo: "",
    toDate: day.date,
    toPeriod: period,
  };
}

/** Whether a draft can be saved: 補講 needs a subject, a move another slot on a real date. */
export function changeDraftValid(draft: ChangeDraft, date: string, period: number): boolean {
  if (draft.kind === school.ChangeKind.EXTRA) return draft.subjectId !== "";
  if (draft.kind === school.ChangeKind.MOVED)
    return isYmd(draft.toDate) && (draft.toDate !== date || draft.toPeriod !== period);
  return true;
}

/** `CreateTimetableChange` for a draft: only the fields its kind takes. */
export function changeRequest(day: school.TimetableDay, period: number, draft: ChangeDraft) {
  const withClass =
    draft.kind === school.ChangeKind.REPLACED || draft.kind === school.ChangeKind.EXTRA;
  const moved = draft.kind === school.ChangeKind.MOVED;
  return {
    termId: day.termId,
    date: day.date,
    period,
    kind: draft.kind,
    subjectId: withClass ? draft.subjectId : "",
    teacher: withClass ? draft.teacher.trim() : "",
    room: withClass ? draft.room.trim() : "",
    memo: draft.memo.trim(),
    toDate: moved ? draft.toDate : "",
    toPeriod: moved ? draft.toPeriod : 0,
  };
}

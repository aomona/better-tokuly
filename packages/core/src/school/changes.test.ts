import { create, school } from "@tokuly/api";
import { describe, expect, it } from "vitest";
import { changeDraftValid, changeRequest, newChangeDraft, periodHasClass } from "./changes";

const math = create(school.SubjectSchema, { id: "s1", name: "数学" });
const day = create(school.TimetableDaySchema, {
  date: "2026-12-01",
  termId: "t1",
  classes: [
    { period: 1, entryId: "e1", subject: math, status: school.ClassStatus.SCHEDULED },
    { period: 3, changeId: "c1", subject: math, status: school.ClassStatus.MOVED_HERE },
  ],
});

describe("one-day changes", () => {
  it("cancel a period's class, and put 補講 into an empty one", () => {
    expect(periodHasClass(day, 1)).toBe(true);
    // A class moved here is not the period's own.
    expect(periodHasClass(day, 3)).toBe(false);
    expect(newChangeDraft(day, 1).kind).toBe(school.ChangeKind.CANCELLED);
    expect(newChangeDraft(day, 2).kind).toBe(school.ChangeKind.EXTRA);
  });

  it("need a subject for 補講 and another slot for a move", () => {
    const extra = newChangeDraft(day, 2);
    expect(changeDraftValid(extra, day.date, 2)).toBe(false);
    expect(changeDraftValid({ ...extra, subjectId: "s1" }, day.date, 2)).toBe(true);
    const moved = { ...newChangeDraft(day, 1), kind: school.ChangeKind.MOVED };
    expect(changeDraftValid(moved, day.date, 1)).toBe(false);
    expect(changeDraftValid({ ...moved, toPeriod: 4 }, day.date, 1)).toBe(true);
    // The mobile form takes the date as typed text.
    expect(changeDraftValid({ ...moved, toDate: "2026-12-1" }, day.date, 1)).toBe(false);
  });

  it("send only the fields of their kind", () => {
    const draft = {
      ...newChangeDraft(day, 1),
      subjectId: "s1",
      room: " 理科室 ",
      memo: "体育館で",
      toPeriod: 4,
    };
    expect(changeRequest(day, 1, draft)).toEqual({
      termId: "t1",
      date: "2026-12-01",
      period: 1,
      kind: school.ChangeKind.CANCELLED,
      subjectId: "",
      teacher: "",
      room: "",
      memo: "体育館で",
      toDate: "",
      toPeriod: 0,
    });
    expect(changeRequest(day, 1, { ...draft, kind: school.ChangeKind.REPLACED })).toMatchObject({
      subjectId: "s1",
      room: "理科室",
      toPeriod: 0,
    });
    expect(changeRequest(day, 1, { ...draft, kind: school.ChangeKind.MOVED })).toMatchObject({
      toDate: "2026-12-01",
      toPeriod: 4,
      subjectId: "",
    });
  });
});

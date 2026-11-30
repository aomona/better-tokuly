import { school } from "@tokuly/api";
import { describe, expect, it } from "vitest";
import { draftPeriods, newTermDraft, termDraftValid, termFields, termSeason } from "./terms";

const presets = [
  {
    preset: school.LayoutPreset.HIGH_SCHOOL_6,
    layout: { periods: [{ number: 1, startMinute: 520, endMinute: 570 }] },
  },
] as school.LayoutPresetInfo[];

describe("terms", () => {
  it("start from the half year today is in", () => {
    expect(termSeason("2026-05-10")).toEqual({
      first: true,
      schoolYear: 2026,
      endDate: "2026-09-30",
    });
    expect(termSeason("2027-02-01")).toEqual({
      first: false,
      schoolYear: 2026,
      endDate: "2027-03-31",
    });
    const draft = newTermDraft("2026-11-30", "2026年度 後期");
    expect([draft.startDate, draft.endDate, draft.weekdays.length]).toEqual([
      "2026-11-30",
      "2027-03-31",
      5,
    ]);
  });

  it("take their preset's periods until periods are typed", () => {
    const draft = newTermDraft("2026-11-30", "後期");
    expect(draftPeriods(draft, presets)).toEqual([{ start: "08:40", end: "09:30" }]);
    expect(draftPeriods(draft, undefined)).toEqual([]);
    expect(termDraftValid(draft, [])).toBe(false);
    expect(termDraftValid(draft, draftPeriods(draft, presets))).toBe(true);
    expect(termDraftValid({ ...draft, name: " " }, draftPeriods(draft, presets))).toBe(false);
    // A time that does not read keeps the form from saving rather than dropping the period.
    expect(
      termDraftValid(draft, [
        { start: "08:40", end: "09:30" },
        { start: "9:4", end: "10:30" },
      ]),
    ).toBe(false);
  });

  it("become the request's fields, periods with unreadable times left out", () => {
    const draft = newTermDraft("2026-11-30", "後期");
    const fields = termFields(draft, [
      { start: "08:40", end: "09:30" },
      { start: "x", end: "10:30" },
    ]);
    expect(fields.layout.periods).toEqual([{ number: 1, startMinute: 520, endMinute: 570 }]);
    expect(fields.weekADate).toBe("");
    expect(termFields({ ...draft, alternating: true }, []).weekADate).toBe("2026-11-30");
  });
});

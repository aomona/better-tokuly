import { school } from "@tokuly/api";
import { clockInput, isYmd, layoutWeekdays, parseClock, WEEKDAYS } from "./dates";

/**
 * A term as its form edits it, the same on every app: the period times as
 * typed (`HH:MM`), and what a new term starts from.
 */
export interface PeriodDraft {
  start: string;
  end: string;
}

export interface TermDraft {
  name: string;
  startDate: string;
  endDate: string;
  preset: school.LayoutPreset;
  /** Empty with a preset: the preset's periods (`draftPeriods`). */
  periods: PeriodDraft[];
  weekdays: school.Weekday[];
  alternating: boolean;
  weekADate: string;
  holidays: boolean;
  current: boolean;
}

export function toPeriodDrafts(periods: school.Period[]): PeriodDraft[] {
  return periods.map((period) => ({
    start: clockInput(period.startMinute),
    end: clockInput(period.endMinute),
  }));
}

/**
 * The half year `today` is in: the first from April (to September 30), the
 * second from October (to March 31). `schoolYear` is the year it began in,
 * the one its name carries.
 */
export function termSeason(today: string): {
  first: boolean;
  schoolYear: number;
  endDate: string;
} {
  const [year = 1970, month = 1] = today.split("-").map(Number);
  const first = month >= 4 && month <= 9;
  const schoolYear = month >= 4 ? year : year - 1;
  return { first, schoolYear, endDate: first ? `${schoolYear}-09-30` : `${schoolYear + 1}-03-31` };
}

/** A new term from `today` to the end of its half year: high-school periods, Monday to Friday, in use. */
export function newTermDraft(today: string, name: string): TermDraft {
  return {
    name,
    startDate: today,
    endDate: termSeason(today).endDate,
    preset: school.LayoutPreset.HIGH_SCHOOL_6,
    periods: [],
    weekdays: WEEKDAYS.slice(0, 5),
    alternating: false,
    weekADate: today,
    holidays: true,
    current: true,
  };
}

/** The draft of a term there is. */
export function termDraftOf(term: school.Term): TermDraft {
  return {
    name: term.name,
    startDate: term.startDate,
    endDate: term.endDate,
    preset: term.layout?.preset || school.LayoutPreset.CUSTOM,
    periods: toPeriodDrafts(term.layout?.periods ?? []),
    weekdays: layoutWeekdays(term.layout),
    alternating: term.alternatingWeeks,
    weekADate: term.weekADate || term.startDate,
    holidays: term.observePublicHolidays,
    current: term.current,
  };
}

/** The periods a draft has: the ones typed, or its preset's while none are. */
export function draftPeriods(
  draft: TermDraft,
  presets: school.LayoutPresetInfo[] | undefined,
): PeriodDraft[] {
  if (draft.periods.length > 0 || draft.preset === school.LayoutPreset.CUSTOM) return draft.periods;
  return toPeriodDrafts(
    presets?.find((info) => info.preset === draft.preset)?.layout?.periods ?? [],
  );
}

/**
 * Whether a draft can be saved: a name, dates, periods whose times all read
 * (a typo must not drop a period, and its classes with it), a weekday, and
 * week A's date if it alternates.
 */
export function termDraftValid(draft: TermDraft, periods: PeriodDraft[]): boolean {
  return (
    draft.name.trim() !== "" &&
    isYmd(draft.startDate) &&
    isYmd(draft.endDate) &&
    periods.length > 0 &&
    periods.every(
      (period) => parseClock(period.start) !== undefined && parseClock(period.end) !== undefined,
    ) &&
    draft.weekdays.length > 0 &&
    (!draft.alternating || isYmd(draft.weekADate))
  );
}

/** What `CreateTerm` and `UpdateTerm` both take of a draft (periods with unreadable times left out). */
export function termFields(draft: TermDraft, periods: PeriodDraft[]) {
  return {
    name: draft.name,
    startDate: draft.startDate,
    endDate: draft.endDate,
    layout: {
      preset: draft.preset,
      periods: periods.flatMap((period, index) => {
        const startMinute = parseClock(period.start);
        const endMinute = parseClock(period.end);
        return startMinute === undefined || endMinute === undefined
          ? []
          : [{ number: index + 1, startMinute, endMinute }];
      }),
      weekdays: draft.weekdays,
    },
    alternatingWeeks: draft.alternating,
    weekADate: draft.alternating ? draft.weekADate : "",
    observePublicHolidays: draft.holidays,
  };
}

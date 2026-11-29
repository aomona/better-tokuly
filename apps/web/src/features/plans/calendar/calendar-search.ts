/**
 * `/plans/calendar?day=YYYY-MM-DD`. The route tree is in every page's
 * download, so the search keeps a day by its shape only; the screen checks
 * that it is a real day (`parseYmd`) and shows today's month otherwise.
 */
export function calendarSearch(search: Record<string, unknown>): { day?: string } {
  return typeof search.day === "string" && /^\d{4}-\d{2}-\d{2}$/.test(search.day)
    ? { day: search.day }
    : {};
}

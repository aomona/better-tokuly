import { createFileRoute } from "@tanstack/react-router";
import { CalendarScreen } from "#/features/plans/calendar/calendar-screen";
import { calendarSearch } from "#/features/plans/calendar/calendar-search";
import { monthOf, parseYmd, todayYmd } from "#/features/plans/dates";

/** `/plans/calendar?day=YYYY-MM-DD`: the month of that day (today's without it), with the day spelled out. */
export const Route = createFileRoute("/_app/plans/calendar")({
  validateSearch: calendarSearch,
  component: CalendarPage,
});

function CalendarPage() {
  const search = Route.useSearch();
  const navigate = Route.useNavigate();
  const day = search.day && parseYmd(search.day) ? search.day : todayYmd();
  return (
    <CalendarScreen
      month={monthOf(day)}
      day={day}
      onChange={(next) =>
        void navigate({ search: next.day === todayYmd() ? {} : { day: next.day }, replace: true })
      }
    />
  );
}

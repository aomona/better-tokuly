import { Calendar } from "react-native-calendars";
import { INK_ON_BRIGHT, useTheme } from "#/lib/theme";
import { useCalendarLocale } from "../calendar-locale";

/**
 * Candidate days picked on a month page (`react-native-calendars`): a tap
 * adds a day, another takes it out. Days before `today` cannot be chosen,
 * nor the days that are candidates already (`taken`, shown greyed). It
 * opens on the month of the first day picked, or of the first one taken.
 */
export function DayPicker({
  value,
  today,
  taken = [],
  onChange,
}: {
  value: string[];
  today: string;
  taken?: string[];
  onChange(days: string[]): void;
}) {
  const { monthFormat } = useCalendarLocale();
  const { colors } = useTheme();
  const marked = Object.fromEntries([
    ...taken.map((day) => [day, { disabled: true, disableTouchEvent: true }]),
    ...value.map((day) => [
      day,
      { selected: true, selectedColor: colors.lime, selectedTextColor: INK_ON_BRIGHT },
    ]),
  ]);
  return (
    <Calendar
      testID="poll-day-picker"
      initialDate={[...value, ...taken].filter((day) => day >= today).sort()[0] ?? today}
      minDate={today}
      markedDates={marked}
      monthFormat={monthFormat}
      onDayPress={({ dateString }) =>
        onChange(
          value.includes(dateString)
            ? value.filter((day) => day !== dateString)
            : [...value, dateString].sort(),
        )
      }
      theme={{
        calendarBackground: colors.surface,
        dayTextColor: colors.ink,
        monthTextColor: colors.ink,
        textDisabledColor: colors["ink-faint"],
        textSectionTitleColor: colors["ink-soft"],
        todayTextColor: colors.brand,
        arrowColor: colors.brand,
        textMonthFontWeight: "900",
        textDayFontWeight: "700",
      }}
    />
  );
}

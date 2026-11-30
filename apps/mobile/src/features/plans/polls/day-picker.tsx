import { useTranslation } from "react-i18next";
import { Calendar, LocaleConfig } from "react-native-calendars";
import { INK_ON_BRIGHT, useTheme } from "#/lib/theme";

LocaleConfig.locales.ja = {
  monthNames: Array.from({ length: 12 }, (_, month) => `${month + 1}月`),
  monthNamesShort: Array.from({ length: 12 }, (_, month) => `${month + 1}月`),
  dayNames: ["日曜日", "月曜日", "火曜日", "水曜日", "木曜日", "金曜日", "土曜日"],
  dayNamesShort: ["日", "月", "火", "水", "木", "金", "土"],
  today: "今日",
};
LocaleConfig.locales.en = LocaleConfig.locales[""];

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
  const { i18n } = useTranslation();
  const { colors } = useTheme();
  LocaleConfig.defaultLocale = i18n.language.startsWith("ja") ? "ja" : "en";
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
      monthFormat={i18n.language.startsWith("ja") ? "yyyy年 M月" : "MMMM yyyy"}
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

import { school } from "@tokuly/api";
import {
  cellName,
  clock,
  entryColor,
  entryFor,
  type GridEntry,
  inkOn,
  layoutWeekdays,
  type Slot,
  slotKey,
  slots,
  weekdayOf,
} from "@tokuly/core/school";
import { useTranslation } from "react-i18next";
import { Pressable, Text, View } from "react-native";
import { useTheme } from "#/lib/theme";
import { NS, useAccountNow } from "./data";

/**
 * Weekdays across, periods down; today's weekday is marked. A slot shows the
 * class of the chosen weeks; with A/B weeks and no choice, both halves.
 */
export function WeekGrid({
  term,
  entries,
  pattern,
  onCell,
}: {
  term: school.Term;
  entries: school.TimetableEntry[];
  pattern: school.WeekPattern;
  /** Makes the slots buttons; a friend's grid is only looked at. */
  onCell?(weekday: school.Weekday, period: number, slot: Slot | undefined): void;
}) {
  const { t } = useTranslation(NS);
  const { colors } = useTheme();
  const { date: today } = useAccountNow(60_000);
  const todayWeekday = weekdayOf(today);
  const weekdays = layoutWeekdays(term.layout);
  const periods = term.layout?.periods ?? [];
  const bySlot = slots(entries);
  return (
    <View className="gap-1" testID="timetable-grid">
      <View className="flex-row gap-1">
        <View className="w-10" />
        {weekdays.map((weekday) => (
          <Text
            key={weekday}
            className={`flex-1 text-center text-xs font-black ${weekday === todayWeekday ? "text-brand" : "text-ink-soft"}`}
          >
            {t(`weekdays.short.${weekday}`)}
          </Text>
        ))}
      </View>
      {periods.map((period) => (
        <View key={period.number} className="flex-row gap-1">
          <View className="w-10 items-center justify-center">
            <Text className="font-black text-ink">{period.number}</Text>
            <Text className="text-[9px] text-ink-faint">{clock(period.startMinute)}</Text>
          </View>
          {weekdays.map((weekday) => {
            const slot = bySlot.get(slotKey(weekday, period.number));
            const halves =
              term.alternatingWeeks && pattern === school.WeekPattern.EVERY && (slot?.a || slot?.b)
                ? [slot?.a ?? slot?.every, slot?.b ?? slot?.every]
                : [entryFor(slot, pattern)];
            const shownEntries = halves.filter((entry): entry is GridEntry => Boolean(entry));
            const label = t("timetable.slotLabel", {
              weekday: t(`weekdays.short.${weekday}`),
              period: period.number,
            });
            return (
              <Pressable
                key={weekday}
                // Today's column is named for what it is, so a test can paint it whatever the date.
                testID={
                  weekday === todayWeekday
                    ? `timetable-today-${period.number}`
                    : `timetable-cell-${weekday}-${period.number}`
                }
                accessibilityRole={onCell ? "button" : undefined}
                accessibilityLabel={`${label} ${shownEntries.map((entry) => entry.subject?.name ?? "").join("・") || t("timetable.emptySlot")}`}
                disabled={!onCell}
                onPress={() => onCell?.(weekday, period.number, slot)}
                className={`h-14 flex-1 overflow-hidden rounded-xl border-2 ${weekday === todayWeekday ? "border-brand" : "border-line"}`}
                style={{ backgroundColor: colors.surface }}
              >
                {halves.map((entry, index) => (
                  <View
                    key={index}
                    className="flex-1 items-center justify-center px-0.5"
                    style={entry ? { backgroundColor: entryColor(entry) } : undefined}
                  >
                    {entry && (
                      <Text
                        numberOfLines={2}
                        className="text-center text-[11px] font-black"
                        style={{ color: inkOn(entryColor(entry)) }}
                      >
                        {cellName(entry.subject)}
                      </Text>
                    )}
                  </View>
                ))}
              </Pressable>
            );
          })}
        </View>
      ))}
    </View>
  );
}

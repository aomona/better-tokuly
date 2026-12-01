import { plans, toDate } from "@tokuly/api";
import {
  CALENDAR_KINDS,
  calendarKindOf,
  entriesByDay,
  entryTitle,
  formatDay,
  formatMonth,
  formatTime,
  monthOf,
  todayYmd,
} from "@tokuly/core/plans";
import { localized } from "@tokuly/core/quest";
import { router, Stack } from "expo-router";
import { CalendarPlus, ChevronRight, Hourglass } from "lucide-react-native";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { Pressable, Text, View } from "react-native";
import { Calendar } from "react-native-calendars";
import type { MarkedDates } from "react-native-calendars/src/types";
import { Avatar } from "#/components/avatar";
import { Button } from "#/components/button";
import { Page, Spinner } from "#/components/page";
import { webScreenHref } from "#/features/web/handoff";
import { sticker, useTheme } from "#/lib/theme";
import { screenFor } from "#/seams/links";
import { useCalendarLocale } from "../calendar-locale";
import { CountdownSheet } from "../countdowns/countdown-sheet";
import { useCalendar, usePlanZone } from "../data";
import { RsvpChip } from "../parts";

/** Where an entry leads: its screen here (every plans path has one), else the web's. */
const openPath = (path: string) => router.push((screenFor(path) ?? webScreenHref(path)) as never);

/**
 * `/plans/calendar`: the month with everything dated — plans, poll
 * deadlines, countdowns, milestones, friends' birthdays — as coloured dots,
 * the tapped day spelled out under it, and a plan or a countdown on that day.
 */
export function CalendarScreen() {
  const { t, i18n } = useTranslation("plans");
  const { colors } = useTheme();
  const { monthFormat } = useCalendarLocale();
  const zone = usePlanZone();
  const today = todayYmd(zone);
  const [day, setDay] = useState(today);
  const [month, setMonth] = useState(monthOf(today));
  const [counting, setCounting] = useState(false);
  const calendar = useCalendar(month);
  const entries = calendar.data ?? [];
  const byDay = entriesByDay(entries);
  const dayEntries = byDay.get(day) ?? [];

  const marked: MarkedDates = Object.fromEntries(
    [...byDay].map(([date, items]) => [
      date,
      {
        // One dot per kind on the day, at most three.
        dots: [...new Map(items.map((item) => [item.kind, calendarKindOf(item)])).values()]
          .slice(0, 3)
          .map((kind) => ({ key: kind.key, color: colors[kind.color] })),
      },
    ]),
  );
  marked[day] = {
    ...marked[day],
    selected: true,
    selectedColor: colors["brand-soft"],
    selectedTextColor: colors.ink,
  };

  return (
    <Page testID="calendar-screen">
      {/* Back to today, as on the web, in the header: next to the day it would read as its label. */}
      <Stack.Screen
        options={{
          headerRight: () =>
            day !== today ? (
              <Button
                testID="calendar-today"
                variant="secondary"
                size="sm"
                onPress={() => {
                  setDay(today);
                  setMonth(monthOf(today));
                }}
              >
                {t("calendar.today")}
              </Button>
            ) : null,
        }}
      />
      <View className="overflow-hidden rounded-card bg-surface p-2" style={sticker(colors)}>
        <Calendar
          testID="calendar-month"
          key={month}
          initialDate={`${month}-01`}
          markingType="multi-dot"
          markedDates={marked}
          monthFormat={monthFormat}
          onDayPress={({ dateString }) => {
            setDay(dateString);
            setMonth(monthOf(dateString));
          }}
          onMonthChange={({ dateString }) => {
            const next = monthOf(dateString);
            setMonth(next);
            setDay(next === monthOf(today) ? today : `${next}-01`);
          }}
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
        <View
          accessibilityLabel={t("calendar.legend")}
          className="flex-row flex-wrap gap-x-3 gap-y-1 px-2 pt-2 pb-1"
        >
          {Object.values(CALENDAR_KINDS).map((kind) => (
            <View key={kind.key} className="flex-row items-center gap-1">
              <View
                className="size-2 rounded-full"
                style={{ backgroundColor: colors[kind.color] }}
              />
              <Text className="text-xs font-bold text-ink-soft">
                {t(`calendar.kind.${kind.key}`)}
              </Text>
            </View>
          ))}
        </View>
      </View>

      <View testID="calendar-day" className="gap-2">
        <View className="flex-row items-center gap-2 px-1">
          <Text className="text-lg font-black text-ink">
            {formatDay(day, i18n.language, today)}
          </Text>
        </View>
        {calendar.isPending ? (
          <Spinner />
        ) : dayEntries.length === 0 ? (
          <Text className="rounded-card border-2 border-dashed border-line px-4 py-8 text-center text-sm font-bold text-ink-soft">
            {t("calendar.emptyDay")}
          </Text>
        ) : (
          dayEntries.map((entry, index) => {
            const kind = calendarKindOf(entry);
            const start = toDate(entry.startAt);
            const label = entry.title ? localized(entry.label, i18n.language) : "";
            return (
              <Pressable
                key={`${entry.kind}-${entry.refId}-${index}`}
                testID="calendar-entry"
                accessibilityRole="button"
                disabled={!entry.path}
                onPress={() => openPath(entry.path)}
                className="flex-row items-center gap-3 rounded-card bg-surface p-3"
                style={sticker(colors, "sm")}
              >
                <View className="size-12 items-center justify-center rounded-2xl bg-surface-2">
                  <Text className="text-2xl leading-8">{entry.emoji || kind.emoji}</Text>
                </View>
                <View className="flex-1">
                  <Text numberOfLines={1} className="font-black text-ink">
                    {entryTitle(entry, i18n.language)}
                  </Text>
                  <View className="flex-row flex-wrap items-center gap-x-2">
                    <View className="flex-row items-center gap-1">
                      <View
                        className="size-2 rounded-full"
                        style={{ backgroundColor: colors[kind.color] }}
                      />
                      <Text className="text-sm font-bold text-ink-soft">
                        {label || t(`calendar.kind.${kind.key}`)}
                      </Text>
                    </View>
                    <Text className="text-sm font-bold text-ink-soft">
                      {start ? formatTime(start, i18n.language, zone) : t("calendar.allDay")}
                    </Text>
                  </View>
                </View>
                {entry.kind === plans.CalendarEntryKind.PLAN &&
                  entry.rsvp !== plans.Rsvp.UNSPECIFIED && <RsvpChip rsvp={entry.rsvp} />}
                {entry.user && entry.kind !== plans.CalendarEntryKind.PLAN && (
                  <Avatar user={entry.user} size="sm" />
                )}
                {entry.path ? <ChevronRight size={16} color={colors["ink-faint"]} /> : null}
              </Pressable>
            );
          })
        )}
        {day >= today && (
          <View className="flex-row gap-2.5 pt-1">
            <View className="flex-1">
              <Button
                testID="calendar-plan-on-day"
                block
                icon={<CalendarPlus size={18} color={colors["on-brand"]} />}
                onPress={() => router.push(`/plans/new?day=${day}`)}
              >
                {t("calendar.planOnDay")}
              </Button>
            </View>
            <View className="flex-1">
              <Button
                testID="calendar-countdown-on-day"
                variant="secondary"
                block
                icon={<Hourglass size={18} color={colors.ink} />}
                onPress={() => setCounting(true)}
              >
                {t("calendar.countdownOnDay")}
              </Button>
            </View>
          </View>
        )}
        <Text className="px-1 pt-2 text-xs text-ink-faint">
          {t("calendar.monthSummary", {
            month: formatMonth(month, i18n.language),
            count: entries.length,
          })}
        </Text>
      </View>
      {counting && (
        <CountdownSheet
          initialDate={day}
          onClose={() => setCounting(false)}
          onSaved={(countdown) => router.push(`/plans/countdowns/${countdown.id}`)}
        />
      )}
    </Page>
  );
}

import { useQuery } from "@tanstack/react-query";
import { school } from "@tokuly/api";
import {
  dayLabel,
  heatmapWeeks,
  schoolQueries,
  studyTime,
  subjectShare,
  summaryBars,
  weekdayOf,
} from "@tokuly/core/school";
import { useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import { ScrollView, type ScrollViewInstance, Text, View } from "react-native";
import { Spinner } from "#/components/page";
import { Tabs } from "#/components/tabs";
import { INK_ON_BRIGHT, useTheme } from "#/lib/theme";
import { NS, studyClient, useAccountNow } from "./data";
import { SubjectPill } from "./parts";

type PeriodTab = "day" | "week" | "month";
const PERIODS: Record<PeriodTab, school.StatsPeriod> = {
  day: school.StatsPeriod.DAY,
  week: school.StatsPeriod.WEEK,
  month: school.StatsPeriod.MONTH,
};

/** Study time of today, this week or this month: the total, each day as a bar, each subject's share. */
export function Summary() {
  const { t, i18n } = useTranslation(NS);
  const { colors } = useTheme();
  const [tab, setTab] = useState<PeriodTab>("week");
  const { data, isPending } = useQuery(schoolQueries.summary(studyClient, PERIODS[tab]));
  const { date: today } = useAccountNow(60_000);
  const difference = data ? data.totalSeconds - data.previousTotalSeconds : 0;

  return (
    <View testID="school-summary" className="gap-4 rounded-card bg-surface p-4">
      <Tabs
        testID="summary-period"
        value={tab}
        onChange={setTab}
        items={[
          { value: "day", label: t("study.period.day") },
          { value: "week", label: t("study.period.week") },
          { value: "month", label: t("study.period.month") },
        ]}
      />
      {isPending || !data ? (
        <Spinner />
      ) : (
        <>
          <View className="flex-row items-end gap-3">
            <View className="flex-1">
              <Text testID="summary-total" className="text-xl font-black text-ink">
                {studyTime(data.totalSeconds, i18n.language)}
              </Text>
              <Text className="text-xs font-bold text-ink-soft">
                {t(`study.periodTotal.${tab}`)}
              </Text>
            </View>
            {(data.previousTotalSeconds > 0 || data.totalSeconds > 0) && (
              <Text
                className={`overflow-hidden rounded-full px-2.5 py-1 text-xs font-black ${difference >= 0 ? "bg-lime" : "bg-surface-3 text-ink-soft"}`}
                style={difference >= 0 ? { color: INK_ON_BRIGHT } : undefined}
              >
                {t(`study.versus.${tab}`)} {difference >= 0 ? "+" : "−"}
                {studyTime(Math.abs(difference), i18n.language)}
              </Text>
            )}
          </View>
          {data.days.length > 1 && (
            <View accessibilityLabel={t("study.byDay")} className="h-28 flex-row items-end gap-1">
              {summaryBars(data.days).map((day) => (
                <View
                  key={day.date}
                  accessible
                  accessibilityLabel={`${dayLabel(day.date, i18n.language)} ${studyTime(day.seconds, i18n.language)}`}
                  className="h-full flex-1 items-center justify-end gap-1"
                >
                  {/* The bar's own space: its height is a share of what the weekday leaves. */}
                  <View className="w-full flex-1 items-center justify-end">
                    <View
                      className={`w-full max-w-8 rounded-t-md ${
                        day.seconds > 0
                          ? `border-2 border-b-0 border-ink ${day.date === today ? "bg-lime" : "bg-brand"}`
                          : "h-0.5 bg-surface-3"
                      }`}
                      style={day.seconds > 0 ? { height: `${day.percent}%` } : undefined}
                    />
                  </View>
                  {data.days.length <= 7 && (
                    <Text
                      className={`text-[10px] font-black ${day.date === today ? "text-ink" : "text-ink-faint"}`}
                    >
                      {t(`weekdays.short.${weekdayOf(day.date)}`)}
                    </Text>
                  )}
                </View>
              ))}
            </View>
          )}
          {data.subjects.length > 0 ? (
            <View accessibilityLabel={t("study.bySubject")} className="gap-2">
              {data.subjects.map((item) => (
                <View key={item.subject?.id ?? "none"} className="flex-row items-center gap-2">
                  <View className="max-w-[40%]">
                    <SubjectPill subject={item.subject} />
                  </View>
                  <View className="h-2.5 flex-1 overflow-hidden rounded-full bg-surface-3">
                    <View
                      className="h-full rounded-full"
                      style={{
                        width: `${subjectShare(item.seconds, data.totalSeconds)}%`,
                        backgroundColor: item.subject?.color ?? colors["ink-faint"],
                      }}
                    />
                  </View>
                  <Text className="w-20 text-right text-sm font-bold text-ink">
                    {studyTime(item.seconds, i18n.language)}
                  </Text>
                </View>
              ))}
            </View>
          ) : (
            <Text className="text-sm text-ink-soft">{t("study.noTime")}</Text>
          )}
        </>
      )}
    </View>
  );
}

const LEVELS = ["bg-surface-3", "bg-brand/25", "bg-brand/50", "bg-brand/75", "bg-brand"];

/**
 * A year of study as a calendar of small squares, one column per week
 * (Monday on top), darker for longer days; it opens on the newest weeks.
 */
export function Heatmap() {
  const { t, i18n } = useTranslation(NS);
  const { data, isPending, isError } = useQuery(schoolQueries.heatmap(studyClient));
  const scroller = useRef<ScrollViewInstance>(null);
  if (isPending) return <Spinner />;
  if (isError || !data)
    return (
      <Text className="rounded-card bg-surface-2 px-4 py-5 text-center text-sm font-bold text-ink-soft">
        {t("heatmap.notShared")}
      </Text>
    );

  return (
    <View testID="school-heatmap" className="gap-3 rounded-card bg-surface p-4">
      <Text className="text-sm font-bold text-ink-soft">
        {t("heatmap.total", {
          time: studyTime(data.totalSeconds, i18n.language),
          days: data.days.length,
        })}
      </Text>
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        ref={scroller}
        // The newest weeks are at the end: start there.
        onContentSizeChange={() => scroller.current?.scrollToEnd({ animated: false })}
        accessibilityLabel={t("heatmap.title")}
      >
        <View className="flex-row gap-[3px]">
          {heatmapWeeks(data).map((week) => (
            <View key={week.monday} className="gap-[3px]">
              <Text className="h-3 text-[9px] font-bold leading-3 text-ink-faint">
                {week.month ?? ""}
              </Text>
              {week.days.map((day) =>
                day.inRange ? (
                  <View
                    key={day.date}
                    accessible
                    accessibilityRole="image"
                    accessibilityLabel={`${dayLabel(day.date, i18n.language)} ${studyTime(day.seconds, i18n.language)}`}
                    className={`size-3.5 rounded-[4px] ${LEVELS[day.level]}`}
                  />
                ) : (
                  <View key={day.date} className="size-3.5" />
                ),
              )}
            </View>
          ))}
        </View>
      </ScrollView>
      <View className="flex-row items-center justify-end gap-1">
        <Text className="text-[11px] font-bold text-ink-faint">{t("heatmap.less")}</Text>
        {LEVELS.map((className) => (
          <View key={className} className={`size-3 rounded-[3px] ${className}`} />
        ))}
        <Text className="text-[11px] font-bold text-ink-faint">{t("heatmap.more")}</Text>
      </View>
    </View>
  );
}

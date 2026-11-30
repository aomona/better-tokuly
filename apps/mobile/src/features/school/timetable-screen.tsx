import { useMutation, useQueryClient } from "@tanstack/react-query";
import { school } from "@tokuly/api";
import {
  cellName,
  clock,
  collides,
  ERASER,
  entryColor,
  entryFor,
  type GridEntry,
  inkOn,
  layoutWeekdays,
  paint,
  pendingEntry,
  refreshSchool,
  type Slot,
  schoolKeys,
  slotKey,
  slots,
  weekdayOf,
} from "@tokuly/core/school";
import { router } from "expo-router";
import { Eraser, Plus } from "lucide-react-native";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { Alert, Pressable, ScrollView, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { Button } from "#/components/button";
import { EmptyState, ErrorNote, Row, Section, Spinner } from "#/components/page";
import { errorMessage } from "#/lib/errors";
import { sticker, useTheme } from "#/lib/theme";
import {
  asAccount,
  NS,
  timetableClient,
  useAccountNow,
  useSubjects,
  useTerm,
  useTerms,
} from "./data";
import { EntrySheet } from "./entry-sheet";

type TermData = school.GetTermResponse;

/**
 * `/school/timetable`: the caller's week. Looking at it, a class opens its
 * details; in edit mode a subject is picked once and painted into as many
 * slots as are tapped (tapping it again, or the eraser, empties a slot).
 * What a tap does is `@tokuly/core/school`'s `paint`, as on the web.
 */
export function TimetableScreen() {
  const { t } = useTranslation(NS);
  const queryClient = useQueryClient();
  const terms = useTerms();
  const [termId, setTermId] = useState<string | undefined>(undefined);
  const termList = terms.data ?? [];
  const shown =
    termList.find((term) => term.id === termId) ??
    termList.find((term) => term.current) ??
    termList[0];
  const detail = useTerm(shown?.id);
  const subjects = useSubjects();
  const [editing, setEditing] = useState(false);
  const [brush, setBrush] = useState<string | undefined>(undefined);
  const [pattern, setPattern] = useState<school.WeekPattern>(school.WeekPattern.EVERY);
  const [opened, setOpened] = useState<GridEntry | undefined>(undefined);

  const term = detail.data?.term ?? shown;
  const entries = detail.data?.entries ?? [];
  const activePattern = term?.alternatingWeeks ? pattern : school.WeekPattern.EVERY;
  const subjectList = subjects.data ?? [];
  const activeBrush = brush ?? subjectList[0]?.id;

  /** Changes the cached grid right away; the server's answer follows. */
  const patch = (
    key: string,
    change: (entries: school.TimetableEntry[]) => school.TimetableEntry[],
  ) =>
    queryClient.setQueryData<TermData>(schoolKeys.term(key), (current) =>
      current ? { ...current, entries: change(current.entries) } : current,
    );
  const settle = (key: string) => {
    // Several taps in a row: the grid is asked for again after the last one.
    if (queryClient.isMutating({ mutationKey: PAINT }) <= 1)
      void queryClient.invalidateQueries({ queryKey: schoolKeys.term(key) });
    void queryClient.invalidateQueries({
      queryKey: ["school", "timetable"],
      predicate: (query) => query.queryKey[2] !== "term",
    });
  };
  const failed = (error: unknown) => Alert.alert(errorMessage(error, { namespace: NS }));

  const put = useMutation({
    mutationKey: PAINT,
    mutationFn: (input: PutInput) =>
      asAccount(() =>
        timetableClient().putTimetableEntries({
          termId: input.termId,
          entries: [
            {
              weekday: input.weekday,
              period: input.period,
              weekPattern: input.weekPattern,
              subjectId: input.subject.id,
            },
          ],
        }),
      ),
    onMutate: async (input) => {
      // A refetch on its way would paint the old grid over this tap.
      await queryClient.cancelQueries({ queryKey: schoolKeys.term(input.termId) });
      const drawn = pendingEntry(
        input.termId,
        input.weekday,
        input.period,
        input.weekPattern,
        input.subject,
      );
      const displaced = (
        queryClient.getQueryData<TermData>(schoolKeys.term(input.termId))?.entries ?? []
      ).filter((entry) => collides(entry, input.weekday, input.period, input.weekPattern));
      patch(input.termId, (current) => [
        ...current.filter((entry) => !displaced.includes(entry)),
        drawn,
      ]);
      return { displaced, drawnId: drawn.id };
    },
    // The saved class takes the place of the drawn one, so it can be tapped away at once.
    onSuccess: (answer, input) => {
      if (!answer) return;
      patch(input.termId, (current) => [
        ...current.filter(
          (entry) =>
            !collides(entry, input.weekday, input.period, input.weekPattern) &&
            !answer.replacedEntryIds.includes(entry.id),
        ),
        ...answer.entries,
      ]);
    },
    // Only this tap is taken back, so taps made since stay on the grid.
    onError: (error, input, context) => {
      if (context)
        patch(input.termId, (current) => [
          ...current.filter((entry) => entry.id !== context.drawnId),
          ...context.displaced.filter((entry) => !current.includes(entry)),
        ]);
      failed(error);
    },
    onSettled: (_answer, _error, input) => settle(input.termId),
  });
  const erase = useMutation({
    mutationKey: PAINT,
    mutationFn: (input: { termId: string; entryIds: string[] }) =>
      asAccount(() => timetableClient().deleteTimetableEntries(input)),
    onMutate: async (input) => {
      await queryClient.cancelQueries({ queryKey: schoolKeys.term(input.termId) });
      const removed = (
        queryClient.getQueryData<TermData>(schoolKeys.term(input.termId))?.entries ?? []
      ).filter((entry) => input.entryIds.includes(entry.id));
      patch(input.termId, (current) => current.filter((entry) => !removed.includes(entry)));
      return { removed };
    },
    onError: (error, input, context) => {
      if (context)
        patch(input.termId, (current) => [
          ...current,
          ...context.removed.filter((entry) => !current.some((other) => other.id === entry.id)),
        ]);
      failed(error);
    },
    onSettled: (_answer, _error, input) => settle(input.termId),
  });

  const onCell = (weekday: school.Weekday, period: number, slot: Slot | undefined) => {
    if (!term) return;
    if (!editing) {
      const entry = entryFor(slot, activePattern) ?? slot?.a ?? slot?.b;
      if (entry) setOpened(entry);
      else setEditing(true);
      return;
    }
    const action = paint(slot, weekday, period, activePattern, activeBrush, subjectList);
    if (action.kind === "erase") erase.mutate({ termId: term.id, entryIds: action.entryIds });
    if (action.kind === "needSubject") router.push("/school/subject");
    if (action.kind === "put")
      put.mutate({
        termId: term.id,
        weekday,
        period,
        weekPattern: activePattern,
        subject: action.subject,
      });
  };

  if (terms.isPending) return <Spinner />;
  if (terms.isError) return <ErrorNote>{errorMessage(terms.error, { namespace: NS })}</ErrorNote>;
  if (!term)
    return (
      <SafeAreaView edges={["bottom"]} className="flex-1 bg-bg">
        <EmptyState
          emoji="🗓️"
          title={t("timetable.empty")}
          body={t("mobile:school.timetableEmptyBody")}
          action={
            <Button testID="timetable-create-term" onPress={() => router.push("/school/term")}>
              {t("terms.create")}
            </Button>
          }
        />
      </SafeAreaView>
    );

  return (
    <SafeAreaView edges={["bottom"]} className="flex-1 bg-bg">
      <ScrollView testID="timetable" contentContainerClassName="gap-4 px-4 pt-4 pb-12">
        <View className="flex-row items-center gap-2">
          <Text className="flex-1 text-xl font-black text-ink" numberOfLines={1}>
            {term.name}
          </Text>
          <Button
            testID="timetable-edit"
            size="sm"
            variant={editing ? "primary" : "secondary"}
            onPress={() => setEditing(!editing)}
          >
            {editing ? t("timetable.done") : t("timetable.edit")}
          </Button>
        </View>
        {termList.length > 1 && (
          <TermChips terms={termList} chosen={term.id} onChoose={setTermId} />
        )}
        {editing && (
          <Brushes
            subjects={subjectList}
            brush={activeBrush}
            onBrush={setBrush}
            pattern={term.alternatingWeeks ? pattern : undefined}
            onPattern={setPattern}
          />
        )}
        {detail.isPending ? (
          <Spinner />
        ) : (
          <Grid term={term} entries={entries} pattern={activePattern} onCell={onCell} />
        )}
        {!editing && entries.length === 0 && !detail.isPending && (
          <Text className="px-1 text-center text-sm text-ink-soft">{t("timetable.emptyGrid")}</Text>
        )}
        <Section>
          <Row
            testID="timetable-edit-term"
            label={t("terms.edit")}
            onPress={() => router.push({ pathname: "/school/term", params: { termId: term.id } })}
          />
          <Row
            testID="timetable-add-subject"
            label={t("subjects.add")}
            onPress={() => router.push("/school/subject")}
          />
          <Row
            testID="timetable-new-term"
            label={t("terms.create")}
            onPress={() => router.push("/school/term")}
          />
        </Section>
      </ScrollView>
      <EntrySheet
        entry={opened}
        termId={term.id}
        onClose={() => setOpened(undefined)}
        onChanged={() => refreshSchool(queryClient, "timetable")}
      />
    </SafeAreaView>
  );
}

const PAINT = ["school", "timetable", "paint"] as const;

interface PutInput {
  termId: string;
  weekday: school.Weekday;
  period: number;
  weekPattern: school.WeekPattern;
  subject: school.Subject;
}

/** The terms to switch between, the shown one marked. */
function TermChips({
  terms,
  chosen,
  onChoose,
}: {
  terms: school.Term[];
  chosen: string;
  onChoose(termId: string): void;
}) {
  const { colors } = useTheme();
  return (
    <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerClassName="gap-2">
      {terms.map((term) => {
        const on = term.id === chosen;
        return (
          <Pressable
            key={term.id}
            accessibilityRole="radio"
            accessibilityState={{ selected: on }}
            onPress={() => onChoose(term.id)}
            className={`h-9 justify-center rounded-full px-4 ${on ? "bg-ink" : "bg-surface"}`}
            style={on ? sticker(colors, "sm") : undefined}
          >
            <Text className={`font-bold ${on ? "text-surface" : "text-ink"}`}>{term.name}</Text>
          </Pressable>
        );
      })}
    </ScrollView>
  );
}

/** The subject to paint with (or the eraser), and in a term with A/B weeks which weeks. */
function Brushes({
  subjects,
  brush,
  onBrush,
  pattern,
  onPattern,
}: {
  subjects: school.Subject[];
  brush: string | undefined;
  onBrush(brush: string): void;
  /** Unset: the term has no A/B weeks. */
  pattern: school.WeekPattern | undefined;
  onPattern(pattern: school.WeekPattern): void;
}) {
  const { t } = useTranslation(NS);
  const { colors } = useTheme();
  const chip = (on: boolean) =>
    `h-10 flex-row items-center gap-1.5 rounded-full border-2 px-3 ${on ? "border-ink" : "border-transparent"}`;
  return (
    <View className="gap-2">
      <Text className="px-1 text-sm text-ink-soft">{t("timetable.editHint")}</Text>
      <View className="flex-row flex-wrap gap-2" accessibilityLabel={t("timetable.brush")}>
        {subjects.map((subject) => {
          const on = subject.id === brush;
          return (
            <Pressable
              key={subject.id}
              testID={`timetable-brush-${subject.name}`}
              accessibilityRole="radio"
              accessibilityState={{ selected: on }}
              onPress={() => onBrush(subject.id)}
              className={chip(on)}
              style={[
                { backgroundColor: subject.color || colors["surface-2"] },
                on ? sticker(colors, "sm") : null,
              ]}
            >
              <Text className="font-bold" style={{ color: inkOn(subject.color || "#ffffff") }}>
                {subject.emoji ? `${subject.emoji} ` : ""}
                {subject.name}
              </Text>
            </Pressable>
          );
        })}
        <Pressable
          testID="timetable-eraser"
          accessibilityRole="radio"
          accessibilityState={{ selected: brush === ERASER }}
          onPress={() => onBrush(ERASER)}
          className={`${chip(brush === ERASER)} bg-surface`}
        >
          <Eraser size={16} color={colors.ink} />
          <Text className="font-bold text-ink">{t("timetable.eraser")}</Text>
        </Pressable>
        <Pressable
          testID="timetable-brush-new"
          accessibilityRole="button"
          onPress={() => router.push("/school/subject")}
          className={`${chip(false)} bg-surface`}
        >
          <Plus size={16} color={colors.ink} />
          <Text className="font-bold text-ink">{t("subjects.add")}</Text>
        </Pressable>
      </View>
      {pattern !== undefined && (
        <View className="flex-row gap-2" accessibilityLabel={t("timetable.pattern")}>
          {(
            [
              [school.WeekPattern.EVERY, "timetable.everyWeek"],
              [school.WeekPattern.A, "timetable.weekA"],
              [school.WeekPattern.B, "timetable.weekB"],
            ] as const
          ).map(([value, label]) => (
            <Pressable
              key={value}
              accessibilityRole="radio"
              accessibilityState={{ selected: value === pattern }}
              onPress={() => onPattern(value)}
              className={`h-9 flex-1 items-center justify-center rounded-full ${value === pattern ? "bg-ink" : "bg-surface"}`}
            >
              <Text className={`font-bold ${value === pattern ? "text-surface" : "text-ink"}`}>
                {t(label)}
              </Text>
            </Pressable>
          ))}
        </View>
      )}
    </View>
  );
}

/**
 * Weekdays across, periods down; today's weekday is marked. A slot shows the
 * class of the chosen weeks; with A/B weeks and no choice, both halves.
 */
function Grid({
  term,
  entries,
  pattern,
  onCell,
}: {
  term: school.Term;
  entries: school.TimetableEntry[];
  pattern: school.WeekPattern;
  onCell(weekday: school.Weekday, period: number, slot: Slot | undefined): void;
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
                accessibilityRole="button"
                accessibilityLabel={`${label} ${shownEntries.map((entry) => entry.subject?.name ?? "").join("・") || t("timetable.emptySlot")}`}
                onPress={() => onCell(weekday, period.number, slot)}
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

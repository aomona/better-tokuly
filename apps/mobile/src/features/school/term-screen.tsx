import { useMutation, useQueryClient } from "@tanstack/react-query";
import { school } from "@tokuly/api";
import {
  clockInput,
  draftPeriods,
  newTermDraft,
  type PeriodDraft,
  parseClock,
  refreshSchool,
  type TermDraft,
  termDraftOf,
  termDraftValid,
  termFields,
  termSeason,
  toPeriodDrafts,
  WEEKDAYS,
} from "@tokuly/core/school";
import { router, useLocalSearchParams } from "expo-router";
import { Minus, Plus } from "lucide-react-native";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { Alert, Pressable, Text, TextInput, View } from "react-native";
import { Button } from "#/components/button";
import { ChoiceRow, SwitchRow } from "#/components/form-rows";
import { IconButton } from "#/components/icon-button";
import { Page, Section, Spinner } from "#/components/page";
import { TextField } from "#/components/text-field";
import { errorMessage } from "#/lib/errors";
import { sticker, useTheme } from "#/lib/theme";
import { asAccount, NS, timetableClient, useAccountNow, usePresets, useTerms } from "./data";

/**
 * `/school/term` (`?termId=` to change one): a term's name and dates, the
 * period times (from a preset or typed), the weekdays with classes, A/B
 * weeks, public holidays, and whether it is the term in use. The draft and
 * the request are `@tokuly/core/school`'s, as on the web.
 */
export function TermScreen() {
  const { termId } = useLocalSearchParams<{ termId?: string }>();
  const terms = useTerms();
  const { date: today } = useAccountNow(60_000);
  const { t } = useTranslation(NS);
  if (termId && terms.isPending) return <Spinner />;
  const term = termId ? terms.data?.find((item) => item.id === termId) : undefined;
  const season = termSeason(today);
  const start = term
    ? termDraftOf(term)
    : newTermDraft(
        today,
        t(season.first ? "terms.defaultFirst" : "terms.defaultSecond", { year: season.schoolYear }),
      );
  return <TermForm term={term} start={start} />;
}

function TermForm({ term, start }: { term: school.Term | undefined; start: TermDraft }) {
  const { t, i18n } = useTranslation(NS);
  const { colors } = useTheme();
  const queryClient = useQueryClient();
  const presets = usePresets();
  const [draft, setDraft] = useState(start);
  const update = (patch: Partial<TermDraft>) => setDraft({ ...draft, ...patch });
  const periods = draftPeriods(draft, presets.data);
  const setPeriods = (next: PeriodDraft[]) =>
    update({ periods: next, preset: school.LayoutPreset.CUSTOM });
  const failed = (error: unknown) => Alert.alert(errorMessage(error, { namespace: NS }));

  const save = useMutation({
    mutationFn: () => {
      const fields = termFields(draft, periods);
      return asAccount(async () => {
        if (!term)
          return {
            ...(await timetableClient().createTerm({ ...fields, current: draft.current })),
            removedEntryCount: 0,
          };
        return timetableClient().updateTerm({
          termId: term.id,
          ...fields,
          ...(draft.current && !term.current ? { current: true } : {}),
        });
      });
    },
    onSuccess: (answer) => {
      if (!answer) return;
      if (answer.removedEntryCount > 0)
        Alert.alert(t("terms.removedEntries", { count: answer.removedEntryCount }));
      refreshSchool(queryClient, "timetable");
      router.back();
    },
    onError: failed,
  });
  const remove = useMutation({
    mutationFn: () => asAccount(() => timetableClient().deleteTerm({ termId: term?.id ?? "" })),
    onSuccess: (answer) => {
      if (!answer) return;
      refreshSchool(queryClient, "timetable");
      router.back();
    },
    onError: failed,
  });
  const confirmRemove = () =>
    Alert.alert(t("terms.deleteTitle", { name: term?.name }), t("terms.deleteBody"), [
      { text: t("common:actions.cancel"), style: "cancel" },
      { text: t("common:actions.delete"), style: "destructive", onPress: () => remove.mutate() },
    ]);

  const named = (text: { ja?: string; en?: string } | undefined) =>
    (i18n.language.startsWith("ja") ? text?.ja : text?.en) || text?.ja || "";
  const presetChoices = [
    ...(presets.data ?? []).map((info) => ({
      value: String(info.preset),
      label: named(info.name),
      hint: named(info.description) || undefined,
    })),
    { value: String(school.LayoutPreset.CUSTOM), label: t("terms.custom") },
  ];
  const lastLength =
    (parseClock(periods.at(-1)?.end ?? "") ?? 50) - (parseClock(periods.at(-1)?.start ?? "") ?? 0);

  return (
    <Page testID="term-form">
      <TextField
        testID="term-name"
        label={t("terms.name")}
        value={draft.name}
        maxLength={40}
        onChangeText={(name) => update({ name })}
      />
      <View className="flex-row gap-3">
        <View className="flex-1">
          <TextField
            testID="term-start"
            label={t("terms.start")}
            value={draft.startDate}
            placeholder="2026-04-06"
            keyboardType="numbers-and-punctuation"
            maxLength={10}
            onChangeText={(startDate) => update({ startDate })}
          />
        </View>
        <View className="flex-1">
          <TextField
            testID="term-end"
            label={t("terms.end")}
            value={draft.endDate}
            placeholder="2026-09-30"
            keyboardType="numbers-and-punctuation"
            maxLength={10}
            onChangeText={(endDate) => update({ endDate })}
          />
        </View>
      </View>
      <Section>
        <ChoiceRow
          testID="term-preset"
          label={t("terms.layout")}
          value={String(draft.preset)}
          choices={presetChoices}
          onChange={(value) => {
            const preset = Number(value) as school.LayoutPreset;
            const chosen = presets.data?.find((info) => info.preset === preset);
            update({
              preset,
              periods:
                preset === school.LayoutPreset.CUSTOM
                  ? periods
                  : toPeriodDrafts(chosen?.layout?.periods ?? []),
            });
          }}
        />
      </Section>
      <View className="gap-1.5">
        <Text className="px-1 text-sm font-bold text-ink-soft">{t("terms.periods")}</Text>
        {periods.map((period, index) => (
          <View key={index} className="flex-row items-center gap-2">
            <Text className="w-6 text-center font-black text-ink">{index + 1}</Text>
            <ClockInput
              label={t("terms.periodStart", { period: index + 1 })}
              value={period.start}
              onChange={(value) =>
                setPeriods(
                  periods.map((item, at) => (at === index ? { ...item, start: value } : item)),
                )
              }
            />
            <Text className="text-ink-faint">〜</Text>
            <ClockInput
              label={t("terms.periodEnd", { period: index + 1 })}
              value={period.end}
              onChange={(value) =>
                setPeriods(
                  periods.map((item, at) => (at === index ? { ...item, end: value } : item)),
                )
              }
            />
            <IconButton
              label={t("terms.removePeriod", { period: index + 1 })}
              icon={<Minus size={18} color={colors.ink} />}
              onPress={() => setPeriods(periods.filter((_, at) => at !== index))}
            />
          </View>
        ))}
        <Button
          testID="term-add-period"
          variant="ghost"
          size="sm"
          icon={<Plus size={16} color={colors.ink} />}
          onPress={() => {
            // The next period starts ten minutes after the last one ends, as long as it.
            const last = parseClock(periods.at(-1)?.end ?? "08:40") ?? 520;
            const begins = periods.length > 0 ? last + 10 : last;
            setPeriods([
              ...periods,
              {
                start: clockInput(begins),
                end: clockInput(Math.min(begins + (lastLength > 0 ? lastLength : 50), 24 * 60 - 1)),
              },
            ]);
          }}
        >
          {t("terms.addPeriod")}
        </Button>
      </View>
      <View className="gap-1.5">
        <Text className="px-1 text-sm font-bold text-ink-soft">{t("terms.weekdays")}</Text>
        <View className="flex-row gap-1.5">
          {WEEKDAYS.map((weekday) => {
            const on = draft.weekdays.includes(weekday);
            return (
              <Pressable
                key={weekday}
                testID={`term-weekday-${weekday}`}
                accessibilityRole="checkbox"
                accessibilityState={{ checked: on }}
                accessibilityLabel={t(`weekdays.long.${weekday}`)}
                onPress={() =>
                  update({
                    weekdays: on
                      ? draft.weekdays.filter((day) => day !== weekday)
                      : WEEKDAYS.filter((day) => day === weekday || draft.weekdays.includes(day)),
                  })
                }
                className={`h-10 flex-1 items-center justify-center rounded-full ${on ? "bg-ink" : "bg-surface"}`}
                style={on ? sticker(colors, "sm") : undefined}
              >
                <Text className={`font-black ${on ? "text-surface" : "text-ink-soft"}`}>
                  {t(`weekdays.short.${weekday}`)}
                </Text>
              </Pressable>
            );
          })}
        </View>
      </View>
      <Section>
        <SwitchRow
          testID="term-holidays"
          label={t("terms.holidays")}
          hint={t("terms.holidaysHint")}
          value={draft.holidays}
          onChange={(holidays) => update({ holidays })}
        />
        <SwitchRow
          testID="term-alternating"
          label={t("terms.alternating")}
          hint={t("terms.alternatingHint")}
          value={draft.alternating}
          onChange={(alternating) => update({ alternating })}
        />
        {!term?.current && (
          <SwitchRow
            testID="term-current"
            label={t("terms.current")}
            hint={t("terms.currentHint")}
            value={draft.current}
            onChange={(current) => update({ current })}
          />
        )}
      </Section>
      {draft.alternating && (
        <TextField
          testID="term-week-a"
          label={t("terms.weekADate")}
          hint={t("terms.weekADateHint")}
          value={draft.weekADate}
          keyboardType="numbers-and-punctuation"
          maxLength={10}
          onChangeText={(weekADate) => update({ weekADate })}
        />
      )}
      <Button
        testID="term-save"
        block
        size="lg"
        loading={save.isPending}
        disabled={!termDraftValid(draft, periods) || remove.isPending}
        onPress={() => save.mutate()}
      >
        {term ? t("mobile:school.saveTerm") : t("terms.createAction")}
      </Button>
      {term && (
        <Button
          testID="term-delete"
          block
          variant="ghost"
          loading={remove.isPending}
          disabled={save.isPending}
          onPress={confirmRemove}
        >
          {t("mobile:school.deleteTerm")}
        </Button>
      )}
    </Page>
  );
}

/** A time of day as `HH:MM`, typed. */
function ClockInput({
  label,
  value,
  onChange,
}: {
  label: string;
  value: string;
  onChange(value: string): void;
}) {
  const { colors } = useTheme();
  const readable = parseClock(value) !== undefined;
  return (
    <TextInput
      accessibilityLabel={label}
      value={value}
      onChangeText={onChange}
      placeholder="08:40"
      placeholderTextColor={colors["ink-faint"]}
      keyboardType="numbers-and-punctuation"
      maxLength={5}
      textAlignVertical="center"
      className={`h-12 flex-1 rounded-control border-2 bg-surface px-3 py-0 text-center text-base font-bold text-ink ${readable ? "border-line" : "border-danger"}`}
    />
  );
}

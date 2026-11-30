import { useMutation, useQueryClient } from "@tanstack/react-query";
import { school } from "@tokuly/api";
import {
  type ChangeDraft,
  changeDraftValid,
  changeKindKey,
  changeKinds,
  changeRequest,
  classStatusKey,
  dayLabel,
  newChangeDraft,
  periodHasClass,
  refreshSchool,
} from "@tokuly/core/school";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { Alert, Pressable, ScrollView, Text, View } from "react-native";
import { Button } from "#/components/button";
import { Sheet } from "#/components/sheet";
import { TextField } from "#/components/text-field";
import { errorMessage } from "#/lib/errors";
import { sticker, useTheme } from "#/lib/theme";
import { asAccount, NS, timetableClient, useSubjects } from "./data";

/**
 * One period of one date, opened from the day's classes: a one-off change
 * (休講, a move, another subject or room, 補講), or a change made before
 * taken back. The usual timetable stays as it is. The draft and its
 * request are `@tokuly/core/school`'s, as on the web.
 */
export function ChangeSheet({
  day,
  period,
  onClose,
}: {
  day: school.TimetableDay;
  /** Unset: closed. */
  period: number | undefined;
  onClose(): void;
}) {
  return (
    <Sheet visible={period !== undefined} onClose={onClose} testID="school-change">
      {period !== undefined && (
        // Another period is another form.
        <ChangeForm key={`${day.date}-${period}`} day={day} period={period} onDone={onClose} />
      )}
    </Sheet>
  );
}

function ChangeForm({
  day,
  period,
  onDone,
}: {
  day: school.TimetableDay;
  period: number;
  onDone(): void;
}) {
  const { t, i18n } = useTranslation(NS);
  const queryClient = useQueryClient();
  const subjects = useSubjects();
  const [draft, setDraft] = useState(() => newChangeDraft(day, period));
  const update = (patch: Partial<ChangeDraft>) => setDraft({ ...draft, ...patch });
  const changes = day.classes.filter((item) => item.period === period && item.changeId);
  const failed = (error: unknown) => Alert.alert(errorMessage(error, { namespace: NS }));
  const done = (answer: unknown) => {
    if (!answer) return;
    refreshSchool(queryClient, "timetable");
    onDone();
  };
  const save = useMutation({
    mutationFn: () =>
      asAccount(() => timetableClient().createTimetableChange(changeRequest(day, period, draft))),
    onSuccess: done,
    onError: failed,
  });
  const undo = useMutation({
    mutationFn: (changeId: string) =>
      asAccount(() => timetableClient().deleteTimetableChange({ changeId })),
    onSuccess: done,
    onError: failed,
  });
  const kinds = changeKinds(periodHasClass(day, period));
  const withClass =
    draft.kind === school.ChangeKind.REPLACED || draft.kind === school.ChangeKind.EXTRA;

  return (
    <ScrollView contentContainerClassName="gap-4 pb-4" keyboardShouldPersistTaps="handled">
      <View className="gap-0.5">
        <Text className="text-xl font-black text-ink">
          {t("change.title", { date: dayLabel(day.date, i18n.language), period })}
        </Text>
        <Text className="text-sm text-ink-soft">{t("change.lead")}</Text>
      </View>
      {changes.map((item) => (
        <View
          key={item.changeId}
          className="flex-row items-center gap-3 rounded-2xl bg-surface-2 px-3 py-2"
        >
          <Text className="flex-1 text-sm font-bold text-ink" numberOfLines={1}>
            {t(`day.status.${classStatusKey(item.status) ?? "replaced"}`)} · {item.subject?.name}
          </Text>
          <Button
            testID={`change-undo-${item.changeId}`}
            size="sm"
            variant="secondary"
            loading={undo.isPending}
            onPress={() => undo.mutate(item.changeId)}
          >
            {t("change.undo")}
          </Button>
        </View>
      ))}
      {kinds.length > 1 && (
        <Chips
          label={t("change.kind")}
          testID="change-kind"
          value={draft.kind}
          options={kinds.map((kind) => ({
            value: kind,
            label: t(`change.${changeKindKey(kind)}`),
          }))}
          onChange={(kind) => update({ kind })}
        />
      )}
      {draft.kind === school.ChangeKind.CANCELLED && (
        <Text className="px-1 text-sm text-ink-soft">{t("change.cancelledHint")}</Text>
      )}
      {draft.kind === school.ChangeKind.MOVED && (
        <>
          <TextField
            testID="change-to-date"
            label={t("change.toDate")}
            value={draft.toDate}
            placeholder="2026-12-01"
            keyboardType="numbers-and-punctuation"
            maxLength={10}
            onChangeText={(toDate) => update({ toDate })}
          />
          <Chips
            label={t("change.toPeriod")}
            testID="change-to-period"
            value={draft.toPeriod}
            options={day.periods.map((item) => ({
              value: item.number,
              label: t("day.period", { period: item.number }),
            }))}
            onChange={(toPeriod) => update({ toPeriod })}
          />
        </>
      )}
      {withClass && (
        <>
          <Chips
            label={
              draft.kind === school.ChangeKind.REPLACED
                ? t("change.replacedSubject")
                : t("subjects.one")
            }
            testID="change-subject"
            value={draft.subjectId}
            options={[
              ...(draft.kind === school.ChangeKind.REPLACED
                ? [{ value: "", label: t("subjects.none") }]
                : []),
              ...(subjects.data ?? []).map((subject) => ({
                value: subject.id,
                label: subject.name,
              })),
            ]}
            onChange={(subjectId) => update({ subjectId })}
          />
          <View className="flex-row gap-3">
            <View className="flex-1">
              <TextField
                testID="change-teacher"
                label={t("subjects.teacher")}
                value={draft.teacher}
                maxLength={40}
                onChangeText={(teacher) => update({ teacher })}
              />
            </View>
            <View className="flex-1">
              <TextField
                testID="change-room"
                label={t("subjects.room")}
                value={draft.room}
                maxLength={40}
                onChangeText={(room) => update({ room })}
              />
            </View>
          </View>
        </>
      )}
      <TextField
        testID="change-memo"
        label={t("timetable.memo")}
        value={draft.memo}
        maxLength={200}
        onChangeText={(memo) => update({ memo })}
      />
      <Button
        testID="change-save"
        block
        loading={save.isPending}
        disabled={!changeDraftValid(draft, day.date, period) || undo.isPending}
        onPress={() => save.mutate()}
      >
        {t("change.save")}
      </Button>
    </ScrollView>
  );
}

/** One of a few choices, as a row of chips. */
function Chips<T extends string | number>({
  label,
  testID,
  value,
  options,
  onChange,
}: {
  label: string;
  testID: string;
  value: T;
  options: { value: T; label: string }[];
  onChange(value: T): void;
}) {
  const { colors } = useTheme();
  return (
    <View className="gap-1.5">
      <Text className="px-1 text-sm font-bold text-ink-soft">{label}</Text>
      <View
        className="flex-row flex-wrap gap-2"
        accessibilityRole="radiogroup"
        accessibilityLabel={label}
      >
        {options.map((option) => {
          const on = option.value === value;
          return (
            <Pressable
              key={String(option.value)}
              testID={`${testID}-${option.value}`}
              accessibilityRole="radio"
              accessibilityState={{ selected: on }}
              onPress={() => onChange(option.value)}
              className={`h-10 justify-center rounded-full px-4 ${on ? "bg-ink" : "bg-surface-2"}`}
              style={on ? sticker(colors, "sm") : undefined}
            >
              <Text className={`font-black ${on ? "text-surface" : "text-ink"}`}>
                {option.label}
              </Text>
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}

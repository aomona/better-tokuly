import { useMutation } from "@tanstack/react-query";
import { school } from "@tokuly/api";
import type { GridEntry } from "@tokuly/core/school";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { Alert, Text, View } from "react-native";
import { Button } from "#/components/button";
import { Sheet } from "#/components/sheet";
import { TextField } from "#/components/text-field";
import { errorMessage } from "#/lib/errors";
import { asAccount, NS, timetableClient } from "./data";

/**
 * A class of the timetable, opened from the grid: its room, teacher and
 * memo (the memo only the caller sees), saved as the class of the same
 * slot; or the class taken out.
 */
export function EntrySheet({
  entry,
  termId,
  onClose,
  onChanged,
}: {
  entry: GridEntry | undefined;
  termId: string;
  onClose(): void;
  onChanged(): void;
}) {
  return (
    <Sheet visible={Boolean(entry)} onClose={onClose} testID="timetable-entry">
      {entry && (
        // A new class is a new form.
        <EntryForm
          key={entry.id}
          entry={entry}
          termId={termId}
          onDone={() => {
            onChanged();
            onClose();
          }}
        />
      )}
    </Sheet>
  );
}

function EntryForm({
  entry,
  termId,
  onDone,
}: {
  entry: GridEntry;
  termId: string;
  onDone(): void;
}) {
  const { t } = useTranslation(NS);
  const [room, setRoom] = useState(entry.room);
  const [teacher, setTeacher] = useState(entry.teacher);
  const [memo, setMemo] = useState(entry.memo);
  const failed = (error: unknown) => Alert.alert(errorMessage(error, { namespace: NS }));
  const save = useMutation({
    mutationFn: () =>
      asAccount(() =>
        timetableClient().putTimetableEntries({
          termId,
          entries: [
            {
              weekday: entry.weekday,
              period: entry.period,
              weekPattern: entry.weekPattern || school.WeekPattern.EVERY,
              subjectId: entry.subject?.id ?? "",
              room: room.trim(),
              teacher: teacher.trim(),
              color: entry.color,
              memo: memo.trim(),
            },
          ],
        }),
      ),
    onSuccess: (answer) => answer && onDone(),
    onError: failed,
  });
  const remove = useMutation({
    mutationFn: () =>
      asAccount(() => timetableClient().deleteTimetableEntries({ termId, entryIds: [entry.id] })),
    onSuccess: (answer) => answer && onDone(),
    onError: failed,
  });
  const busy = save.isPending || remove.isPending;
  return (
    <View className="gap-4">
      <View className="gap-0.5">
        <Text className="text-xl font-black text-ink">
          {entry.subject?.emoji ? `${entry.subject.emoji} ` : ""}
          {entry.subject?.name}
        </Text>
        <Text className="text-sm font-bold text-ink-soft">
          {t("timetable.slotLabel", {
            weekday: t(`weekdays.long.${entry.weekday}`),
            period: entry.period,
          })}
          {entry.weekPattern === school.WeekPattern.A
            ? ` ・ ${t("timetable.weekA")}`
            : entry.weekPattern === school.WeekPattern.B
              ? ` ・ ${t("timetable.weekB")}`
              : ""}
        </Text>
      </View>
      <TextField
        testID="entry-room"
        label={t("subjects.room")}
        value={room}
        maxLength={50}
        onChangeText={setRoom}
      />
      <TextField
        testID="entry-teacher"
        label={t("subjects.teacher")}
        value={teacher}
        maxLength={50}
        onChangeText={setTeacher}
      />
      <TextField
        testID="entry-memo"
        label={t("timetable.memo")}
        hint={t("timetable.memoHint")}
        value={memo}
        maxLength={500}
        multiline
        onChangeText={setMemo}
      />
      <Button
        testID="entry-save"
        block
        loading={save.isPending}
        disabled={busy}
        onPress={() => save.mutate()}
      >
        {t("mobile:school.saveClass")}
      </Button>
      <Button
        testID="entry-remove"
        block
        variant="ghost"
        loading={remove.isPending}
        disabled={busy}
        onPress={() => remove.mutate()}
      >
        {t("timetable.removeClass")}
      </Button>
    </View>
  );
}

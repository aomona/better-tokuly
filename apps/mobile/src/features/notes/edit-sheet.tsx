import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { type notes, toMillis } from "@tokuly/api";
import {
  charCount,
  editChanges,
  editRequest,
  NOTE_MAX_CHARS,
  noteEditsQuery,
  notesKeys,
  patchNote,
} from "@tokuly/core/notes";
import { formatterLocale } from "@tokuly/i18n/language";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { Alert, ScrollView, Text, TextInput, View } from "react-native";
import { Button } from "#/components/button";
import { Spinner } from "#/components/page";
import { Sheet } from "#/components/sheet";
import { errorMessage } from "#/lib/errors";
import { useTheme } from "#/lib/theme";
import { asAccount, noteClient } from "./data";
import { NoteRichText } from "./rich-text";

/**
 * Editing one's note within the hour after posting: its words and its
 * content warning (`@tokuly/core/notes`, as on the web). The counters stay
 * as they are; every earlier version is kept.
 */
export function EditNoteSheet({ note, onClose }: { note: notes.Note; onClose(): void }) {
  const { t } = useTranslation("notes");
  const { colors } = useTheme();
  const queryClient = useQueryClient();
  const [text, setText] = useState(note.text);
  const [warning, setWarning] = useState(note.contentWarningText);
  const save = useMutation({
    mutationFn: () => asAccount(() => noteClient().editNote(editRequest(note, text, warning))),
    onSuccess: (answer) => {
      if (!answer) return;
      const updated = answer.note;
      if (updated)
        patchNote(queryClient, note.id, (current) => ({ ...updated, counters: current.counters }));
      void queryClient.invalidateQueries({ queryKey: notesKeys.edits(note.id) });
      Alert.alert(t("edit.saved"));
      onClose();
    },
    onError: (error) => Alert.alert(errorMessage(error, { namespace: "notes" })),
  });
  const over = charCount(text.trim()) > NOTE_MAX_CHARS;
  const input = "rounded-control border-2 border-line bg-surface px-3 text-base text-ink";
  return (
    <Sheet visible onClose={onClose} dismissible={!save.isPending} testID="note-edit">
      <View className="gap-3 px-2 pt-1">
        <Text className="text-center text-base font-black text-ink">{t("edit.title")}</Text>
        <Text className="text-xs text-ink-soft">{t("edit.hint")}</Text>
        {note.contentWarning && (
          <TextInput
            testID="note-edit-warning"
            accessibilityLabel={t("compose.warningText")}
            placeholder={t("compose.warningPlaceholder")}
            placeholderTextColor={colors["ink-faint"]}
            value={warning}
            maxLength={100}
            onChangeText={setWarning}
            className={`h-11 ${input}`}
          />
        )}
        <TextInput
          testID="note-edit-text"
          accessibilityLabel={t("edit.title")}
          value={text}
          onChangeText={setText}
          multiline
          textAlignVertical="top"
          className={`min-h-32 py-3 ${input}`}
        />
        <Button
          testID="note-edit-save"
          block
          loading={save.isPending}
          disabled={over || !editChanges(note, text, warning)}
          onPress={() => save.mutate()}
        >
          {t("edit.save")}
        </Button>
      </View>
    </Sheet>
  );
}

/** A note's earlier versions, newest first. */
export function HistorySheet({ note, onClose }: { note: notes.Note; onClose(): void }) {
  const { t, i18n } = useTranslation("notes");
  const query = useQuery(noteEditsQuery(noteClient, note.id));
  const time = (ms: number) =>
    new Intl.DateTimeFormat(formatterLocale(i18n.language, Intl.DateTimeFormat), {
      month: "short",
      day: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    }).format(new Date(ms));
  return (
    <Sheet visible onClose={onClose} testID="note-history">
      <View className="flex-shrink gap-3 px-2 pt-1">
        <Text className="text-center text-base font-black text-ink">{t("edit.history")}</Text>
        {query.isPending ? (
          <Spinner />
        ) : (
          <ScrollView contentContainerClassName="gap-3 pb-4">
            {(query.data ?? []).map((edit) => (
              <View key={edit.version} className="gap-1 rounded-2xl bg-surface-2 px-3 py-2.5">
                <Text className="text-xs font-bold text-ink-faint">
                  {`${t("edit.version", { version: edit.version })} · ${t("edit.replacedAt", {
                    time: edit.replacedAt ? time(toMillis(edit.replacedAt)) : "",
                  })}`}
                </Text>
                {edit.contentWarningText ? (
                  <Text className="text-sm font-bold text-ink-soft">{edit.contentWarningText}</Text>
                ) : null}
                <NoteRichText note={{ text: edit.text, body: edit.body, mentions: [] }} />
              </View>
            ))}
          </ScrollView>
        )}
      </View>
    </Sheet>
  );
}

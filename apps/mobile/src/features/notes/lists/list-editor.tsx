import type { notes } from "@tokuly/api";
import { charCount, LIST_LIMITS } from "@tokuly/core/notes";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { ScrollView, Text, View } from "react-native";
import { Button } from "#/components/button";
import { SwitchRow } from "#/components/form-rows";
import { Sheet } from "#/components/sheet";
import { TextField } from "#/components/text-field";
import { useSaveList } from "./actions";

/**
 * Making a list (`list` absent) or changing one: its name, description and
 * whether it is public. A new list is opened right away by `onSaved`.
 */
export function ListEditor({
  list,
  onSaved,
  onClose,
}: {
  list?: notes.NoteList;
  onSaved(list: notes.NoteList): void;
  onClose(): void;
}) {
  const { t } = useTranslation("notelists");
  const [name, setName] = useState(list?.name ?? "");
  const [description, setDescription] = useState(list?.description ?? "");
  const [isPublic, setPublic] = useState(list?.public ?? false);
  const save = useSaveList(list, (saved) => {
    onSaved(saved);
    onClose();
  });

  const nameLength = charCount(name.trim());
  const descriptionLength = charCount(description.trim());
  const valid =
    nameLength > 0 &&
    nameLength <= LIST_LIMITS.name &&
    descriptionLength <= LIST_LIMITS.description;
  return (
    <Sheet visible onClose={onClose} dismissible={!save.isPending} testID="list-editor">
      <ScrollView
        keyboardShouldPersistTaps="handled"
        contentContainerClassName="gap-4 px-2 pt-1 pb-2"
      >
        <Text className="text-center text-base font-black text-ink">
          {list ? t("editor.editTitle") : t("editor.createTitle")}
        </Text>
        <TextField
          testID="list-name"
          label={t("editor.name")}
          placeholder={t("editor.namePlaceholder")}
          value={name}
          onChangeText={setName}
          maxLength={LIST_LIMITS.name * 2}
          hint={`${nameLength}/${LIST_LIMITS.name}`}
        />
        <TextField
          testID="list-description"
          label={t("editor.description")}
          placeholder={t("editor.descriptionPlaceholder")}
          value={description}
          onChangeText={setDescription}
          multiline
          hint={`${descriptionLength}/${LIST_LIMITS.description}`}
        />
        <View className="overflow-hidden rounded-card bg-surface-2">
          <SwitchRow
            testID="list-public"
            label={t("editor.public")}
            hint={t("editor.publicHint")}
            value={isPublic}
            onChange={setPublic}
          />
        </View>
        <Button
          testID="list-save"
          block
          disabled={!valid}
          loading={save.isPending}
          onPress={() => save.mutate({ name, description, public: isPublic })}
        >
          {list ? t("editor.save") : t("editor.create")}
        </Button>
      </ScrollView>
    </Sheet>
  );
}

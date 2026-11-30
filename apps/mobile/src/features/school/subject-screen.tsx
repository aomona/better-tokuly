import { useMutation, useQueryClient } from "@tanstack/react-query";
import { nextSubjectColor, refreshSchool, SUBJECT_COLORS } from "@tokuly/core/school";
import { router } from "expo-router";
import { Check } from "lucide-react-native";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { Alert, Pressable, Text, View } from "react-native";
import { Button } from "#/components/button";
import { Page, Spinner } from "#/components/page";
import { TextField } from "#/components/text-field";
import { errorMessage } from "#/lib/errors";
import { INK_ON_BRIGHT } from "#/lib/theme";
import { asAccount, NS, timetableClient, useSubjects } from "./data";

/**
 * `/school/subject`: a new subject, its name, short name (for the narrow
 * cells of the grid) and colour, offered round the palette as on the web.
 * Changing and hiding subjects stays on the web.
 */
export function SubjectScreen() {
  const subjects = useSubjects();
  // The colour offered goes round the palette, so the form waits for the list.
  if (subjects.isPending) return <Spinner />;
  return <SubjectForm color={nextSubjectColor(subjects.data?.length ?? 0)} />;
}

function SubjectForm({ color: offered }: { color: string }) {
  const { t } = useTranslation(NS);
  const queryClient = useQueryClient();
  const [name, setName] = useState("");
  const [shortName, setShortName] = useState("");
  const [color, setColor] = useState(offered);
  const save = useMutation({
    mutationFn: () =>
      asAccount(() =>
        timetableClient().createSubject({ name: name.trim(), shortName: shortName.trim(), color }),
      ),
    onSuccess: (answer) => {
      if (!answer) return;
      refreshSchool(queryClient, "subjects");
      router.back();
    },
    onError: (error) => Alert.alert(errorMessage(error, { namespace: NS })),
  });
  return (
    <Page testID="subject-form">
      <TextField
        testID="subject-name"
        label={t("subjects.name")}
        placeholder={t("subjects.namePlaceholder")}
        value={name}
        maxLength={40}
        onChangeText={setName}
        autoFocus
      />
      <TextField
        testID="subject-short-name"
        label={t("subjects.shortName")}
        placeholder={t("subjects.shortNamePlaceholder")}
        value={shortName}
        maxLength={6}
        onChangeText={setShortName}
      />
      <View className="gap-1.5">
        <Text className="px-1 text-sm font-bold text-ink-soft">{t("subjects.color")}</Text>
        <View className="flex-row flex-wrap gap-2">
          {SUBJECT_COLORS.map((option) => {
            const on = option === color;
            return (
              <Pressable
                key={option}
                testID={`subject-color-${option.slice(1)}`}
                accessibilityRole="radio"
                accessibilityState={{ selected: on }}
                accessibilityLabel={option}
                onPress={() => setColor(option)}
                className={`size-11 items-center justify-center rounded-full border-2 ${on ? "border-ink" : "border-transparent"}`}
                style={{ backgroundColor: option }}
              >
                {on && <Check size={20} color={INK_ON_BRIGHT} />}
              </Pressable>
            );
          })}
        </View>
      </View>
      <Button
        testID="subject-save"
        block
        size="lg"
        loading={save.isPending}
        disabled={name.trim() === ""}
        onPress={() => save.mutate()}
      >
        {t("subjects.add")}
      </Button>
    </Page>
  );
}

import { useQuery } from "@tanstack/react-query";
import { schoolQueries } from "@tokuly/core/school";
import { useTranslation } from "react-i18next";
import { Pressable, ScrollView, Text, View } from "react-native";
import { NS, timetableClient } from "./data";
import { SubjectPill } from "./parts";

/** The subjects as a row of pills to pick from, with "none" first. */
export function SubjectChoice({
  value,
  onChange,
  testID,
}: {
  value: string;
  onChange(id: string): void;
  /** Each pill's test ID is `<testID>-<subject id>`, "none"'s `<testID>-none`. */
  testID: string;
}) {
  const { t } = useTranslation(NS);
  const subjects = useQuery(schoolQueries.subjects(timetableClient));
  const list = subjects.data ?? [];
  if (list.length === 0) return null;
  return (
    <View className="gap-1.5">
      <Text className="px-1 text-sm font-bold text-ink-soft">{t("mobile:school.subject")}</Text>
      <ScrollView horizontal showsHorizontalScrollIndicator={false}>
        <View className="flex-row gap-2 px-1 py-1">
          <Choice
            testID={`${testID}-none`}
            chosen={value === ""}
            onPress={() => onChange("")}
            label={t("mobile:school.noSubject")}
          >
            <Text className="text-xs font-black text-ink">{t("mobile:school.noSubject")}</Text>
          </Choice>
          {list.map((subject) => (
            <Choice
              key={subject.id}
              testID={`${testID}-${subject.id}`}
              chosen={value === subject.id}
              onPress={() => onChange(subject.id)}
              label={subject.name}
            >
              <SubjectPill subject={subject} />
            </Choice>
          ))}
        </View>
      </ScrollView>
    </View>
  );
}

function Choice({
  chosen,
  onPress,
  label,
  testID,
  children,
}: {
  chosen: boolean;
  onPress(): void;
  label: string;
  testID: string;
  children: React.ReactNode;
}) {
  return (
    <Pressable
      testID={testID}
      accessibilityRole="radio"
      accessibilityLabel={label}
      accessibilityState={{ selected: chosen }}
      onPress={onPress}
      className={`h-9 justify-center rounded-full px-1.5 ${chosen ? "bg-brand-soft border-2 border-brand" : "border-2 border-transparent"}`}
    >
      {children}
    </Pressable>
  );
}

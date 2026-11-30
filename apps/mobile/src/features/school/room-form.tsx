import { school } from "@tokuly/api";
import { audienceKey, type RoomForm } from "@tokuly/core/school";
import { useTranslation } from "react-i18next";
import { Text, View } from "react-native";
import { Tabs } from "#/components/tabs";
import { TextField } from "#/components/text-field";
import { NS } from "./data";

const AUDIENCES = {
  friends: school.RoomAudience.FRIENDS,
  public: school.RoomAudience.PUBLIC,
  invited: school.RoomAudience.INVITED,
} as const;

const MODES = {
  pomodoro: school.StudyMode.POMODORO,
  stopwatch: school.StudyMode.STOPWATCH,
} as const;

/** A room's title, who may enter, the kind of timer, how many fit: to open one and to change one. */
export function RoomFormFields({
  form,
  onChange,
}: {
  form: RoomForm;
  onChange(form: RoomForm): void;
}) {
  const { t } = useTranslation(NS);
  const audience = audienceKey(form.audience);
  const mode = form.mode === school.StudyMode.STOPWATCH ? "stopwatch" : "pomodoro";
  return (
    <>
      <TextField
        testID="room-title"
        label={t("rooms.titleField")}
        value={form.title}
        maxLength={40}
        placeholder={t("rooms.titlePlaceholder")}
        onChangeText={(title) => onChange({ ...form, title })}
      />
      <View className="gap-1.5">
        <Text className="px-1 text-sm font-bold text-ink-soft">{t("rooms.audienceLabel")}</Text>
        <Tabs
          testID="room-audience"
          value={audience}
          onChange={(key) => onChange({ ...form, audience: AUDIENCES[key] })}
          items={[
            { value: "friends", label: t("rooms.audience.friends") },
            { value: "public", label: t("rooms.audience.public") },
            { value: "invited", label: t("rooms.audience.invited") },
          ]}
        />
        <Text className="px-1 text-xs text-ink-faint">{t(`rooms.audienceHint.${audience}`)}</Text>
      </View>
      <View className="gap-1.5">
        <Text className="px-1 text-sm font-bold text-ink-soft">{t("timer.mode")}</Text>
        <Tabs
          testID="room-mode"
          value={mode}
          onChange={(key) => onChange({ ...form, mode: MODES[key] })}
          items={[
            { value: "pomodoro", label: t("timer.pomodoro") },
            { value: "stopwatch", label: t("timer.stopwatch") },
          ]}
        />
      </View>
      <TextField
        testID="room-cap"
        label={t("rooms.cap")}
        hint={t("rooms.capHint")}
        keyboardType="number-pad"
        maxLength={2}
        value={form.memberCap}
        onChangeText={(memberCap) => onChange({ ...form, memberCap })}
      />
    </>
  );
}

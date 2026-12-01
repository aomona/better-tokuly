import {
  POLL_DEADLINES,
  POLL_MAX_OPTIONS,
  POLL_OPTION_MAX_CHARS,
  pollReady,
  type ThreadPollDraft,
} from "@tokuly/core/community";
import { Plus, Trash2, X } from "lucide-react-native";
import { useTranslation } from "react-i18next";
import { Pressable, Switch, Text, TextInput, View } from "react-native";
import { useTheme } from "#/lib/theme";
import { NS } from "./data";

/** The poll under a new thread: 2–6 different options, one or several picked, how long it stays open. */
export function ThreadPollEditor({
  poll,
  onChange,
  onRemove,
}: {
  poll: ThreadPollDraft;
  onChange(poll: ThreadPollDraft): void;
  onRemove(): void;
}) {
  const { t } = useTranslation(NS);
  const { colors } = useTheme();
  const setOption = (index: number, value: string) =>
    onChange({ ...poll, options: poll.options.map((each, at) => (at === index ? value : each)) });
  const filled = poll.options.some((option) => option.trim());
  return (
    <View testID="compose-poll" className="gap-3 rounded-card bg-surface p-3">
      <View className="flex-row items-center">
        <Text className="flex-1 font-black text-ink">📊 {t("poll.title")}</Text>
        <Pressable
          testID="compose-poll-remove"
          accessibilityRole="button"
          accessibilityLabel={t("poll.remove")}
          onPress={onRemove}
        >
          <X color={colors["ink-soft"]} size={20} />
        </Pressable>
      </View>
      {poll.options.map((option, index) => (
        <View key={index} className="flex-row items-center gap-2">
          <TextInput
            testID={`compose-poll-option-${index}`}
            accessibilityLabel={t("poll.option", { index: index + 1 })}
            placeholder={t("poll.option", { index: index + 1 })}
            placeholderTextColor={colors["ink-faint"]}
            maxLength={POLL_OPTION_MAX_CHARS}
            value={option}
            onChangeText={(value) => setOption(index, value)}
            className="h-11 flex-1 rounded-control bg-surface-2 px-4 py-0 text-base text-ink"
          />
          {poll.options.length > 2 && (
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={t("poll.removeOption", { index: index + 1 })}
              onPress={() =>
                onChange({ ...poll, options: poll.options.filter((_, at) => at !== index) })
              }
              className="p-2"
            >
              <Trash2 color={colors["ink-soft"]} size={18} />
            </Pressable>
          )}
        </View>
      ))}
      {poll.options.length < POLL_MAX_OPTIONS && (
        <Pressable
          testID="compose-poll-add-option"
          accessibilityRole="button"
          onPress={() => onChange({ ...poll, options: [...poll.options, ""] })}
          className="flex-row items-center gap-1.5 self-start px-1 py-1"
        >
          <Plus color={colors.brand} size={16} />
          <Text className="font-bold text-brand">{t("poll.addOption")}</Text>
        </Pressable>
      )}
      <View className="flex-row items-center gap-3 px-1">
        <Text className="flex-1 font-bold text-ink">{t("poll.multiple")}</Text>
        <Switch
          testID="compose-poll-multiple"
          value={poll.multiple}
          onValueChange={(multiple) => onChange({ ...poll, multiple })}
        />
      </View>
      <View className="gap-2">
        <Text className="px-1 text-sm font-bold text-ink-soft">{t("poll.deadline")}</Text>
        <View className="flex-row flex-wrap gap-2">
          {POLL_DEADLINES.map(({ hours, key }) => {
            const picked = poll.hours === hours;
            return (
              <Pressable
                key={key}
                testID={`compose-poll-deadline-${key}`}
                accessibilityRole="radio"
                accessibilityState={{ checked: picked }}
                onPress={() => onChange({ ...poll, hours })}
                className={`rounded-full px-3 py-1.5 ${picked ? "bg-ink" : "bg-surface-2"}`}
              >
                <Text className={`text-sm font-bold ${picked ? "text-surface" : "text-ink"}`}>
                  {t(`poll.deadlines.${key}`)}
                </Text>
              </Pressable>
            );
          })}
        </View>
      </View>
      {filled && !pollReady(poll) && (
        <Text className="px-1 text-xs text-danger">{t("poll.needOptions")}</Text>
      )}
    </View>
  );
}

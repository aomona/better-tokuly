import { useMutation, useQueryClient } from "@tanstack/react-query";
import {
  askKeys,
  charCount,
  PROMPT_DURATIONS,
  PROMPT_MAX,
  type PromptDuration,
} from "@tokuly/core/ask";
import { router } from "expo-router";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { Pressable, ScrollView, Text, TextInput, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { Button } from "#/components/button";
import { EmojiPicker } from "#/features/emoji/picker";
import { sticker, useTheme } from "#/lib/theme";
import { asAccount, promptClient } from "./data";
import { Counter, showAskError } from "./parts";

/**
 * `/ask/new-prompt`: a prompt for all friends — its question (or one of the
 * ideas), an emoji, and how long it takes responses. Once made, its page
 * opens.
 */
export function NewPromptScreen() {
  const { t } = useTranslation("ask");
  const { colors } = useTheme();
  const queryClient = useQueryClient();
  const [text, setText] = useState("");
  const [emoji, setEmoji] = useState("💭");
  const [picking, setPicking] = useState(false);
  const [duration, setDuration] = useState<PromptDuration>("h24");
  const ideas = t("prompts.form.ideas", { returnObjects: true }) as string[];
  const length = charCount(text.trim());
  const create = useMutation({
    mutationFn: async () =>
      (
        await asAccount(() =>
          promptClient().createPrompt({
            text: text.trim(),
            emoji,
            durationSeconds: PROMPT_DURATIONS[duration],
          }),
        )
      )?.prompt,
    onSuccess: (prompt) => {
      if (!prompt) return;
      void queryClient.invalidateQueries({ queryKey: askKeys.promptsAll });
      router.replace(`/ask/p/${prompt.id}`);
    },
    onError: showAskError,
  });
  const chip = (on: boolean) =>
    `h-10 justify-center rounded-full px-4 ${on ? "bg-ink" : "bg-surface"}`;
  return (
    <SafeAreaView edges={["bottom"]} className="flex-1 bg-bg">
      <ScrollView
        testID="new-prompt"
        contentContainerClassName="gap-4 px-4 pt-4 pb-12"
        keyboardShouldPersistTaps="handled"
      >
        <View className="flex-row items-start gap-3">
          <Pressable
            testID="prompt-emoji"
            accessibilityRole="button"
            accessibilityLabel={t("prompts.form.emoji")}
            onPress={() => setPicking(true)}
            className="size-14 items-center justify-center rounded-2xl bg-sun"
            style={sticker(colors, "sm")}
          >
            <Text className="text-3xl">{emoji}</Text>
          </Pressable>
          <View className="flex-1 gap-1">
            <TextInput
              testID="prompt-text"
              accessibilityLabel={t("prompts.form.text")}
              placeholder={t("prompts.form.textPlaceholder")}
              placeholderTextColor={colors["ink-faint"]}
              value={text}
              onChangeText={setText}
              multiline
              textAlignVertical="top"
              className="min-h-20 rounded-control border-2 border-line bg-surface px-4 py-3 text-base text-ink"
            />
            <View className="items-end">
              <Counter text={text.trim()} max={PROMPT_MAX} />
            </View>
          </View>
        </View>
        <View className="flex-row flex-wrap gap-2">
          {ideas.map((idea) => (
            <Pressable
              key={idea}
              accessibilityRole="button"
              onPress={() => setText(idea)}
              className="rounded-full bg-surface-2 px-3 py-1.5"
            >
              <Text className="text-sm font-bold text-ink-soft">{idea}</Text>
            </Pressable>
          ))}
        </View>
        <View className="gap-1.5">
          <Text className="px-1 text-sm font-bold text-ink-soft">{t("prompts.form.duration")}</Text>
          <View className="flex-row flex-wrap gap-2">
            {(Object.keys(PROMPT_DURATIONS) as PromptDuration[]).map((key) => (
              <Pressable
                key={key}
                testID={`prompt-duration-${key}`}
                accessibilityRole="radio"
                accessibilityState={{ selected: key === duration }}
                onPress={() => setDuration(key)}
                className={chip(key === duration)}
                style={key === duration ? sticker(colors, "sm") : undefined}
              >
                <Text className={`font-black ${key === duration ? "text-surface" : "text-ink"}`}>
                  {t(`prompts.form.durations.${key}`)}
                </Text>
              </Pressable>
            ))}
          </View>
        </View>
        <Button
          testID="prompt-submit"
          block
          size="lg"
          loading={create.isPending}
          disabled={length === 0 || length > PROMPT_MAX}
          onPress={() => create.mutate()}
        >
          {t("prompts.form.submit")}
        </Button>
      </ScrollView>
      <EmojiPicker
        visible={picking}
        onPick={(code) => {
          // A prompt's emoji is a character: custom emoji (`:name:`) are for posts.
          if (!code.startsWith(":")) setEmoji(code);
          setPicking(false);
        }}
        onClose={() => setPicking(false)}
      />
    </SafeAreaView>
  );
}

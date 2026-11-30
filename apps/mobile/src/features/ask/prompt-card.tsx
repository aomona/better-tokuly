import type { ask } from "@tokuly/api";
import { promptTimeLeft } from "@tokuly/core/ask";
import { compactDuration } from "@tokuly/core/format";
import { router } from "expo-router";
import { ChevronRight } from "lucide-react-native";
import { useTranslation } from "react-i18next";
import { Pressable, Text, View } from "react-native";
import { Avatar } from "#/components/avatar";
import { INK_ON_BRIGHT, sticker, useTheme } from "#/lib/theme";

/** "あと3時間" while a prompt takes responses, "しめきり" afterwards. */
export function PromptState({ prompt }: { prompt: ask.Prompt }) {
  const { t, i18n } = useTranslation("ask");
  const left = promptTimeLeft(prompt);
  return left > 0 ? (
    <Text
      className="overflow-hidden rounded-full bg-lime px-2 py-0.5 text-[11px] font-black"
      style={{ color: INK_ON_BRIGHT }}
    >
      {t("prompts.closesIn", { time: compactDuration(i18n.language, left) })}
    </Text>
  ) : (
    <Text className="overflow-hidden rounded-full bg-surface-3 px-2 py-0.5 text-[11px] font-black text-ink-soft">
      {t("prompts.closed")}
    </Text>
  );
}

/**
 * A prompt in a list: its question, whose it is, and what waits behind it
 * (the viewer's own: how many responses, new and published). Opens the
 * prompt's page.
 */
export function PromptCard({ prompt, mine }: { prompt: ask.Prompt; mine?: boolean }) {
  const { t } = useTranslation("ask");
  const { colors } = useTheme();
  return (
    <Pressable
      testID={`prompt-card-${prompt.id}`}
      accessibilityRole="button"
      onPress={() => router.push(`/ask/p/${prompt.id}`)}
      className="flex-row items-center gap-3 rounded-card bg-surface p-4"
      style={sticker(colors, "sm")}
    >
      <View className="size-12 items-center justify-center rounded-2xl border-2 border-ink bg-sun">
        <Text className="text-2xl">{prompt.emoji || "💭"}</Text>
      </View>
      <View className="flex-1 gap-1.5">
        <Text className="font-black text-ink">{prompt.text}</Text>
        <View className="flex-row flex-wrap items-center gap-1.5">
          {!mine && prompt.owner && (
            <View className="flex-row items-center gap-1">
              <Avatar user={prompt.owner} size="xs" />
              <Text numberOfLines={1} className="max-w-32 text-xs font-bold text-ink-soft">
                {prompt.owner.displayName}
              </Text>
            </View>
          )}
          <PromptState prompt={prompt} />
          {mine ? (
            <>
              <Text className="text-xs font-bold text-ink-soft">
                {t("prompts.responses", { count: prompt.responseCount })}
              </Text>
              {prompt.unseenCount > 0 && (
                <Text className="overflow-hidden rounded-full bg-pink px-2 py-0.5 text-[11px] font-black text-white">
                  {t("prompts.unseen", { count: prompt.unseenCount })}
                </Text>
              )}
              {prompt.publishedCount > 0 && (
                <Text className="text-xs font-bold text-ink-soft">
                  {t("prompts.published", { count: prompt.publishedCount })}
                </Text>
              )}
            </>
          ) : prompt.responded ? (
            <Text className="overflow-hidden rounded-full bg-surface-2 px-2 py-0.5 text-[11px] font-black text-ink">
              {`✅ ${t("prompts.responded")}`}
            </Text>
          ) : (
            prompt.canRespond && (
              <Text className="overflow-hidden rounded-full bg-brand px-2 py-0.5 text-[11px] font-black text-on-brand">
                {t("prompts.respond")}
              </Text>
            )
          )}
        </View>
      </View>
      <ChevronRight size={20} color={colors["ink-faint"]} />
    </Pressable>
  );
}

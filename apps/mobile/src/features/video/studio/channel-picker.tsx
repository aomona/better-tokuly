import type { video } from "@tokuly/api";
import { useTranslation } from "react-i18next";
import { Pressable, ScrollView, Text } from "react-native";
import { ChannelAvatar } from "../video-card";

/** Switches the studio between the person's channels. Renders nothing for a single channel. */
export function ChannelPicker({
  channels,
  selectedId,
  onSelect,
}: {
  channels: video.Channel[];
  selectedId: string | undefined;
  onSelect(channelId: string): void;
}) {
  const { t } = useTranslation("video");
  if (channels.length < 2) return null;
  return (
    <ScrollView
      horizontal
      showsHorizontalScrollIndicator={false}
      accessibilityLabel={t("studio.channelPicker")}
      contentContainerClassName="gap-2 px-4"
      className="grow-0"
    >
      {channels.map((channel) => {
        const summary = channel.summary;
        if (!summary) return null;
        const active = summary.id === selectedId;
        return (
          <Pressable
            key={summary.id}
            testID={`studio-channel-${summary.handle}`}
            accessibilityRole="radio"
            accessibilityState={{ checked: active }}
            onPress={() => onSelect(summary.id)}
            className={`h-11 flex-row items-center gap-2 rounded-full border-2 py-1 pr-4 pl-1.5 ${active ? "border-ink bg-surface" : "border-line bg-surface"}`}
          >
            <ChannelAvatar channel={summary} size="sm" />
            <Text
              numberOfLines={1}
              className={`max-w-32 text-sm font-bold ${active ? "text-ink" : "text-ink-soft"}`}
            >
              {summary.name}
            </Text>
          </Pressable>
        );
      })}
    </ScrollView>
  );
}
